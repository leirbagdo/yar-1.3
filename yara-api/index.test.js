/**
 * Testes da API Yarã (Jest + Supertest).
 *
 * Herméticos: o pool do MySQL é SUBSTITUÍDO por um mock (jest.mock), então
 * os testes não dependem de banco, não gravam arquivos de dados e podem
 * rodar em qualquer máquina/CI. Conceito: "test double" — trocamos a
 * dependência externa por algo que controlamos.
 *
 * Rodar: npm test
 */
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'segredo_de_teste';

jest.mock('./config/db', () => ({ execute: jest.fn(), getConnection: jest.fn() }));

const fs = require('fs');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const request = require('supertest');

const pool = require('./config/db');
const app = require('./index');
const { UPLOAD_PATH } = require('./config/upload');

const tokenAdmin = jwt.sign({ id: 1, email: 'a@a.com', role: 'admin' }, process.env.JWT_SECRET);
const tokenUser = jwt.sign({ id: 2, email: 'u@u.com', role: 'user' }, process.env.JWT_SECRET);
const auth = (t) => ({ Authorization: `Bearer ${t}` });

/** Programa o mock: recebe pares [trechoDoSQL, resposta]. */
function sqlMock(rotas) {
    pool.execute.mockImplementation(async (sql, params) => {
        for (const [trecho, resp] of rotas) {
            if (sql.includes(trecho)) return typeof resp === 'function' ? resp(params) : resp;
        }
        throw new Error(`SQL não previsto no teste: ${sql.slice(0, 60)}`);
    });
}

beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest.spyOn(console, 'warn').mockImplementation(() => {});
});
beforeEach(() => pool.execute.mockReset());

describe('POST /signup', () => {
    test('recusa corpo vazio', async () => {
        const res = await request(app).post('/signup').send({});
        expect(res.status).toBe(400);
        expect(res.body.success).toBe(false);
    });
    test('recusa e-mail inválido', async () => {
        const res = await request(app).post('/signup').send({ nome: 'T', email: 'nao-e-email', senha: '123456' });
        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/e-mail/i);
    });
    test('recusa senha curta', async () => {
        const res = await request(app).post('/signup').send({ nome: 'T', email: 'x@x.com', senha: '123' });
        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/6 caracteres/);
    });
    test('cadastra, normalizando e-mail e guardando hash (nunca a senha)', async () => {
        sqlMock([['INSERT INTO usuarios', [{}]]]);
        const res = await request(app).post('/signup').send({ nome: 'Ana', email: 'Ana@X.com ', senha: 'segredo1' });
        expect(res.status).toBe(201);
        const [, params] = pool.execute.mock.calls[0];
        expect(params[1]).toBe('ana@x.com');
        expect(params[2]).not.toBe('segredo1');
        expect(await bcrypt.compare('segredo1', params[2])).toBe(true);
    });
    test('e-mail duplicado (UNIQUE do banco) vira 400', async () => {
        pool.execute.mockRejectedValue(Object.assign(new Error('dup'), { code: 'ER_DUP_ENTRY' }));
        const res = await request(app).post('/signup').send({ nome: 'Ana', email: 'a@x.com', senha: 'segredo1' });
        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/já cadastrado/);
    });
});

describe('POST /login', () => {
    let hash;
    beforeAll(async () => { hash = await bcrypt.hash('segredo1', 4); });

    test('retorna token JWT com o papel do usuário', async () => {
        sqlMock([['FROM usuarios', [[{ id: 7, nome: 'Ana', email: 'ana@x.com', senha_hash: hash, role: 'admin' }]]]]);
        const res = await request(app).post('/login').send({ email: 'ANA@x.com', senha: 'segredo1' });
        expect(res.status).toBe(200);
        expect(jwt.verify(res.body.token, process.env.JWT_SECRET)).toMatchObject({ id: 7, role: 'admin' });
        expect(res.body.user).toEqual({ nome: 'Ana', email: 'ana@x.com', role: 'admin' });
        expect(pool.execute.mock.calls[0][1]).toEqual(['ana@x.com']); // login normaliza como o cadastro
    });
    test('senha errada e e-mail inexistente dão a MESMA mensagem 401', async () => {
        sqlMock([['FROM usuarios', [[{ id: 7, nome: 'Ana', email: 'ana@x.com', senha_hash: hash, role: 'user' }]]]]);
        const errada = await request(app).post('/login').send({ email: 'ana@x.com', senha: 'outra123' });
        sqlMock([['FROM usuarios', [[]]]]);
        const inexistente = await request(app).post('/login').send({ email: 'z@x.com', senha: 'segredo1' });
        expect(errada.status).toBe(401);
        expect(inexistente.status).toBe(401);
        expect(errada.body.message).toBe(inexistente.body.message);
    });
});

describe('GET /etnia', () => {
    const base = { id: 1, slug: 'guajajara', nome: 'Guajajara', lingua: 'Tenetehara', tronco_linguistico: 'Tupi', regiao: 'centro', nivel_validacao: 'pendente' };
    test('NÃO expõe população sem fonte', async () => {
        sqlMock([['FROM etnias', [[{ ...base, populacao_estimada: 20000, populacao_fonte: null }]]]]);
        const res = await request(app).get('/etnia');
        expect(res.body.data[0].populacao).toBeNull();
    });
    test('expõe população junto com fonte e ano', async () => {
        sqlMock([['FROM etnias', [[{ ...base, populacao_estimada: 100, populacao_fonte: 'Censo X', populacao_ano: 2022 }]]]]);
        const res = await request(app).get('/etnia');
        expect(res.body.data[0].populacao).toEqual({ valor: 100, fonte: 'Censo X', ano: 2022 });
    });
    test('slug inválido = 400; inexistente = 404', async () => {
        expect((await request(app).get('/etnia/Isso%20Nao')).status).toBe(400);
        sqlMock([['FROM etnias', [[]]]]);
        expect((await request(app).get('/etnia/nao-existe')).status).toBe(404);
    });
    test('banco fora do ar responde 503 (não 500)', async () => {
        pool.execute.mockRejectedValue(Object.assign(new Error('x'), { code: 'ECONNREFUSED' }));
        expect((await request(app).get('/etnia')).status).toBe(503);
    });
});

describe('POST /traduzir', () => {
    test('exige texto, from e to', async () => {
        expect((await request(app).post('/traduzir').send({})).status).toBe(400);
        expect((await request(app).post('/traduzir').send({ texto: 'a', from: 'pt', to: 'pt' })).status).toBe(400);
    });
    test('devolve tradução com variante, fonte e nível de validação', async () => {
        sqlMock([['FROM palavras', [[{ termo: 'terra', traducao: 'Ywy', povo: 'Guajajara', variante: '', fonte: null, contexto: null, observacoes: null, validacao: 'pendente' }]]]]);
        const res = await request(app).post('/traduzir').send({ texto: '  Terra ', from: 'pt', to: 'guajajara' });
        expect(res.body).toMatchObject({ encontrado: true, traduzido: 'Ywy' });
        expect(res.body.resultados[0]).toMatchObject({ validacao: 'pendente', validacao_rotulo: 'Pendente de confirmação', fonte: null });
        expect(pool.execute.mock.calls[0][1]).toEqual(['terra', 'pt', 'guajajara']); // termo normalizado
    });
    test('palavra ausente: NÃO inventa tradução', async () => {
        sqlMock([['FROM palavras', [[]]]]);
        const res = await request(app).post('/traduzir').send({ texto: 'constructor', from: 'pt', to: 'guajajara' });
        expect(res.body).toMatchObject({ encontrado: false, traduzido: null, resultados: [] });
        expect(res.body.mensagem).toMatch(/não está cadastrada/);
    });
});

describe('POST /agente', () => {
    test('sem registros: diz explicitamente que não há informação documentada', async () => {
        sqlMock([['FROM etnias', [[]]], ['FROM palavras', [[]]], ['FROM acervo', [[]]], ['FROM eventos_timeline', [[]]]]);
        const res = await request(app).post('/agente').send({ pergunta: 'Qual a história do povo Xavante?' });
        expect(res.body.encontrado).toBe(false);
        expect(res.body.resposta).toMatch(/Não há informação documentada/);
        expect(res.body.referencias).toEqual([]);
    });
    test('com registros: responde só com o que veio do banco, citando validação', async () => {
        sqlMock([
            ['FROM etnias', [[]]],
            ['FROM palavras', [[{ termo: 'terra', traducao: 'Ywy', lingua_origem: 'pt', lingua_destino: 'guajajara', variante: '', fonte: null, validacao: 'pendente' }]]],
            ['FROM acervo', [[]]], ['FROM eventos_timeline', [[]]],
        ]);
        const res = await request(app).post('/agente').send({ pergunta: 'Como se diz terra?' });
        expect(res.body.encontrado).toBe(true);
        expect(res.body.referencias[0]).toMatchObject({ tipo: 'palavra', titulo: 'terra → Ywy', validacao: 'Pendente de confirmação' });
        expect(res.body.resposta).toMatch(/sem fonte|pendentes/);
    });
    test('valida a pergunta', async () => {
        expect((await request(app).post('/agente').send({})).status).toBe(400);
        expect((await request(app).post('/agente').send({ pergunta: 'x'.repeat(301) })).status).toBe(400);
    });
});

describe('Depoimentos (Nossa Voz)', () => {
    test('envio público fica pendente', async () => {
        sqlMock([['INSERT INTO depoimentos', [{}]]]);
        const res = await request(app).post('/depoimentos').send({ autor: 'Ana', texto: 'Minha história' });
        expect(res.status).toBe(201);
        expect(pool.execute.mock.calls[0][0]).toMatch(/'pendente'/);
    });
    test('recusa texto vazio ou gigante', async () => {
        expect((await request(app).post('/depoimentos').send({ autor: 'Ana' })).status).toBe(400);
        expect((await request(app).post('/depoimentos').send({ autor: 'Ana', texto: 'x'.repeat(2001) })).status).toBe(400);
    });
    test('moderação e fila de pendentes exigem admin', async () => {
        expect((await request(app).get('/depoimentos/pendentes')).status).toBe(401);
        expect((await request(app).get('/depoimentos/pendentes').set(auth(tokenUser))).status).toBe(403);
        expect((await request(app).patch('/depoimentos/1/status').set(auth(tokenUser)).send({ status: 'aprovado' })).status).toBe(403);
    });
    test('admin modera; status inválido = 400; id inexistente = 404', async () => {
        sqlMock([['UPDATE depoimentos', [{ affectedRows: 1 }]]]);
        expect((await request(app).patch('/depoimentos/1/status').set(auth(tokenAdmin)).send({ status: 'aprovado' })).status).toBe(200);
        expect((await request(app).patch('/depoimentos/1/status').set(auth(tokenAdmin)).send({ status: 'pendente' })).status).toBe(400);
        sqlMock([['UPDATE depoimentos', [{ affectedRows: 0 }]]]);
        expect((await request(app).patch('/depoimentos/99/status').set(auth(tokenAdmin)).send({ status: 'rejeitado' })).status).toBe(404);
    });
});

describe('POST /contribuicao', () => {
    test('tradução exige etnia, palavra e sugestão', async () => {
        const res = await request(app).post('/contribuicao').send({ nome: 'Ana', tipo: 'traducao' });
        expect(res.status).toBe(400);
    });
    test('grava sugestão completa', async () => {
        sqlMock([['INSERT INTO contribuicoes', [{}]]]);
        const res = await request(app).post('/contribuicao').send({
            nome: 'Ana', tipo: 'traducao', etnia: 'Guajajara', palavra_portugues: 'chuva', traducao_sugerida: 'amana',
        });
        expect(res.status).toBe(201);
        expect(pool.execute.mock.calls[0][1]).toEqual(['Ana', null, 'traducao', 'Guajajara', 'chuva', 'amana', 'Sugestão de tradução enviada pelo formulário.']);
    });
    test('rejeita tipo desconhecido e e-mail inválido', async () => {
        expect((await request(app).post('/contribuicao').send({ nome: 'A', descricao: 'd', tipo: 'hack' })).status).toBe(400);
        expect((await request(app).post('/contribuicao').send({ nome: 'A', descricao: 'd', email: 'x' })).status).toBe(400);
    });
});

describe('Acervo', () => {
    const arquivosAntes = () => fs.readdirSync(UPLOAD_PATH).filter((f) => f !== '.gitkeep');

    test('leitura é pública', async () => {
        sqlMock([['FROM acervo', [[]]]]);
        expect((await request(app).get('/api/acervo')).status).toBe(200);
    });
    test('escrita: anônimo 401, usuário comum 403', async () => {
        expect((await request(app).post('/api/acervo').field('titulo', 'x')).status).toBe(401);
        expect((await request(app).post('/api/acervo').set(auth(tokenUser)).field('titulo', 'x')).status).toBe(403);
    });
    test('upload falsificado (HTML rotulado como PNG) é barrado e apagado', async () => {
        const antes = arquivosAntes();
        const res = await request(app).post('/api/acervo').set(auth(tokenAdmin))
            .field('titulo', 'Falso')
            .attach('arquivo', Buffer.from('<html><script>alert(1)</script></html>'), { filename: 'x.png', contentType: 'image/png' });
        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/não corresponde/);
        expect(arquivosAntes()).toEqual(antes);
    });
    test('tipo não permitido (text/html) é recusado', async () => {
        const res = await request(app).post('/api/acervo').set(auth(tokenAdmin))
            .field('titulo', 'H').attach('arquivo', Buffer.from('<html>'), { filename: 'x.html', contentType: 'text/html' });
        expect(res.status).toBe(400);
    });
    test('título vazio não deixa arquivo órfão no disco', async () => {
        const antes = arquivosAntes();
        const res = await request(app).post('/api/acervo').set(auth(tokenAdmin))
            .field('titulo', '').attach('arquivo', Buffer.from('%PDF-1.4 ok'), { filename: 'a.pdf', contentType: 'application/pdf' });
        expect(res.status).toBe(400);
        await new Promise((r) => setTimeout(r, 100)); // unlink é assíncrono
        expect(arquivosAntes()).toEqual(antes);
    });
    test('PDF válido é aceito e cadastrado', async () => {
        sqlMock([
            ['INSERT INTO acervo', [{ insertId: 5 }]],
            ['SELECT * FROM acervo WHERE id', [[{ id: 5, titulo: 'Doc', arquivo: '/uploads/x.pdf', tipo: 'documento' }]]],
        ]);
        const res = await request(app).post('/api/acervo').set(auth(tokenAdmin))
            .field('titulo', 'Doc').attach('arquivo', Buffer.from('%PDF-1.4 ok'), { filename: 'a.pdf', contentType: 'application/pdf' });
        expect(res.status).toBe(201);
        const nome = pool.execute.mock.calls[0][1][6].replace('/uploads/', '');
        fs.unlinkSync(`${UPLOAD_PATH}/${nome}`); // limpa o arquivo criado pelo teste
    });
    test('id não numérico = 400', async () => {
        expect((await request(app).get('/api/acervo/abc')).status).toBe(400);
    });
});

describe('Segurança geral', () => {
    test('CORS: origem fora da whitelist = 403', async () => {
        const res = await request(app).get('/etnia').set('Origin', 'http://evil.com');
        expect(res.status).toBe(403);
    });
    test('JSON malformado = 400 sem vazar detalhes', async () => {
        const res = await request(app).post('/agente').set('Content-Type', 'application/json').send('{bad');
        expect(res.status).toBe(400);
        expect(res.body.message).toBe('JSON inválido');
    });
    test('rota inexistente = 404', async () => {
        expect((await request(app).get('/nada')).status).toBe(404);
    });
});
