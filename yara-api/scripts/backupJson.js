'use strict';
require('dotenv').config();
const {configuredStore,createStore}=require('../config/jsonStore');
const collections=['usuarios','etnias','palavras','frases','acervo','eventos_timeline','depoimentos','contribuicoes','aldeias'];
async function main(){
 const source=process.env.YARA_JSON_PREFIX;
 const target=process.argv[2];
 if(!source||!target||source===target||target.startsWith(source+'/')||source.startsWith(target+'/')||!target.startsWith('backup/'))throw new Error('Informe um prefixo distinto e novo: backup/<identificador>');
 const sdk=require('../config/diskStore').configuredDisk();
 const from=await configuredStore();
 // Snapshots are individually consistent. Pause writes for a coordinated backup.
 for(const collection of collections){
  const {data}=await from.read(collection);
  await sdk.put(target+'/'+collection+'.json',JSON.stringify(data),{access:'private',contentType:'application/json',addRandomSuffix:false,allowOverwrite:false});
  console.log(collection+': '+data.records.length+' registro(s)');
 }
}
main().catch(()=>{console.error('Backup interrompido; confira o destino privado. Não sobrescreva o backup.');process.exitCode=1;});
