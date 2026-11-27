const express = require('express');
const estatisticasController = require('../controllers/estatisticasController');

const router = express.Router();
router.get('/', estatisticasController.obter);
module.exports = router;
