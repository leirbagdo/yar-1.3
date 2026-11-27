/**
 * controllers/traducaoController.js
 * (o service agora é assíncrono: consulta o MySQL)
 */
const traducaoService = require('../services/traducaoService');

const traducaoController = {
    async traduzir(req, res, next) {
        try {
            res.json({ success: true, ...(await traducaoService.traduzir(req.body)) });
        } catch (err) { next(err); }
    },
};

module.exports = traducaoController;
