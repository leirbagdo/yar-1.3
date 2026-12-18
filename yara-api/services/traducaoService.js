/**
 * services/traducaoService.js
 * Traduz SOMENTE a partir do dicionário documentado (coleções `palavras` e `frases`).
 * Se o termo não está cadastrado, diz isso — nunca inventa tradução.
 */
const palavraRepository = require('../models/palavraRepository');
const { erroHttp } = require('../utils/erros');

const REGEX_LINGUA = /^[a-z][a-z-]{1,19}$/;

const ROTULO_VALIDACAO = {
    validado: 'Validado',
    hipotese: 'Hipótese linguística',
    pendente: 'Pendente de confirmação',
    nao_documentado: 'Não documentado',
};

function normalizarTermo(t) {
    return t.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
}

const traducaoService = {
    async traduzir({ texto, from, to } = {}) {
        if (typeof texto !== 'string' || !texto.trim() || !from || !to) throw erroHttp(400, 'Informe texto, from e to');
        if (!REGEX_LINGUA.test(from) || !REGEX_LINGUA.test(to)) throw erroHttp(400, 'Idioma inválido');
        if (from === to) throw erroHttp(400, 'Os idiomas de origem e destino devem ser diferentes');
        if (texto.length > 120) throw erroHttp(400, 'O dicionário traduz palavras e expressões de até 120 caracteres');

        const termo = normalizarTermo(texto);
        const linhas = await palavraRepository.buscarTraducoes(termo, from, to);

        if (linhas.length === 0) {
            return {
                original: texto.trim(), from, to, encontrado: false, traduzido: null, resultados: [],
                mensagem: 'Esta palavra ou frase ainda não está cadastrada no dicionário do Yarã. '
                    + 'Você pode sugerir uma tradução na página de Contribuição.',
            };
        }

        const resultados = linhas.map((l) => ({
            traducao: l.traducao,
            povo: l.povo,
            variante: l.variante || null,
            fonte: l.fonte,
            contexto: l.contexto,
            observacoes: l.observacoes,
            validacao: l.validacao,
            validacao_rotulo: ROTULO_VALIDACAO[l.validacao],
        }));

        return {
            original: texto.trim(), from, to, encontrado: true,
            traduzido: resultados[0].traducao, resultados, mensagem: null,
        };
    },
    ROTULO_VALIDACAO,
};

module.exports = traducaoService;
