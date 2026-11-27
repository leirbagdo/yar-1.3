/**
 * services/timelineService.js
 */
const timelineRepository = require('../models/timelineRepository');

const timelineService = {
    listar: () => timelineRepository.findAll(),
};

module.exports = timelineService;
