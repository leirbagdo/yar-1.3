const express = require('express');
const contribuicaoController = require('../controllers/contribuicaoController');
const { escritaLimiter } = require('../middlewares/rateLimiter');

const router = express.Router();
router.post('/', escritaLimiter, contribuicaoController.criar);
module.exports = router;
