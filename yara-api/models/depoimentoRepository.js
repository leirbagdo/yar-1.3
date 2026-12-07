const {store,append,now,pick,by,newest}=require('./jsonHelpers');
const fields=['id','autor','etnia','texto','created_at'];
module.exports={
 async findAprovados(){return (await store.records('depoimentos')).filter(r=>r.status==='aprovado').sort(newest('created_at')).map(r=>pick(r,fields));},
 async findPendentes(){return (await store.records('depoimentos')).filter(r=>r.status==='pendente').sort(by('created_at')).map(r=>pick(r,fields));},
 async create({autor,texto,etnia}){await store.mutate('depoimentos',d=>append(d,{autor,texto,etnia,status:'pendente',created_at:now()}));},
 async updateStatus(id,status){return store.mutate('depoimentos',d=>{const r=d.records.find(r=>r.id===Number(id));if(!r)return false;r.status=status;return true;});}
};
