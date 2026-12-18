'use strict';
// Importação aditiva e rastreável, exclusivamente a partir do manifesto revisado.
// Não substitui registros existentes nem publica contribuições de usuários.
const manifesto = require('../data/everton-tenetehar-notas-v1.json');
const { createHash } = require('node:crypto');
const normalizar = s => s.normalize('NFC').trim().toLowerCase().replace(/\s+/g, ' ');
const chave = r => JSON.stringify([r.lingua_origem, r.lingua_destino, normalizar(r.termo), normalizar(r.traducao), r.fonte]);
const checksum = createHash('sha256').update(JSON.stringify(manifesto)).digest('hex');

function registrosDoLivro() {
    const { fonte, lote, itens } = manifesto;
    if (manifesto.schema !== 1 || !/^[a-f0-9]{40}$/.test(fonte.git_blob) || !Array.isArray(itens) || !itens.length) throw new Error('Manifesto de glosas inválido.');
    const resultados = [];
    for (const item of itens) {
        if (![item.forma, item.glosa, item.tipo].every(s => typeof s === 'string' && s.trim()) ||
            !Number.isInteger(item.pagina) || item.pagina < 1 || !Number.isInteger(item.nota) || item.nota < 1 ||
            typeof item.bidirecional !== 'boolean' || (item.bidirecional && item.tipo !== 'lexical')) throw new Error('Glosa inválida.');
        const comum = {
            povo: 'Guajajara',
            variante: 'Tenetehar-Guajajara (grafia da fonte)',
            fonte: [fonte.autor, fonte.titulo, 'p. ' + item.pagina + ', nota ' + item.nota + ' (PDF p. ' + (item.pagina + 2) + ')'].join(' — '),
            contexto: [item.tipo, item.contexto].filter(Boolean).join('. '),
            validacao: 'pendente',
            observacoes: 'Glosa explícita na fonte; revisão linguística comunitária pendente. Tradução da obra: ' + fonte.tradutores.join(' e ') + '.',
            fonte_url: fonte.referencia + '#page=' + (item.pagina + 2),
            fonte_blob: fonte.git_blob,
            fonte_pagina: item.pagina,
            fonte_nota: item.nota,
            grafia_original: item.forma,
            lote_importacao: lote
        };
        resultados.push({...comum, termo: normalizar(item.forma), traducao: item.glosa, lingua_origem: 'guajajara', lingua_destino: 'pt'});
        if (item.bidirecional) resultados.push({...comum, termo: normalizar(item.glosa), traducao: item.forma, lingua_origem: 'pt', lingua_destino: 'guajajara'});
    }
    if (new Set(resultados.map(chave)).size !== resultados.length) throw new Error('Glosas duplicadas no manifesto.');
    return resultados;
}

async function importarGlosasEverton(store) {
    const entradas = registrosDoLivro();
    const lote = manifesto.lote;
    const at = new Date().toISOString();
    const verificar = d => {
        const audit = d.importacoesDicionario ?? [];
        if (!Array.isArray(audit)) throw new Error('Auditoria do dicionário inválida.');
        const anterior = audit.find(a => a.lote === lote);
        if (anterior && anterior.checksum !== checksum) throw new Error('Lote alterado: use uma nova versão.');
        return { audit, anterior };
    };
    // A leitura preliminar evita gravar novamente em toda inicialização.
    const { data } = await store.read('palavras');
    const { anterior } = verificar(data);
    if (anterior) return { novos: 0, jaAplicado: true, totalLote: anterior.ids.length };
    // A mutação compara novamente o lote sob o controle de concorrência do store.
    return store.mutate('palavras', d => {
        const { audit, anterior } = verificar(d);
        if (anterior) return { novos: 0, jaAplicado: true, totalLote: anterior.ids.length };
        const existentes = new Set(d.records.filter(r => typeof r.termo === 'string' && typeof r.traducao === 'string').map(chave));
        const ids = [];
        for (const entrada of entradas) {
            const k = chave(entrada);
            if (existentes.has(k)) continue;
            const id = d.nextId++;
            d.records.push({...entrada, id});
            ids.push(id);
            existentes.add(k);
        }
        d.importacoesDicionario = [...audit, { lote, checksum, fonteBlob: manifesto.fonte.git_blob, at, ids, totalManifesto: entradas.length }];
        return { novos: ids.length, jaAplicado: false, totalLote: ids.length };
    });
}
module.exports = { registrosDoLivro, importarGlosasEverton };
