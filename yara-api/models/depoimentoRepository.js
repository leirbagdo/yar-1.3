/**
 * models/depoimentoRepository.js
 */
const pool = require('../config/db');

const depoimentoRepository = {
    async findAprovados() {
        const [rows] = await pool.execute(
            "SELECT id, autor, etnia, texto, created_at FROM depoimentos WHERE status = 'aprovado' ORDER BY created_at DESC"
        );
        return rows;
    },

    async findPendentes() {
        const [rows] = await pool.execute(
            "SELECT id, autor, etnia, texto, created_at FROM depoimentos WHERE status = 'pendente' ORDER BY created_at ASC"
        );
        return rows;
    },

    async create({ autor, texto, etnia }) {
        await pool.execute(
            "INSERT INTO depoimentos (autor, texto, etnia, status) VALUES (?, ?, ?, 'pendente')",
            [autor, texto, etnia]
        );
    },

    /** @returns {Promise<boolean>} false se o id não existe */
    async updateStatus(id, status) {
        const [r] = await pool.execute('UPDATE depoimentos SET status = ? WHERE id = ?', [status, id]);
        return r.affectedRows > 0;
    },
};

module.exports = depoimentoRepository;
