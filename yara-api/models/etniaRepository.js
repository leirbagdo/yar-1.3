/**
 * models/etniaRepository.js
 */
const pool = require('../config/db');

const etniaRepository = {
    async findAll() {
        const [rows] = await pool.execute('SELECT * FROM etnias ORDER BY nome');
        return rows;
    },

    async findBySlug(slug) {
        const [rows] = await pool.execute('SELECT * FROM etnias WHERE slug = ?', [slug]);
        return rows[0] || null;
    },

    /** Busca textual usada pelo Agente. */
    async buscar(tokens) {
        const cond = tokens.map(() => '(nome LIKE ? OR lingua LIKE ? OR slug LIKE ? OR descricao LIKE ?)').join(' OR ');
        const params = tokens.flatMap((t) => Array(4).fill(`%${t}%`));
        const [rows] = await pool.execute(`SELECT * FROM etnias WHERE ${cond} ORDER BY nome LIMIT 5`, params);
        return rows;
    },
};

module.exports = etniaRepository;
