'use strict';
// Filesystem adapter. Requires a trusted, private, persistent local filesystem.
// All writers must use this adapter. Lock directories fail closed after crashes.
const fs=require('node:fs/promises');
const path=require('node:path');
const {createHash,randomUUID}=require('node:crypto');
const {setTimeout:delay}=require('node:timers/promises');
class BlobPreconditionFailedError extends Error {}
const hash=b=>createHash('sha256').update(b).digest('hex');
function createDiskStore(root){
 if(!root||!path.isAbsolute(root))throw new Error('YARA_DATA_DIR deve ser absoluto.');
 const base=path.resolve(root);
 if(base===path.parse(base).root)throw new Error('Diretório de dados inválido.');
 function resolve(key){
  if(typeof key!=='string'||!key.split('/').every(p=>/^[a-zA-Z0-9_-]+(?:\.json)?$/.test(p)))throw new Error('Caminho inválido.');
  return path.join(base,key);
 }
 async function read(file){try{return await fs.readFile(file);}catch(e){if(e.code==='ENOENT')return null;throw e;}}
 async function get(key,options){
  if(options?.access!=='private')throw new Error('Acesso inválido.');
  const body=await read(resolve(key));
  return body===null?null:{statusCode:200,stream:new Response(body).body,blob:{etag:hash(body)}};
 }
 async function put(key,body,options){
  if(options?.access!=='private')throw new Error('Acesso inválido.');
  const file=resolve(key),dir=path.dirname(file),lock=file+'.lock',tmp=file+'.tmp-'+randomUUID();
  await fs.mkdir(dir,{recursive:true,mode:0o700});
  let acquired=false;
  for(let i=0;i<100;i++){
   try{await fs.mkdir(lock,{mode:0o700});acquired=true;break;}
   catch(e){if(e.code!=='EEXIST')throw e;await delay(25);}
  }
  if(!acquired)throw new Error('Gravação bloqueada. Verifique o lock com o serviço parado.');
  try{
   const old=await read(file);
   if((old!==null&&!options.allowOverwrite)||(options.ifMatch!==undefined&&(old===null||hash(old)!==options.ifMatch)))throw new BlobPreconditionFailedError();
   const handle=await fs.open(tmp,'wx',0o600);
   try{await handle.writeFile(body);await handle.sync();}finally{await handle.close();}
   await fs.rename(tmp,file);
   const dh=await fs.open(dir,'r');
   try{await dh.sync();}finally{await dh.close();}
   return {pathname:key};
  }finally{
   try{await fs.unlink(tmp);}catch(e){if(e.code!=='ENOENT')throw e;}
   finally{await fs.rmdir(lock);}
  }
 }
 return {get,put,BlobPreconditionFailedError};
}
function configuredDisk(){
 if(process.env.VERCEL==='1')throw new Error('Backend de disco não é compatível com a Vercel.');
 return createDiskStore(process.env.YARA_DATA_DIR);
}
module.exports={createDiskStore,configuredDisk,BlobPreconditionFailedError};
