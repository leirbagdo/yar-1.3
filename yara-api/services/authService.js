/**
 * services/authService.js — cadastro e login (bcrypt + JWT).
 */
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const usuarioRepository = require('../models/usuarioRepository');
const env = require('../config/env');
const { erroHttp } = require('../utils/erros');
const { texto, REGEX_EMAIL } = require('../utils/validacao');

function gerarToken(u) {
    return jwt.sign({ id: u.id, email: u.email, role: u.role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN });
}

const authService = {
    async cadastrar({ nome, email, senha } = {}) {
        const nomeOk = texto(nome, 'O nome', { max: 100, obrigatorio: true });
        const emailOk = texto(email, 'O e-mail', { max: 100, obrigatorio: true }).toLowerCase();
        if (!REGEX_EMAIL.test(emailOk)) throw erroHttp(400, 'Formato de e-mail inválido');
        if (typeof senha !== 'string' || !senha) throw erroHttp(400, 'A senha é obrigatória');
        if (senha.length < 6) throw erroHttp(400, 'A senha precisa ter pelo menos 6 caracteres');
        // bcrypt só considera os primeiros 72 bytes; limitar evita DoS e falsa sensação de segurança
        if (Buffer.byteLength(senha,'utf8') > 72) throw erroHttp(400, 'A senha pode ter no máximo 72 bytes');

        const senhaHash = await bcrypt.hash(senha, env.SALT_ROUNDS);
        const criado = await usuarioRepository.create({ nome: nomeOk, email: emailOk, senhaHash });
        if (!criado) throw erroHttp(400, 'E-mail já cadastrado');
    },

    async autenticar({ email, senha } = {}) {
        if (typeof email !== 'string' || !email.trim()) throw erroHttp(400, 'O e-mail é obrigatório');
        if (typeof senha !== 'string' || !senha) throw erroHttp(400, 'A senha é obrigatória');

        if (Buffer.byteLength(senha,'utf8') > 72) throw erroHttp(401, 'E-mail ou senha incorretos');

        // Mesma normalização do cadastro (antes o login não aplicava lowercase
        // e quem digitasse "Maria@x.com" não conseguia entrar).
        const usuario = await usuarioRepository.findByEmail(email.toLowerCase().trim());
        const confere = usuario && await bcrypt.compare(senha, usuario.senha_hash);
        if (!confere) throw erroHttp(401, 'E-mail ou senha incorretos');

        return {
            token: gerarToken(usuario),
            user: { nome: usuario.nome, email: usuario.email, role: usuario.role },
        };
    },
};

module.exports = authService;
