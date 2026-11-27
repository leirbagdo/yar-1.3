/**
 * routes/index.js — agrega todas as rotas.
 *
 *   POST /signup  POST /login
 *   GET  /etnia            GET /etnia/:slug
 *   POST /traduzir         POST /agente
 *   GET  /timeline         GET /estatisticas
 *   GET  /depoimentos      POST /depoimentos
 *   GET  /depoimentos/pendentes (admin)   PATCH /depoimentos/:id/status (admin)
 *   POST /contribuicao
 *   GET|POST|PUT|DELETE /api/acervo
 */
const express = require('express');

const router = express.Router();

router.use('/', require('./authRoutes'));
router.use('/etnia', require('./etniaRoutes'));
router.use('/traduzir', require('./traducaoRoutes'));
router.use('/agente', require('./agenteRoutes'));
router.use('/timeline', require('./timelineRoutes'));
router.use('/estatisticas', require('./estatisticasRoutes'));
router.use('/depoimentos', require('./depoimentoRoutes'));
router.use('/contribuicao', require('./contribuicaoRoutes'));
router.use('/api/acervo', require('./acervoRoutes'));

module.exports = router;
