const {store,equal,pick,by} = require('./jsonHelpers');
const ranks = ['validado','hipotese','pendente','nao_documentado'];
const fields = ['termo','traducao','povo','variante','fonte','contexto','observacoes','validacao'];
const rank = r => ranks.includes(r.validacao) ? ranks.indexOf(r.validacao) : ranks.length;
module.exports = {
 async buscarTraducoes(termo,de,para){return (await store.records('palavras')).filter(r=>equal(r.termo,termo)&&equal(r.lingua_origem,de)&&equal(r.lingua_destino,para)).sort((a,b)=>rank(a)-rank(b)||by('variante')(a,b)).map(r=>pick(r,fields));},
 async buscarExata(tokens){return (await store.records('palavras')).filter(r=>tokens.some(t=>equal(r.termo,t)||equal(r.traducao,t))).slice(0,8).map(r=>pick(r,[...fields,'lingua_origem','lingua_destino']));}
};
