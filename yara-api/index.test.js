process.env.NODE_ENV='test';
process.env.JWT_SECRET='segredo-de-teste-apenas-local-nao-usar-em-producao';
jest.mock('./config/jsonStore',()=>({records:jest.fn(),mutate:jest.fn()}));
const store=require('./config/jsonStore');
const request=require('supertest');
const jwt=require('jsonwebtoken');
const bcrypt=require('bcrypt');
const app=require('./app');
let data;
const names=['usuarios','etnias','palavras','frases','acervo','eventos_timeline','depoimentos','contribuicoes','aldeias'];
const auth=role=>({Authorization:'Bearer '+jwt.sign({id:1,email:'teste@example.invalid',role},process.env.JWT_SECRET)});
beforeEach(()=>{
 data=Object.fromEntries(names.map(n=>[n,{schema:1,nextId:1,records:[]}]));
 store.records.mockReset().mockImplementation(async n=>structuredClone(data[n].records));
 store.mutate.mockReset().mockImplementation(async(n,fn)=>{const snapshot=structuredClone(data[n]);const result=fn(snapshot);data[n]=snapshot;return result;});
});
test('health and ready',async()=>{
 expect((await request(app).get('/health')).status).toBe(200);
 expect((await request(app).get('/ready')).status).toBe(200);
 store.records.mockRejectedValue(new Error('offline'));
 expect((await request(app).get('/ready')).status).toBe(503);
});
test('signup, bcrypt hash, normalized email, duplicate and login',async()=>{
 const payload={nome:'Teste',email:'TESTE@example.invalid',senha:'teste123',role:'admin'};
 expect((await request(app).post('/signup').send(payload)).status).toBe(201);
 const user=data.usuarios.records[0];
 expect(user.role).toBe('user');
 expect(user.email).toBe('teste@example.invalid');
 expect(await bcrypt.compare(payload.senha,user.senha_hash)).toBe(true);
 expect((await request(app).post('/signup').send(payload)).status).toBe(400);
 const login=await request(app).post('/login').send({email:payload.email,senha:payload.senha});
 expect(login.status).toBe(200);
 expect(jwt.verify(login.body.token,process.env.JWT_SECRET).role).toBe('user');
 expect((await request(app).post('/login').send({email:payload.email,senha:'incorreta'})).status).toBe(401);
});
test('missing dictionary entry is not invented',async()=>{
 const res=await request(app).post('/traduzir').send({texto:'xyz',from:'pt',to:'guajajara'});
 expect(res.status).toBe(200);expect(res.body.encontrado).toBe(false);expect(res.body.traduzido).toBeNull();
});
test('translation preserves provenance and pending status',async()=>{
 data.palavras.records=[{id:1,termo:'exemplo',traducao:'entrada-de-teste',lingua_origem:'pt',lingua_destino:'guajajara',validacao:'pendente',fonte:null}];
 const res=await request(app).post('/traduzir').send({texto:' EXEMPLO ',from:'pt',to:'guajajara'});
 expect(res.body.resultados[0]).toMatchObject({validacao:'pendente',fonte:null});
});
test('unreferenced population remains unknown',async()=>{
 data.etnias.records=[{id:1,nome:'Registro de teste',slug:'teste',populacao_estimada:123,populacao_fonte:null}];
 const res=await request(app).get('/etnia');expect(res.body.data[0].populacao).toBeNull();
});
test('agent returns no information when no records exist',async()=>{
 const res=await request(app).post('/agente').send({pergunta:'Qual o significado de palavraexemplo?'});
 expect(res.body.encontrado).toBe(false);
});
test('contribution stored without publishing a translation',async()=>{
 const res=await request(app).post('/contribuicao').send({nome:'Teste',tipo:'traducao',etnia:'Teste',palavra_portugues:'teste',traducao_sugerida:'entrada'});
 expect(res.status).toBe(201);expect(data.contribuicoes.records).toHaveLength(1);expect(data.palavras.records).toHaveLength(0);
});
test('testimony is pending and moderation requires admin',async()=>{
 expect((await request(app).post('/depoimentos').send({autor:'Teste',texto:'Relato de teste'})).status).toBe(201);
 expect(data.depoimentos.records[0].status).toBe('pendente');
 expect((await request(app).get('/depoimentos/pendentes')).status).toBe(401);
 expect((await request(app).get('/depoimentos/pendentes').set(auth('user'))).status).toBe(403);
 expect((await request(app).patch('/depoimentos/1/status').set(auth('admin')).send({status:'aprovado'})).status).toBe(200);
});
test('archive requires admin and explicit publication authorization',async()=>{
 expect((await request(app).post('/api/acervo').send({titulo:'Teste'})).status).toBe(401);
 expect((await request(app).post('/api/acervo').set(auth('user')).send({titulo:'Teste'})).status).toBe(403);
 expect((await request(app).post('/api/acervo').set(auth('admin')).send({titulo:'Teste'})).status).toBe(400);
 const res=await request(app).post('/api/acervo').set(auth('admin')).send({titulo:'Teste',publicacao_autorizada:true});
 expect(res.status).toBe(201);
 expect((await request(app).delete('/api/acervo/1').set(auth('admin'))).status).toBe(200);
 expect(data.acervo.records[0].excluido_em).toBeTruthy();
 expect((await request(app).get('/api/acervo')).body.data).toEqual([]);
});
test('invalid file signature is refused before upload',async()=>{
 const res=await request(app).post('/api/acervo').set(auth('admin')).field('titulo','Teste').field('publicacao_autorizada','true').attach('arquivo',Buffer.from('<html>'),{filename:'teste.png',contentType:'image/png'});
 expect(res.status).toBe(400);
});
test('CORS rejects unrelated origins',async()=>{
 expect((await request(app).get('/etnia').set('Origin','https://example.invalid')).status).toBe(403);
});
