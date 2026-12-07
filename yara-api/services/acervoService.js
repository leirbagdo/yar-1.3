const { randomUUID } = require('node:crypto');
const acervoRepository = require('../models/acervoRepository');
const { erroHttp } = require('../utils/erros');
const { texto, idInteiro } = require('../utils/validacao');

const TIPOS_VALIDOS=['documento','audio','video','imagem','outro'];
function tipo(mime) {
 if(!mime)return 'outro';
 if(mime==='application/pdf'||mime.includes('word'))return 'documento';
 for(const [p,t] of [['image/','imagem'],['audio/','audio'],['video/','video']])if(mime.startsWith(p))return t;
 return 'outro';
}
function normalizar(d={}) {
 return {
  titulo:texto(d.titulo,'O título',{max:200,obrigatorio:true}),
  descricao:texto(d.descricao,'A descrição',{max:5000}),
  idioma:texto(d.idioma,'O idioma',{max:100}),
  povo:texto(d.povo,'O povo',{max:100}),
  categoria:texto(d.categoria,'A categoria',{max:100}),
  autor:texto(d.autor,'O autor',{max:150}),
 };
}
function autorizacao(d) {
 if(d.publicacao_autorizada!=='true'&&d.publicacao_autorizada!==true)throw erroHttp(400,'Confirme a autorização para publicação do material.');
}
function apresentar(r) {
 const {blob_path,publicacao_autorizada,usuario_id,excluido_em,...rest}=r;
 return {...rest,arquivo:blob_path?'/api/acervo/'+r.id+'/arquivo':null};
}
async function salvar(arquivo) {
 if(!arquivo)return {};
 const prefix=process.env.YARA_JSON_PREFIX;
 if(!prefix||!/^[a-zA-Z0-9/_-]+$/.test(prefix))throw erroHttp(503,'Armazenamento não configurado.');
 const sdk=require('../config/diskStore').configuredDisk();
 const pathname=prefix+'/documentos/'+randomUUID();
 try{
  const blob=await sdk.put(pathname,arquivo.buffer,{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:arquivo.mimetype});
  return {blob_path:blob.pathname,arquivo:null,tamanho:arquivo.size,mime:arquivo.mimetype};
 }catch{throw erroHttp(503,'Não foi possível armazenar o documento.');}
}
async function buscar(id) {
 const item=await acervoRepository.findById(idInteiro(id));
 if(!item)throw erroHttp(404,'Item do acervo não encontrado');
 return item;
}
module.exports={
 async listar(){return (await acervoRepository.findAll()).map(apresentar);},
 async buscarPorId(id){return apresentar(await buscar(id));},
 async criar(dados,arquivo,usuarioId){
  const campos=normalizar(dados);autorizacao(dados);
  const file=await salvar(arquivo);
  const id=await acervoRepository.create({...campos,...file,tipo:TIPOS_VALIDOS.includes(dados.tipo)?dados.tipo:tipo(arquivo?.mimetype),publicacao_autorizada:true,usuario_id:usuarioId||null,autorizado_em:new Date().toISOString()});
  return apresentar(await buscar(id));
 },
 async atualizar(id,dados,arquivo){
  const existente=await buscar(id);const campos=normalizar(dados);autorizacao(dados);
  const file=await salvar(arquivo);
  if(!await acervoRepository.update(existente.id,{...campos,...file,tipo:TIPOS_VALIDOS.includes(dados.tipo)?dados.tipo:existente.tipo,publicacao_autorizada:true,autorizado_em:new Date().toISOString()}))throw erroHttp(404,'Item do acervo não encontrado');
  return apresentar(await buscar(id));
 },
 async excluir(id){const existente=await buscar(id);if(!await acervoRepository.remove(existente.id))throw erroHttp(404,'Item do acervo não encontrado');},
 async abrirArquivo(id){
  const item=await buscar(id);
  const prefix=process.env.YARA_JSON_PREFIX;
  if(!prefix||typeof item.blob_path!=='string'||!item.blob_path.startsWith(prefix+'/documentos/'))throw erroHttp(404,'Arquivo indisponível.');
  const sdk=require('../config/diskStore').configuredDisk();
  let result;try{result=await sdk.get(item.blob_path,{access:'private',useCache:false});}catch{throw erroHttp(503,'Arquivo temporariamente indisponível.');}
  if(!result||result.statusCode!==200||!result.stream)throw erroHttp(404,'Arquivo indisponível.');
  return result.stream;
 }
};
