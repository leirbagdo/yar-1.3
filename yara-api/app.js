/**
 * app.js — monta o Express (middlewares, estáticos, rotas, erros).
 * Separado de index.js para os testes importarem o app sem app.listen().
 */
const express = require('express');
const cors = require('cors');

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

// Optional same-origin frontend; never expose the private volume or sources.
if (process.env.YARA_SERVE_WEB === '1') {
    const path = require('node:path');
    const fs = require('node:fs');
    const dist = path.resolve(__dirname, '../yara-web/dist');
    if (!fs.existsSync(path.join(dist, 'index.html'))) throw new Error('Build do front-end ausente.');
    app.use(express.static(dist, { dotfiles: 'deny', index: 'index.html', redirect: false }));
}

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
