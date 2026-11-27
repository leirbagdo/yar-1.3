/**
 * services/estatisticasService.js
 */
const estatisticasRepository = require('../models/estatisticasRepository');

module.exports = { obter: () => estatisticasRepository.contar() };
