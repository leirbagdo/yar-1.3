const {store,append,now,has,newest,pick}=require('./jsonHelpers');
module.exports={
 async findAll(){return (await store.records('acervo')).filter(r=>r.publicacao_autorizada===true&&!r.excluido_em).sort(newest('data_upload'));},
 async findById(id){return (await store.records('acervo')).find(r=>r.id===Number(id)&&r.publicacao_autorizada===true&&!r.excluido_em)||null;},
 async create(i){return store.mutate('acervo',d=>append(d,{...i,data_upload:now()}));},
 async update(id,i){return store.mutate('acervo',d=>{const r=d.records.find(r=>r.id===Number(id)&&!r.excluido_em);if(!r)return false;const {arquivo,tamanho,...rest}=i;Object.assign(r,rest);if(arquivo!=null)r.arquivo=arquivo;if(tamanho!=null)r.tamanho=tamanho;return true;});},
 async buscar(tokens){return (await this.findAll()).filter(r=>has(r,['titulo','descricao','povo','idioma'],tokens)).slice(0,5).map(r=>pick(r,['id','titulo','descricao','povo','idioma','autor']));},
 async remove(id){return store.mutate('acervo',d=>{const r=d.records.find(r=>r.id===Number(id)&&!r.excluido_em);if(!r)return false;r.excluido_em=now();return true;});}
};
