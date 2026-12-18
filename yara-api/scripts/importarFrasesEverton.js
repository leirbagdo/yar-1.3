'use strict';
const manifesto = require('../data/everton-tenetehar-frases-v1.json');
const { normalizarFrase } = require('../models/fraseNormalizacao');
const { createHash } = require('node:crypto');
const checksum = createHash('sha256').update(JSON.stringify(manifesto)).digest('hex');
const chave = r => JSON.stringify([r.lingua_origem, r.lingua_destino, normalizarFrase(r.termo), normalizarFrase(r.traducao), r.fonte]);

function registrosFrases() {
    const { fonte, lote, itens } = manifesto;
    const rows = [];
    if (manifesto.schema !== 1 || !/^[a-f0-9]{40}$/.test(fonte.git_blob) || !Array.isArray(itens) || !itens.length) throw Error('Manifesto de frases inválido.');
    for (const item of itens) {
        if (![item.pt, item.guajajara].every(s => typeof s === 'string' && s.trim() && s.length <= 120) ||
            ![item.pagina_pt,item.pagina_guajajara].every(p => Number.isInteger(p) && p > 0)) throw Error('Frase de fonte inválida.');
        const comum = {
            povo: 'Guajajara',
            variante: 'Tenetehar-Guajajara (grafia da fonte)',
            fonte: fonte.autor + ' — ' + fonte.titulo + ' — Guajajara p. ' + item.pagina_guajajara + ' (PDF p. ' + (item.pagina_guajajara + 2) + '); português p. ' + item.pagina_pt + ' (PDF p. ' + (item.pagina_pt + 2) + ')',
            fonte_url: fonte.referencia,
            fonte_blob: fonte.git_blob,
            fonte_pagina_guajajara: item.pagina_guajajara,
            fonte_pagina_pt: item.pagina_pt,
            contexto: 'Frase contextual do diálogo. ' + item.contexto,
            observacoes: 'Correspondência entre as versões da obra; não é tradução composicional. Revisão linguística comunitária pendente. Tradução da obra: ' + fonte.tradutores.join(' e ') + '.',
            validacao: 'pendente',
            lote_importacao: lote
        };
        rows.push({...comum, termo: item.pt, traducao: item.guajajara, lingua_origem: 'pt', lingua_destino: 'guajajara'});
        rows.push({...comum, termo: item.guajajara, traducao: item.pt, lingua_origem: 'guajajara', lingua_destino: 'pt'});
    }
    if (new Set(rows.map(chave)).size !== rows.length) throw Error('Frases duplicadas no manifesto.');
    return rows;
}
async function importarFrasesEverton(store) {
    const rows = registrosFrases();
    const lote = manifesto.lote;
    const at = new Date().toISOString();
    const verificar = d => {
        const audit = d.importacoesFrases ?? [];
        if (!Array.isArray(audit)) throw Error('Auditoria das frases inválida.');
        const anterior = audit.find(a => a.lote === lote);
        if (anterior && (anterior.checksum !== checksum || !Array.isArray(anterior.ids))) throw Error('Lote de frases alterado: use uma nova versão.');
        return { audit, anterior };
    };
    const { anterior } = verificar((await store.read('frases')).data);
    if (anterior) return { novos: 0, totalLote: anterior.ids.length };
    return store.mutate('frases', d => {
        const { audit, anterior } = verificar(d);
        if (anterior) return { novos: 0, totalLote: anterior.ids.length };
        const existentes = new Set(d.records.map(chave));
        const ids = [];
        for (const row of rows) {
            const k = chave(row);
            if (existentes.has(k)) continue;
            const id = d.nextId++;
            d.records.push({...row, id});
            ids.push(id);
            existentes.add(k);
        }
        d.importacoesFrases = [...audit, { lote, checksum, fonteBlob: manifesto.fonte.git_blob, at, ids, totalManifesto: rows.length }];
        return { novos: ids.length, totalLote: ids.length };
    });
}
module.exports = { registrosFrases, importarFrasesEverton };
