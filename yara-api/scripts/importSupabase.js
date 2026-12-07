'use strict';
// Run only during maintenance, with all disk writers stopped and the volume mounted.
// A single database transaction imports all snapshots; never overwrites a different snapshot.
const fs=require('node:fs/promises');
const path=require('node:path');
const {configuredPool,names}=require('../config/postgresStore');
const {validate}=require('../config/jsonStore');
async function importSnapshots(){
 if(process.env.YARA_IMPORT_CONFIRMED!=='1')throw Error('Importação não autorizada.');
 const root=process.env.YARA_DATA_DIR,prefix=process.env.YARA_JSON_PREFIX,mount=process.env.RAILWAY_VOLUME_MOUNT_PATH;
 if(root!=='/data/private'||prefix!=='yara/preview-v1'||mount!=='/data')throw Error('Volume de origem inválido.');
 const mounts=await fs.readFile('/proc/self/mountinfo','utf8');
 if(!mounts.split('\n').some(line=>line.split(' ')[4]===mount))throw Error('Volume não montado.');
 const snapshots=[];
 for(const name of names){
  const snapshot=validate(JSON.parse(await fs.readFile(path.join(root,prefix,name+'.json'),'utf8')));
  snapshots.push({name,snapshot});
 }
 const pool=configuredPool(),client=await pool.connect();
 try{
  await client.query('BEGIN');
  await client.query('LOCK TABLE yara_private.collections IN SHARE ROW EXCLUSIVE MODE');
  const count=await client.query('SELECT count(*)::int AS total FROM yara_private.collections');
  if(count.rows[0].total!==0&&count.rows[0].total!==snapshots.length)throw Error('Destino parcial: revisão manual.');
  for(const {name,snapshot} of snapshots){
   await client.query('INSERT INTO yara_private.collections(name,snapshot) VALUES($1,$2::jsonb) ON CONFLICT(name) DO NOTHING',[name,JSON.stringify(snapshot)]);
   const verified=await client.query('SELECT snapshot=$2::jsonb AS identical FROM yara_private.collections WHERE name=$1',[name,JSON.stringify(snapshot)]);
   if(verified.rowCount!==1||!verified.rows[0].identical)throw Error('Conteúdo divergente; nenhuma substituição autorizada.');
  }
  await client.query('COMMIT');
  console.log('Importação verificada: '+snapshots.length+' coleções idênticas; arquivos originais preservados.');
 }catch(e){await client.query('ROLLBACK').catch(()=>{});throw e;}finally{client.release();await pool.end();}
}
if(require.main===module)importSnapshots().catch(e=>{console.error('Importação interrompida:',e.code||'validação falhou');process.exitCode=1;});
module.exports={importSnapshots};
