'use strict';
require('dotenv').config();
const { configuredStore } = require('../config/jsonStore');
const { readFileSync } = require('node:fs');
const path = require('node:path');

// Source: existing yara_db.sql seed. These are unverified catalog entries.
const entries = [
 ['guajajara','Guajajara','Tenetehara','Tupi','oeste'],
 ['kaapor',"Ka'apor","Ka'apor",'Tupi','norte'],
 ['awa-guaja','Awá-Guajá','Awá','Tupi','norte'],
 ['canela-apa','Canela Apãniekrã','Canela','Jê','centro'],
 ['canela-ram','Canela Ramkokamekrã','Canela','Jê','centro'],
 ['gaviao','Gavião','Pukobiê','Jê','oeste'],
 ['krikati','Krikati','Krikati','Jê','oeste'],
 ['kreye','Kreye','Kreye','Jê','sul'],
 ['krenye','Krenyê','Krenyê','Jê','sul'],
 ['timbira','Timbira','Timbira','Jê','centro'],
 ['gamela','Gamela',null,'Não documentado','leste']
];
function seeds() {
 const dic = JSON.parse(readFileSync(path.join(__dirname,'../legado/dicionario.json'),'utf8'));
 const palavras=[];
 for(const [pair, terms] of Object.entries(dic)) {
  const [de,para] = pair.split('-');
  for(const [termo,traducao] of Object.entries(terms)) {
   if(typeof traducao !== 'string') throw new Error('Entrada legada inesperada');
   palavras.push({id:palavras.length+1,termo:termo.normalize('NFC').trim().toLowerCase(),traducao,lingua_origem:de,lingua_destino:para,povo:de==='guajajara'||para==='guajajara'?'Guajajara':null,variante:'',fonte:null,contexto:null,validacao:'pendente',observacoes:'Importado de legado/dicionario.json; sem fonte bibliográfica registrada.'});
  }
 }
 return {usuarios:[],etnias:entries.map(([slug,nome,lingua,tronco_linguistico,regiao],i)=>({id:i+1,slug,nome,lingua,tronco_linguistico,regiao,nivel_validacao:lingua?'pendente':'nao_documentado',populacao_estimada:null,populacao_fonte:null,populacao_ano:null,territorio:null,descricao:null,foto_url:null})),palavras,frases:[],aldeias:[],acervo:[],depoimentos:[],contribuicoes:[],eventos_timeline:[
 {id:1,ano:1612,titulo:'Fundação de São Luís',descricao:'Fundação de São Luís pelos franceses e início de conflitos territoriais na região.',fonte:null,nivel_validacao:'pendente'},
 {id:2,ano:1910,titulo:'Criação do SPI',descricao:'Serviço de Proteção aos Índios — primeiro órgão federal indigenista.',fonte:null,nivel_validacao:'pendente'},
 {id:3,ano:1988,titulo:'Constituição Federal',descricao:'Art. 231 reconhece direitos originários sobre terras e a organização social indígena.',fonte:null,nivel_validacao:'pendente'}
 ]};
}
async function main() {
 if(!process.argv.includes('--confirm-new-prefix')) throw new Error('Inicialização explícita: use --confirm-new-prefix somente em prefixo novo e autorizado.');
 const store=await configuredStore();
 for(const [collection,records] of Object.entries(seeds())) {
  await store.initialize(collection,records);
  console.log(collection+': '+records.length+' registro(s)');
 }
}
if(require.main===module)main().catch(()=>{console.error('Inicialização interrompida. Verifique o prefixo e as coleções existentes; não sobrescreva.');process.exitCode=1;});
module.exports={seeds};
