'use strict';
// Railway mounts the volume only at runtime. Initialize a new, explicitly
// authorized preview volume once; never rebuild missing or corrupt data.
const fs=require('node:fs/promises');
const path=require('node:path');
const {randomBytes}=require('node:crypto');
const {createStore}=require('../config/jsonStore');
const {createDiskStore}=require('../config/diskStore');
const {seeds}=require('./initJson');
const {importarGlosasEverton}=require('./importarGlosasEverton');
const {importarFrasesEverton}=require('./importarFrasesEverton');
async function exists(p){try{await fs.lstat(p);return true;}catch(e){if(e.code==='ENOENT')return false;throw e;}}
async function main(){
 const mount=process.env.RAILWAY_VOLUME_MOUNT_PATH;
 const root=process.env.YARA_DATA_DIR;
 const prefix=process.env.YARA_JSON_PREFIX;
 if(mount!=='/data'||root!=='/data/private'||prefix!=='yara/preview-v1')throw Error('Volume ou prefixo de preview inválido.');
 // Refuse to initialize on an unmounted container filesystem.
 const mountInfo=await fs.readFile('/proc/self/mountinfo','utf8');
 if(!mountInfo.split('\n').some(line=>line.split(' ')[4]===mount))throw Error('Volume persistente não montado.');
 const stage=root+'.initializing';
 const marker=path.join(mount,'.yara-initialized');
 const secret=path.join(root,'jwt-secret');
 const collections=Object.keys(seeds());
 if(!await exists(root)){
  if(process.env.YARA_INIT_NEW_VOLUME!=='1'||await exists(marker)||await exists(stage))throw Error('Inicialização não autorizada ou incompleta.');
  await fs.mkdir(stage,{mode:0o700});
  const sdk=createDiskStore(stage),store=createStore(sdk,prefix);
  for(const [name,records] of Object.entries(seeds()))await store.initialize(name,records);
  const h=await fs.open(path.join(stage,'jwt-secret'),'wx',0o600);
  try{await h.writeFile(randomBytes(48).toString('hex'));await h.sync();}finally{await h.close();}
  await fs.writeFile(marker,'yara-preview-v1\n',{flag:'wx',mode:0o600});
  await fs.rename(stage,root);
  const dir=await fs.open(mount,'r');try{await dir.sync();}finally{await dir.close();}
  console.log('Volume JSON de preview inicializado.');
 }
 if(!await exists(marker)||await exists(stage))throw Error('Inicialização incompleta: revisão manual necessária.');
 const info=await fs.lstat(root);if(!info.isDirectory()||info.isSymbolicLink())throw Error('Diretório privado inválido.');
 const keyInfo=await fs.lstat(secret);
 if(!keyInfo.isFile()||(keyInfo.mode&0o077)!==0)throw Error('Permissões do segredo inválidas.');
 const key=(await fs.readFile(secret,'utf8')).trim();
 if(!/^[a-f0-9]{96}$/.test(key))throw Error('Segredo JWT inválido.');
 const store=createStore(createDiskStore(root),prefix);
 for(const name of collections)await store.read(name);
 const glosas=await importarGlosasEverton(store);
 console.log('Dicionário — lote Everton: '+glosas.novos+' novos registros; '+glosas.totalLote+' registros no lote.');
 const frases=await importarFrasesEverton(store);
 console.log('Frases — lote Everton: '+frases.novos+' novos registros; '+frases.totalLote+' registros no lote.');
 // Explicit operator-only request, recorded atomically in the users snapshot.
 // An absent account consumes the operation as well: no future automatic grant.
 const adminEmail=process.env.YARA_ADMIN_EMAIL?.trim().toLowerCase();
 const operation=process.env.YARA_ADMIN_OPERATION;
 if(adminEmail||operation){
  if(!adminEmail||!operation||!/^[a-z0-9-]{12,80}$/.test(operation))throw Error('Operação administrativa inválida.');
  const outcome=await store.mutate('usuarios',d=>{
   const audit=d.adminOperations??[];
   if(!Array.isArray(audit))throw Error('Registro administrativo inválido.');
   const previous=audit.find(a=>a.operation===operation);
   if(previous)return previous.outcome;
   const matches=d.records.filter(u=>typeof u.email==='string'&&u.email.trim().toLowerCase()===adminEmail);
   const account=matches.length===1?matches[0]:null;
   const result=account?'admin-confirmed':'account-not-found-or-ambiguous';
   if(account)account.role='admin';
   d.adminOperations=[...audit,{operation,outcome:result,accountId:account?.id??null,at:new Date().toISOString()}];
   return result;
  });
  console.log('Operação administrativa: '+outcome);
 }
 process.env.JWT_SECRET=key;
 const app=require('../app');
 const port=Number(process.env.PORT)||8080;
 app.listen(port,'0.0.0.0',()=>console.log('API Yarã pronta; volume validado.'));
}
main().catch(e=>{console.error('Inicialização segura interrompida:',e.code||'verifique volume, prefixo e permissões.');process.exitCode=1;});
