process.env.NODE_ENV='test';
process.env.JWT_SECRET='segredo-de-teste-apenas-local-nao-usar-em-producao';
jest.mock('./config/jsonStore',()=>({records:jest.fn(),mutate:jest.fn()}));
const store=require('./config/jsonStore');
const request=require('supertest');
const app=require('./app');
test('liveness is independent of private storage',async()=>{expect((await request(app).get('/health')).status).toBe(200);expect(store.records).not.toHaveBeenCalled();});
test('readiness fails safely when storage is unavailable',async()=>{store.records.mockRejectedValue(new Error('offline'));expect((await request(app).get('/ready')).status).toBe(503);});
