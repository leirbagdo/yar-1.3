/**
 * controllers/etniaController.js
 */
const etniaService = require('../services/etniaService');

const etniaController = {
    async listar(req, res, next) {
        try {
            res.json({ success: true, data: await etniaService.listar() });
        } catch (err) { next(err); }
    },

    async buscarPorSlug(req, res, next) {
        try {
            res.json({ success: true, data: await etniaService.buscarPorSlug(req.params.slug) });
        } catch (err) { next(err); }
    },
};

module.exports = etniaController;
