/**
 * services/depoimentoService.js — "Nossa Voz".
 * Fluxo: envio público (fica pendente) -> moderação admin -> listagem pública.
 */
const depoimentoRepository = require('../models/depoimentoRepository');
const { erroHttp } = require('../utils/erros');
const { texto, idInteiro } = require('../utils/validacao');

const depoimentoService = {
    listarAprovados: () => depoimentoRepository.findAprovados(),
    listarPendentes: () => depoimentoRepository.findPendentes(),

    async criar({ autor, texto: corpo, etnia } = {}) {
        await depoimentoRepository.create({
            autor: texto(autor, 'O autor', { max: 100, obrigatorio: true }),
            texto: texto(corpo, 'O texto', { max: 2000, obrigatorio: true }),
            etnia: texto(etnia, 'A etnia', { max: 100 }),
        });
    },

    async moderar(id, status) {
        if (!['aprovado', 'rejeitado'].includes(status)) {
            throw erroHttp(400, "status deve ser 'aprovado' ou 'rejeitado'");
        }
        const existe = await depoimentoRepository.updateStatus(idInteiro(id), status);
        if (!existe) throw erroHttp(404, 'Depoimento não encontrado');
    },
};

module.exports = depoimentoService;
