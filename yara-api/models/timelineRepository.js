/**
 * models/timelineRepository.js
 */
const pool = require('../config/db');

const timelineRepository = {
    async findAll() {
        const [rows] = await pool.execute(
            'SELECT id, ano, titulo, descricao, fonte, nivel_validacao FROM eventos_timeline ORDER BY ano ASC, id ASC'
        );
        return rows;
    },

    async buscar(tokens) {
        const cond = tokens.map(() => '(titulo LIKE ? OR descricao LIKE ?)').join(' OR ');
        const params = tokens.flatMap((t) => [`%${t}%`, `%${t}%`]);
        const [rows] = await pool.execute(
            `SELECT ano, titulo, descricao, fonte, nivel_validacao FROM eventos_timeline WHERE ${cond} ORDER BY ano LIMIT 5`,
            params
        );
        return rows;
    },
};

module.exports = timelineRepository;
