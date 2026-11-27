const agenteService = require('../services/agenteService');

module.exports = {
    async responder(req, res, next) {
        try {
            res.json({ success: true, ...(await agenteService.responder(req.body)) });
        } catch (err) { next(err); }
    },
};
