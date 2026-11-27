const timelineService = require('../services/timelineService');

module.exports = {
    async listar(req, res, next) {
        try {
            res.json({ success: true, data: await timelineService.listar() });
        } catch (err) { next(err); }
    },
};
