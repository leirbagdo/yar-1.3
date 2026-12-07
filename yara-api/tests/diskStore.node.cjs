const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const os=require('node:os');
const path=require('node:path');
const {createStore}=require('../config/jsonStore');
const {createDiskStore}=require('../config/diskStore');
async function setup(t){
 const root=await fs.mkdtemp(path.join(os.tmpdir(),'yara-disk-'));
 t.after(()=>fs.rm(root,{recursive:true,force:true}));
 return {root,store:createStore(createDiskStore(root),'test/v1')};
}
test('files persist after store is recreated; initialization cannot overwrite',async t=>{
 const {root,store}=await setup(t);
 await store.initialize('usuarios',[]);
 await store.mutate('usuarios',d=>{d.records.push({id:d.nextId++});});
 const reopened=createStore(createDiskStore(root),'test/v1');
 assert.deepEqual((await reopened.read('usuarios')).data.records,[{id:1}]);
 await assert.rejects(reopened.initialize('usuarios',[]));
 assert.deepEqual((await reopened.read('usuarios')).data.records,[{id:1}]);
 assert.equal((await fs.stat(path.join(root,'test/v1/usuarios.json'))).mode&0o777,0o600);
});
test('conditional writes serialize competing independent store instances',async t=>{
 const {root,store}=await setup(t);
 await store.initialize('usuarios',[]);
 const other=createStore(createDiskStore(root),'test/v1');
 await Promise.all([store,other,store].map(s=>s.mutate('usuarios',d=>{d.records.push({id:d.nextId++});})));
 const {data}=await store.read('usuarios');
 assert.deepEqual(data.records.map(r=>r.id),[1,2,3]);
 assert.equal(data.nextId,4);
});
test('private documents round-trip and traversal is rejected',async t=>{
 const {root}=await setup(t);
 const sdk=createDiskStore(root);
 const key='test/v1/documentos/abc';
 await sdk.put(key,Buffer.from('%PDF-test'),{access:'private',allowOverwrite:false});
 const got=await sdk.get(key,{access:'private'});
 assert.equal(await new Response(got.stream).text(),'%PDF-test');
 await assert.rejects(sdk.get('../outside',{access:'private'}));
 await assert.rejects(sdk.get(key,{access:'public'}));
});
test('missing and corrupt files never trigger automatic reset',async t=>{
 const {root,store}=await setup(t);
 await assert.rejects(store.read('usuarios'),{status:503});
 await store.initialize('usuarios',[]);
 const file=path.join(root,'test/v1/usuarios.json');
 await fs.writeFile(file,'invalid');
 await assert.rejects(store.mutate('usuarios',()=>{}),{status:503});
 assert.equal(await fs.readFile(file,'utf8'),'invalid');
});
