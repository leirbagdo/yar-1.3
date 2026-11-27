const express = require('express');
const agenteController = require('../controllers/agenteController');
const { escritaLimiter } = require('../middlewares/rateLimiter');

const router = express.Router();
router.post('/', escritaLimiter, agenteController.responder);
module.exports = router;
