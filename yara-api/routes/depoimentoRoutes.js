/**
 * routes/depoimentoRoutes.js
 * GET /pendentes vem ANTES de qualquer rota com :id para não ser capturada por ela.
 */
const express = require('express');
const depoimentoController = require('../controllers/depoimentoController');
const { autenticar, apenasAdmin } = require('../middlewares/auth');
const { escritaLimiter } = require('../middlewares/rateLimiter');

const router = express.Router();

router.get('/', depoimentoController.listar);
router.get('/pendentes', autenticar, apenasAdmin, depoimentoController.listarPendentes);
router.post('/', escritaLimiter, depoimentoController.criar);
router.patch('/:id/status', autenticar, apenasAdmin, depoimentoController.moderar);

module.exports = router;
