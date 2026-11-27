/**
 * services/contribuicaoService.js
 * Contribuições ficam com status 'recebido' até revisão humana: nada
 * enviado por aqui entra automaticamente no dicionário.
 */
const contribuicaoRepository = require('../models/contribuicaoRepository');
const { erroHttp } = require('../utils/erros');
const { texto, REGEX_EMAIL } = require('../utils/validacao');

const TIPOS = ['documento', 'foto', 'audio', 'video', 'relato', 'traducao', 'outro'];

const contribuicaoService = {
    async criar(d = {}) {
        const tipo = d.tipo || 'outro';
        if (!TIPOS.includes(tipo)) throw erroHttp(400, 'Tipo de contribuição inválido');

        const email = texto(d.email, 'O e-mail', { max: 100 });
        if (email && !REGEX_EMAIL.test(email)) throw erroHttp(400, 'Formato de e-mail inválido');

        const ehTraducao = tipo === 'traducao';
        const dados = {
            nome: texto(d.nome, 'O nome', { max: 100, obrigatorio: true }),
            email,
            tipo,
            etnia: texto(d.etnia, 'A etnia/comunidade', { max: 100, obrigatorio: ehTraducao }),
            palavra_portugues: texto(d.palavra_portugues, 'A palavra em português', { max: 120, obrigatorio: ehTraducao }),
            traducao_sugerida: texto(d.traducao_sugerida, 'A tradução sugerida', { max: 120, obrigatorio: ehTraducao }),
            descricao: texto(d.descricao, 'A descrição', { max: 5000, obrigatorio: !ehTraducao }),
        };
        if (!dados.descricao) dados.descricao = 'Sugestão de tradução enviada pelo formulário.';

        await contribuicaoRepository.create(dados);
    },
};

module.exports = contribuicaoService;
