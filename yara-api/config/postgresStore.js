'use strict';
// Same collection contract as jsonStore, binary documents remain on private disk.
const {validate}=require('./jsonStore');
const names=new Set(['usuarios','etnias','palavras','acervo','eventos_timeline','depoimentos','contribuicoes','frases','aldeias']);
class BlobPreconditionFailedError extends Error {}
let pool;
function configuredPool(){
 if(pool)return pool;
 const {Pool}=require('pg');
 const {YARA_PG_HOST:host,YARA_PG_USER:user,YARA_PG_PASSWORD:password,YARA_PG_CA:ca}=process.env;
 if(!host||!user||!password||!ca)throw Error('Configuração PostgreSQL incompleta.');
 if(!/^db\.[a-z0-9]+\.supabase\.co$/.test(host))throw Error('Host PostgreSQL inválido.');
 pool=new Pool({host,user,password,database:'postgres',port:5432,ssl:{ca,rejectUnauthorized:true,servername:host},max:2,connectionTimeoutMillis:8000,idleTimeoutMillis:10000,statement_timeout:8000});
 pool.on('error',()=>console.error('Conexão ociosa PostgreSQL interrompida.'));
 return pool;
}
function createPostgresStore(db,prefix){
 function collection(key){
  const name=key.startsWith(prefix+'/')&&key.endsWith('.json')?key.slice(prefix.length+1,-5):'';
  if(!names.has(name))throw Error('Coleção inválida.');
  return name;
 }
 async function get(key,options){
  if(options?.access!=='private')throw Error('Acesso inválido.');
  const result=await db.query('SELECT snapshot,revision FROM yara_private.collections WHERE name=$1',[collection(key)]);
  if(!result.rowCount)return null;
  const row=result.rows[0];
  return {statusCode:200,stream:new Response(JSON.stringify(validate(row.snapshot))).body,blob:{etag:String(row.revision)}};
 }
 async function put(key,body,options){
  if(options?.access!=='private')throw Error('Acesso inválido.');
  const name=collection(key),snapshot=validate(JSON.parse(body));
  let result;
  if(!options.allowOverwrite){
   result=await db.query('INSERT INTO yara_private.collections(name,snapshot) VALUES ($1,$2::jsonb) ON CONFLICT(name) DO NOTHING',[name,JSON.stringify(snapshot)]);
  }else{
   if(!/^[1-9][0-9]*$/.test(String(options.ifMatch)))throw Error('Revisão obrigatória.');
   result=await db.query('UPDATE yara_private.collections SET snapshot=$2::jsonb, revision=revision+1, updated_at=now() WHERE name=$1 AND revision=$3::bigint',[name,JSON.stringify(snapshot),String(options.ifMatch)]);
  }
  if(result.rowCount!==1)throw new BlobPreconditionFailedError();
  return {pathname:key};
 }
 return {get,put,BlobPreconditionFailedError};
}
module.exports={createPostgresStore,configuredPool,names};
