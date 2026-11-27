/**
 * models/acervoRepository.js — acesso à tabela `acervo` (somente MySQL).
 */
const pool = require('../config/db');

const acervoRepository = {
    async findAll() {
        const [rows] = await pool.execute('SELECT * FROM acervo ORDER BY data_upload DESC');
        return rows;
    },

    async findById(id) {
        const [rows] = await pool.execute('SELECT * FROM acervo WHERE id = ?', [id]);
        return rows[0] || null;
    },

    async create(i) {
        const [r] = await pool.execute(
            `INSERT INTO acervo (titulo, descricao, idioma, povo, categoria, autor, arquivo, tipo, tamanho, usuario_id)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [i.titulo, i.descricao, i.idioma, i.povo, i.categoria, i.autor, i.arquivo, i.tipo, i.tamanho, i.usuario_id]
        );
        return r.insertId;
    },

    async update(id, i) {
        // COALESCE: sem arquivo novo, mantém o que já estava gravado
        await pool.execute(
            `UPDATE acervo SET titulo = ?, descricao = ?, idioma = ?, povo = ?, categoria = ?,
                autor = ?, arquivo = COALESCE(?, arquivo), tipo = ?, tamanho = COALESCE(?, tamanho)
             WHERE id = ?`,
            [i.titulo, i.descricao, i.idioma, i.povo, i.categoria, i.autor, i.arquivo, i.tipo, i.tamanho, id]
        );
    },

    /** Busca textual usada pelo Agente. */
    async buscar(tokens) {
        const cond = tokens.map(() => '(titulo LIKE ? OR descricao LIKE ? OR povo LIKE ? OR idioma LIKE ?)').join(' OR ');
        const params = tokens.flatMap((t) => Array(4).fill(`%${t}%`));
        const [rows] = await pool.execute(
            `SELECT id, titulo, descricao, povo, idioma, autor FROM acervo WHERE ${cond} ORDER BY data_upload DESC LIMIT 5`,
            params
        );
        return rows;
    },

    async remove(id) {
        await pool.execute('DELETE FROM acervo WHERE id = ?', [id]);
    },
};

module.exports = acervoRepository;
