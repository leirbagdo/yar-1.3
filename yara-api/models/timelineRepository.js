const {store,has,pick} = require('./jsonHelpers');
const fields=['id','ano','titulo','descricao','fonte','nivel_validacao'];
module.exports = {
 async findAll(){return (await store.records('eventos_timeline')).sort((a,b)=>a.ano-b.ano||a.id-b.id).map(r=>pick(r,fields));},
 async buscar(tokens){return (await this.findAll()).filter(r=>has(r,['titulo','descricao'],tokens)).slice(0,5);}
};
