/**
 * app.js — monta o Express (middlewares, estáticos, rotas, erros).
 * Separado de index.js para os testes importarem o app sem app.listen().
 */
const express = require('express');
const cors = require('cors');
const path = require('path');

const env = require('./config/env');
const routes = require('./routes');
const store = require('./config/jsonStore');
const { errorHandler, notFoundHandler } = require('./middlewares/errorHandler');
const { erroHttp } = require('./utils/erros');

const app = express();

app.disable('x-powered-by');

// Cabeçalhos de segurança básicos (sem dependência extra)
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
});

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || env.ALLOWED_ORIGINS.includes(origin)) return callback(null, true);
        return callback(erroHttp(403, 'Origem não permitida pelo CORS'));
    },
    credentials: true,
}));

app.use(express.json({ limit: '100kb' }));

// Uploads públicos. Só tipos não executáveis são aceitos (sem HTML/SVG/JS) e o
// `nosniff` global impede o navegador de "adivinhar" outro tipo.
app.use('/uploads', express.static(path.join(__dirname, env.UPLOAD_DIR)));

// Liveness and readiness are separate; never expose credentials or DB errors.
app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.get('/ready', async (req, res) => {
    try {
        await Promise.all(['usuarios','etnias','palavras','acervo','eventos_timeline','depoimentos','contribuicoes','frases','aldeias'].map(c => store.records(c)));
        return res.json({ status: 'ready', storage: 'connected' });
    } catch {
        return res.status(503).json({ status: 'unavailable', storage: 'unavailable' });
    }
});

app.use('/', routes);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
