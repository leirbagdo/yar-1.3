/**
 * routes/acervoRoutes.js — montado em /api/acervo.
 * Leitura pública; escrita só para admin. Ordem na escrita:
 * autenticar -> apenasAdmin -> multer (grava) -> validarAssinatura (confere bytes).
 * Autenticar ANTES do multer evita que visitantes anônimos gravem arquivos no disco.
 */
const express = require('express');
const acervoController = require('../controllers/acervoController');
const { autenticar, apenasAdmin } = require('../middlewares/auth');
const { upload, validarAssinatura } = require('../config/upload');

const router = express.Router();

router.get('/', acervoController.listar);
router.get('/:id', acervoController.buscarPorId);

router.post('/', autenticar, apenasAdmin, upload.single('arquivo'), validarAssinatura, acervoController.criar);
router.put('/:id', autenticar, apenasAdmin, upload.single('arquivo'), validarAssinatura, acervoController.atualizar);
router.delete('/:id', autenticar, apenasAdmin, acervoController.excluir);

module.exports = router;
