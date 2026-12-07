const {store,equal,append,now} = require('./jsonHelpers');
module.exports = {
 async findByEmail(email){return (await store.records('usuarios')).find(r=>equal(r.email,email))||null;},
 async create({nome,email,senhaHash}){return store.mutate('usuarios',d=>{if(d.records.some(r=>equal(r.email,email)))return false;append(d,{nome,email,senha_hash:senhaHash,role:'user',created_at:now()});return true;});},
 async definirRole(email,role){if(!['user','admin'].includes(role))throw new Error('Papel inválido');return store.mutate('usuarios',d=>{const r=d.records.find(r=>equal(r.email,email));if(!r)return false;r.role=role;return true;});}
};
