const {test}=require('node:test');
const assert=require('node:assert/strict');
const {createStore,validate}=require('../config/jsonStore');
class Conflict extends Error {}
function fake(){
 const blobs=new Map();let version=0;let conflict=0;
 return {blobs,BlobPreconditionFailedError:Conflict,
  async get(key){const b=blobs.get(key);return b?{statusCode:200,stream:new Response(b.body).body,blob:{etag:b.etag}}:null;},
  async put(key,body,opt){
   assert.equal(opt.access,'private');
   const old=blobs.get(key);
   if(old&&!opt.allowOverwrite)throw new Conflict();
   if(opt.ifMatch&&opt.ifMatch!==old?.etag)throw new Conflict();
   if(conflict>0&&opt.ifMatch){conflict--;throw new Conflict();}
   blobs.set(key,{body,etag:String(++version)});
  },
  conflict(n){conflict=n;}
 };
}
test('initialization never overwrites an existing collection',async()=>{
 const sdk=fake(),store=createStore(sdk,'test/a');
 await store.initialize('usuarios',[]);
 await assert.rejects(store.initialize('usuarios',[{id:1}]));
 assert.deepEqual((await store.read('usuarios')).data.records,[]);
});
test('concurrent writes do not lose records or reuse IDs',async()=>{
 const sdk=fake(),store=createStore(sdk,'test/b');
 await store.initialize('usuarios',[]);
 const add=()=>store.mutate('usuarios',d=>{const id=d.nextId++;d.records.push({id});return id;});
 const ids=await Promise.all([add(),add(),add()]);
 assert.deepEqual(ids.sort((a,b)=>a-b),[1,2,3]);
 const reopened=createStore(sdk,'test/b');
 assert.equal((await reopened.read('usuarios')).data.records.length,3);
});
test('missing or corrupt storage never resets data',async()=>{
 const sdk=fake(),store=createStore(sdk,'test/c');
 await assert.rejects(store.mutate('usuarios',()=>{}),{status:503});
 assert.equal(sdk.blobs.size,0);
 sdk.blobs.set('test/c/usuarios.json',{body:'invalid',etag:'1'});
 await assert.rejects(store.mutate('usuarios',()=>{}),{status:503});
 assert.equal(sdk.blobs.get('test/c/usuarios.json').body,'invalid');
});
test('retries are bounded and failure preserves the original snapshot',async()=>{
 const sdk=fake(),store=createStore(sdk,'test/d');
 await store.initialize('usuarios',[]);sdk.conflict(5);
 await assert.rejects(store.mutate('usuarios',d=>d.records.push({id:d.nextId++})),{status:503});
 assert.deepEqual((await store.read('usuarios')).data.records,[]);
});
test('invalid identifiers and duplicate IDs are rejected',()=>{
 for(const data of [{schema:1,nextId:2,records:[{id:1},{id:1}]},{schema:1,nextId:1,records:[{id:1}]}])assert.throws(()=>validate(data),{status:503});
});
test('collections and prefixes are isolated',async()=>{
 const sdk=fake(),a=createStore(sdk,'test/a'),b=createStore(sdk,'test/b');
 await a.initialize('usuarios',[]);await assert.rejects(b.read('usuarios'),{status:503});
 await assert.rejects(a.read('../usuarios'));
});
