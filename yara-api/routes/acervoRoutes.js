/**
 * routes/acervoRoutes.js — montado em /api/acervo.
 * Leitura pública; escrita só para admin. Ordem na escrita:
 * autenticar -> apenasAdmin -> multer (grava) -> validarAssinatura (confere bytes).
 * Autenticar ANTES do multer evita que visitantes anônimos gravem arquivos no disco.
 */
const express = require('express');
const acervoController = require('../controllers/acervoController');
const { autenticar, apenasAdmin } = require('../middlewares/auth');
const { upload, validarAssinatura, UPLOADS_PERSISTENTES } = require('../config/upload');

const router = express.Router();

// Do not create or remove records whose files cannot be persisted.
function exigirArmazenamento(req, res, next) {
    if (!UPLOADS_PERSISTENTES) {
        return res.status(503).json({ success: false, message: 'Alterações no acervo indisponíveis: armazenamento persistente não configurado.' });
    }
    return next();
}

router.get('/', acervoController.listar);
router.get('/:id', acervoController.buscarPorId);

router.post('/', autenticar, apenasAdmin, exigirArmazenamento, upload.single('arquivo'), validarAssinatura, acervoController.criar);
router.put('/:id', autenticar, apenasAdmin, exigirArmazenamento, upload.single('arquivo'), validarAssinatura, acervoController.atualizar);
router.delete('/:id', autenticar, apenasAdmin, exigirArmazenamento, acervoController.excluir);

module.exports = router;
