const {store,equal,pick,by} = require('./jsonHelpers');
const {normalizarFrase} = require('./fraseNormalizacao');
const ranks = ['validado','hipotese','pendente','nao_documentado'];
const fields = ['termo','traducao','povo','variante','fonte','contexto','observacoes','validacao'];
const rank = r => ranks.includes(r.validacao) ? ranks.indexOf(r.validacao) : ranks.length;
module.exports = {
 async buscarTraducoes(termo,de,para){
  const [palavras,frases]=await Promise.all([store.records('palavras'),store.records('frases')]);
  const par=r=>equal(r.lingua_origem,de)&&equal(r.lingua_destino,para);
  const frase=normalizarFrase(termo);
  return [...palavras.filter(r=>par(r)&&equal(r.termo,termo)),...frases.filter(r=>par(r)&&frase&&normalizarFrase(r.termo)===frase)]
   .sort((a,b)=>rank(a)-rank(b)||by('variante')(a,b)).map(r=>pick(r,fields));
 },
 async buscarExata(tokens){return (await store.records('palavras')).filter(r=>tokens.some(t=>equal(r.termo,t)||equal(r.traducao,t))).slice(0,8).map(r=>pick(r,[...fields,'lingua_origem','lingua_destino']));}
};
