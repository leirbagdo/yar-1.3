const express = require('express');
const etniaController = require('../controllers/etniaController');

const router = express.Router();
router.get('/', etniaController.listar);
router.get('/:slug', etniaController.buscarPorSlug);
module.exports = router;
