const estatisticasService = require('../services/estatisticasService');

module.exports = {
    async obter(req, res, next) {
        try {
            res.json({ success: true, data: await estatisticasService.obter() });
        } catch (err) { next(err); }
    },
};
