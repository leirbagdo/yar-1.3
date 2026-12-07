const {store,append,now}=require('./jsonHelpers');
module.exports={
 async create({nome,email,tipo,etnia,palavra_portugues,traducao_sugerida,descricao}){await store.mutate('contribuicoes',d=>append(d,{nome,email,tipo,etnia,palavra_portugues,traducao_sugerida,descricao,status:'recebido',created_at:now()}));}
};
