/**
 * services/etniaService.js
 * Regra de integridade: população só é exposta se tiver FONTE registrada.
 * Valor sem fonte continua no banco (nada é apagado), mas a API não o
 * apresenta como fato.
 */
const etniaRepository = require('../models/etniaRepository');
const { erroHttp } = require('../utils/erros');

function apresentar(e) {
    const documentada = e.populacao_estimada != null && !!e.populacao_fonte;
    return {
        id: e.id,
        slug: e.slug,
        nome: e.nome,
        lingua: e.lingua,
        tronco_linguistico: e.tronco_linguistico,
        regiao: e.regiao,
        territorio: e.territorio,
        descricao: e.descricao,
        nivel_validacao: e.nivel_validacao,
        populacao: documentada
            ? { valor: e.populacao_estimada, fonte: e.populacao_fonte, ano: e.populacao_ano }
            : null,
    };
}

const etniaService = {
    async listar() {
        return (await etniaRepository.findAll()).map(apresentar);
    },

    async buscarPorSlug(slug) {
        if (typeof slug !== 'string' || !/^[a-z0-9-]{1,60}$/.test(slug)) throw erroHttp(400, 'Identificador inválido');
        const e = await etniaRepository.findBySlug(slug);
        if (!e) throw erroHttp(404, 'Etnia não encontrada');
        return apresentar(e);
    },
    apresentar,
};

module.exports = etniaService;
