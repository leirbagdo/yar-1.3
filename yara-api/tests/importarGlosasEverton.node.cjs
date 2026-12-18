'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const {createStore}=require('../config/jsonStore');
const {createDiskStore}=require('../config/diskStore');
const {registrosDoLivro,importarGlosasEverton}=require('../scripts/importarGlosasEverton');

test('glosas preservam grafia e referência, sem elevar a validação',()=>{
    const rows=registrosDoLivro();
    assert.equal(rows.length,16);
    assert.ok(rows.every(r=>r.fonte&&r.fonte_url&&r.fonte_pagina&&r.fonte_nota&&r.validacao==='pendente'));
    assert.equal(rows.find(r=>r.termo==='ancião'&&r.lingua_origem==='pt').traducao,'tàmuz');
    assert.equal(rows.find(r=>r.termo==='tuwihaw').traducao,'chefe');
    assert.ok(!rows.some(r=>r.termo==='espírito forte'&&r.lingua_origem==='pt'));
    assert.ok(!rows.some(r=>r.termo==='pedra preciosa'&&r.lingua_origem==='pt'));
});
test('importação atômica é aditiva, preserva registros e não duplica em reinício',async t=>{
    const root=await fs.mkdtemp(path.join(os.tmpdir(),'yara-glosas-'));
    t.after(()=>fs.rm(root,{force:true,recursive:true}));
    const store=createStore(createDiskStore(root),'teste/glosas');
    const anterior={id:7,termo:'ancião',traducao:'exemplo antigo',lingua_origem:'pt',lingua_destino:'guajajara',validacao:'pendente',fonte:null};
    await store.initialize('palavras',[anterior]);
    await store.initialize('usuarios',[{id:1,nome:'teste'}]);
    const resultado=await importarGlosasEverton(store);
    assert.deepEqual(resultado,{novos:16,jaAplicado:false,totalLote:16});
    const {data}=await store.read('palavras');
    assert.deepEqual(data.records[0],anterior);
    assert.equal(data.records.length,17);
    assert.equal(data.nextId,24);
    assert.equal(new Set(data.records.map(r=>r.id)).size,17);
    assert.equal(data.importacoesDicionario[0].ids.length,16);
    const depois=await importarGlosasEverton(store);
    assert.deepEqual(depois,{novos:0,jaAplicado:true,totalLote:16});
    assert.deepEqual((await store.read('palavras')).data,data);
    assert.deepEqual((await store.read('usuarios')).data.records,[{id:1,nome:'teste'}]);
});
test('não inicializa coleção ausente',async t=>{
    const root=await fs.mkdtemp(path.join(os.tmpdir(),'yara-glosas-'));
    t.after(()=>fs.rm(root,{force:true,recursive:true}));
    const store=createStore(createDiskStore(root),'teste/ausente');
    await assert.rejects(importarGlosasEverton(store),{status:503});
    await assert.rejects(store.read('palavras'),{status:503});
});
