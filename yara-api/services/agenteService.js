/**
 * services/agenteService.js — Agente Yarã.
 *
 * NÃO é um chatbot generativo. Ele só ENCONTRA e APRESENTA registros que já
 * existem no banco (etnias, dicionário, acervo, linha do tempo), sempre com
 * o nível de validação. Se nada for encontrado, diz explicitamente que não
 * há informação documentada. Não há texto gerado por modelo de linguagem,
 * portanto não há como "inventar" fatos linguísticos ou históricos.
 */
const {store,has} = require('../models/jsonHelpers');
const etniaRepository = require('../models/etniaRepository');
const palavraRepository = require('../models/palavraRepository');
const acervoRepository = require('../models/acervoRepository');
const timelineRepository = require('../models/timelineRepository');
const etniaService = require('./etniaService');
const { ROTULO_VALIDACAO } = require('./traducaoService');
const { erroHttp } = require('../utils/erros');

const STOPWORDS = new Set([
    'qual', 'quais', 'como', 'onde', 'quando', 'porque', 'que', 'quem', 'sobre', 'para', 'por', 'com', 'uma', 'uns',
    'umas', 'dos', 'das', 'nos', 'nas', 'dizer', 'fala', 'falam', 'significa', 'quero', 'saber', 'tem', 'existe',
    'diz', 'palavra', 'língua', 'lingua', 'povo', 'povos', 'indígena', 'indigena', 'maranhão', 'maranhao', 'ele',
    'ela', 'são', 'sao', 'foi', 'ser', 'é', 'em', 'de', 'do', 'da', 'no', 'na', 'um', 'os', 'as', 'se', 'isso',
]);

function extrairTokens(pergunta) {
    const brutos = pergunta.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}'’-]+/gu) || [];
    return [...new Set(brutos.filter((t) => t.length >= 3 && !STOPWORDS.has(t)))].slice(0, 6);
}

const SEM_INFO = 'Não há informação documentada no Yarã sobre isso. '
    + 'O agente só responde com o que está cadastrado no sistema e não completa lacunas. '
    + 'Se você tem esse conhecimento, pode contribuir pela página "Dados".';

const agenteService = {
    async responder({ pergunta } = {}) {
        if (typeof pergunta !== 'string' || !pergunta.trim()) throw erroHttp(400, 'Informe a pergunta');
        if (pergunta.length > 300) throw erroHttp(400, 'A pergunta deve ter no máximo 300 caracteres');

        const tokens = extrairTokens(pergunta);
        if (tokens.length === 0) {
            return { encontrado: false, resposta: 'Não entendi o assunto. Cite uma palavra, um povo ou um tema (ex.: "Guajajara", "terra").', referencias: [] };
        }

        const [etnias, palavras, acervo, eventos, frases] = await Promise.all([
            etniaRepository.buscar(tokens),
            palavraRepository.buscarExata(tokens),
            acervoRepository.buscar(tokens),
            timelineRepository.buscar(tokens),
            store.records('frases').then(rows => rows.filter(r=>has(r,['termo','traducao'],tokens)).slice(0,5)),
        ]);

        const referencias = [];
        for (const e of etnias.map(etniaService.apresentar)) {
            const partes = [];
            if (e.lingua) partes.push(`língua: ${e.lingua}`);
            if (e.tronco_linguistico !== 'Não documentado') partes.push(`tronco: ${e.tronco_linguistico}`);
            if (e.populacao) partes.push(`população: ${e.populacao.valor} (fonte: ${e.populacao.fonte})`);
            referencias.push({
                tipo: 'etnia', titulo: e.nome,
                detalhe: partes.length ? partes.join('; ') : 'Sem detalhes documentados.',
                validacao: ROTULO_VALIDACAO[e.nivel_validacao], fonte: null,
            });
        }
        for (const p of palavras) {
            referencias.push({
                tipo: 'palavra', titulo: `${p.termo} → ${p.traducao}`,
                detalhe: `${p.lingua_origem} → ${p.lingua_destino}${p.variante ? `; variante: ${p.variante}` : ''}`,
                validacao: ROTULO_VALIDACAO[p.validacao], fonte: p.fonte,
            });
        }
        for (const f of frases) {
            referencias.push({tipo:'frase',titulo:f.termo+' → '+f.traducao,detalhe:f.lingua_origem+' → '+f.lingua_destino,validacao:ROTULO_VALIDACAO[f.validacao]||'Pendente de confirmação',fonte:f.fonte||null});
        }
        for (const a of acervo) {
            referencias.push({
                tipo: 'acervo', titulo: a.titulo,
                detalhe: [a.povo && `povo: ${a.povo}`, a.autor && `autor: ${a.autor}`].filter(Boolean).join('; ') || 'Item do acervo digital.',
                validacao: null, fonte: null,
            });
        }
        for (const ev of eventos) {
            referencias.push({
                tipo: 'historia', titulo: `${ev.ano} — ${ev.titulo}`, detalhe: ev.descricao || '',
                validacao: ROTULO_VALIDACAO[ev.nivel_validacao], fonte: ev.fonte,
            });
        }

        if (referencias.length === 0) return { encontrado: false, resposta: SEM_INFO, referencias: [] };

        const semFonte = referencias.some((r) => r.tipo !== 'acervo' && !r.fonte);
        return {
            encontrado: true,
            resposta: `Encontrei ${referencias.length} registro(s) documentado(s) no Yarã.`
                + (semFonte ? ' Atenção: alguns ainda não têm fonte registrada ou estão pendentes de confirmação.' : ''),
            referencias,
        };
    },
};

module.exports = agenteService;
