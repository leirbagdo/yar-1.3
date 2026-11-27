/**
 * models/contribuicaoRepository.js
 */
const pool = require('../config/db');

const contribuicaoRepository = {
    async create({ nome, email, tipo, etnia, palavra_portugues, traducao_sugerida, descricao }) {
        await pool.execute(
            `INSERT INTO contribuicoes (nome, email, tipo, etnia, palavra_portugues, traducao_sugerida, descricao)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [nome, email, tipo, etnia, palavra_portugues, traducao_sugerida, descricao]
        );
    },
};

module.exports = contribuicaoRepository;
