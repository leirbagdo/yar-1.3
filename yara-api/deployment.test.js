/** Tests for the Vercel deployment contract; no real MySQL or files. */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'segredo_de_teste';
process.env.VERCEL = '1';

jest.mock('./config/db', () => ({ execute: jest.fn(), getConnection: jest.fn() }));

const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('./app');
const pool = require('./config/db');
const { UPLOADS_PERSISTENTES } = require('./config/upload');

beforeEach(() => pool.execute.mockReset());

test('liveness does not require a database', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
    expect(pool.execute).not.toHaveBeenCalled();
});

test('readiness checks the database and returns 503 on failure', async () => {
    pool.execute.mockResolvedValueOnce([[{ '1': 1 }]]);
    expect((await request(app).get('/ready')).status).toBe(200);
    pool.execute.mockRejectedValueOnce(new Error('database unavailable'));
    const res = await request(app).get('/ready');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'unavailable', database: 'unavailable' });
});

test('serverless archive writes fail closed before touching database or disk', async () => {
    expect(UPLOADS_PERSISTENTES).toBe(false);
    const token = jwt.sign({ id: 1, role: 'admin' }, process.env.JWT_SECRET);
    const authorization = 'Bearer ' + token;
    expect((await request(app).post('/api/acervo').send({ titulo: 'teste' })).status).toBe(401);
    for (const req of [
        request(app).post('/api/acervo').send({ titulo: 'teste' }),
        request(app).put('/api/acervo/1').send({ titulo: 'teste' }),
        request(app).delete('/api/acervo/1'),
    ]) {
        expect((await req.set('Authorization', authorization)).status).toBe(503);
    }
    expect(pool.execute).not.toHaveBeenCalled();
});
