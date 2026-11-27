/**
 * middlewares/errorHandler.js — SEMPRE o último app.use().
 * Nenhum stack trace ou detalhe interno vaza para o cliente.
 */
const multer = require('multer');

const CODIGOS_BANCO_INDISPONIVEL = ['ECONNREFUSED', 'ETIMEDOUT', 'ENOTFOUND', 'PROTOCOL_CONNECTION_LOST', 'ER_ACCESS_DENIED_ERROR', 'ER_BAD_DB_ERROR'];

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
    console.error('[ERRO]', err.code || '', err.message);

    if (err instanceof multer.MulterError) {
        const msg = err.code === 'LIMIT_FILE_SIZE' ? 'Arquivo maior que o limite permitido.' : err.message;
        return res.status(400).json({ success: false, message: msg });
    }
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ success: false, message: 'JSON inválido' });
    }
    if (err.type === 'entity.too.large') {
        return res.status(413).json({ success: false, message: 'Requisição grande demais' });
    }
    if (CODIGOS_BANCO_INDISPONIVEL.includes(err.code)) {
        return res.status(503).json({ success: false, message: 'Banco de dados indisponível. Tente novamente em instantes.' });
    }

    const status = err.status || 500;
    return res.status(status).json({
        success: false,
        message: status === 500 ? 'Erro interno do servidor' : err.message,
    });
}

function notFoundHandler(req, res) {
    res.status(404).json({ success: false, message: 'Rota não encontrada' });
}

module.exports = { errorHandler, notFoundHandler };
