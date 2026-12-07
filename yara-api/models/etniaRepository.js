const {store,equal,has,by} = require('./jsonHelpers');
module.exports = {
 async findAll(){return (await store.records('etnias')).sort(by('nome'));},
 async findBySlug(slug){return (await store.records('etnias')).find(r=>equal(r.slug,slug)) || null;},
 async buscar(tokens){return (await this.findAll()).filter(r=>has(r,['nome','lingua','slug','descricao'],tokens)).slice(0,5);}
};
