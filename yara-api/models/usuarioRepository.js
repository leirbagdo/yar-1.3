/**
 * models/usuarioRepository.js — acesso à tabela `usuarios` (somente MySQL).
 */
const pool = require('../config/db');

const usuarioRepository = {
    async findByEmail(email) {
        const [rows] = await pool.execute('SELECT * FROM usuarios WHERE email = ?', [email]);
        return rows[0] || null;
    },

    /** @returns {Promise<boolean>} false se o e-mail já existe */
    async create({ nome, email, senhaHash }) {
        try {
            await pool.execute(
                'INSERT INTO usuarios (nome, email, senha_hash) VALUES (?, ?, ?)',
                [nome, email, senhaHash]
            );
            return true;
        } catch (err) {
            // A UNIQUE KEY do banco é a garantia real contra duplicidade
            // (um SELECT antes do INSERT teria condição de corrida).
            if (err.code === 'ER_DUP_ENTRY') return false;
            throw err;
        }
    },

    async definirRole(email, role) {
        const [r] = await pool.execute('UPDATE usuarios SET role = ? WHERE email = ?', [role, email]);
        return r.affectedRows > 0;
    },
};

module.exports = usuarioRepository;
