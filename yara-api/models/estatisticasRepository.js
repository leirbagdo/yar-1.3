const {store}=require('./jsonHelpers');
module.exports={
 async contar(){const [e,p,a,d]=await Promise.all(['etnias','palavras','acervo','depoimentos'].map(c=>store.records(c)));return {etnias:e.length,palavras:p.length,palavras_validadas:p.filter(r=>r.validacao==='validado').length,acervo:a.filter(r=>r.publicacao_autorizada===true&&!r.excluido_em).length,depoimentos:d.filter(r=>r.status==='aprovado').length};}
};
