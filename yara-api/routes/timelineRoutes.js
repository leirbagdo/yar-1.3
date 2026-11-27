const express = require('express');
const timelineController = require('../controllers/timelineController');

const router = express.Router();
router.get('/', timelineController.listar);
module.exports = router;
