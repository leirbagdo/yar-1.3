'use strict';

/**
 * Private JSON persistence for a small academic prototype.
 * No automatic database reset on missing, corrupt or inaccessible storage.
 * One snapshot per collection; optimistic concurrency across instances.
 */
const COLLECTIONS = new Set(['usuarios', 'etnias', 'palavras', 'acervo', 'eventos_timeline', 'depoimentos', 'contribuicoes', 'frases', 'aldeias']);

function unavailable(message) {
    return Object.assign(new Error(message), { status: 503 });
}

function validate(data) {
    if (!data || data.schema !== 1 || !Number.isSafeInteger(data.nextId) ||
        data.nextId < 1 || !Array.isArray(data.records)) {
        throw unavailable('Formato do armazenamento JSON inválido.');
    }
    const ids = new Set();
    for (const row of data.records) {
        if (!row || !Number.isSafeInteger(row.id) || row.id < 1 ||
            row.id >= data.nextId || ids.has(row.id)) {
            throw unavailable('Identificadores inconsistentes no armazenamento JSON.');
        }
        ids.add(row.id);
    }
    return data;
}

function createStore(sdk, prefix = 'yara/v1') {
    if (!/^[a-zA-Z0-9/_-]+$/.test(prefix)) throw new Error('Prefixo JSON inválido.');
    function pathname(collection) {
        if (!COLLECTIONS.has(collection)) throw new Error('Coleção desconhecida.');
        return prefix + '/' + collection + '.json';
    }
    async function read(collection) {
        let result;
        try { result = await sdk.get(pathname(collection), { access: 'private', useCache: false }); }
        catch { throw unavailable('Não foi possível acessar o armazenamento JSON.'); }
        if (!result || result.statusCode !== 200 || !result.stream || !result.blob?.etag) {
            throw unavailable('Coleção JSON indisponível ou ainda não inicializada.');
        }
        let data;
        try { data = JSON.parse(await new Response(result.stream).text()); }
        catch { throw unavailable('Coleção JSON corrompida.'); }
        return { data: validate(data), etag: result.blob.etag };
    }
    async function mutate(collection, change) {
        // change must be synchronous and free of external side effects:
        // it can be evaluated again after a concurrent write.
        for (let attempt = 0; attempt < 5; attempt++) {
            const { data, etag } = await read(collection);
            const result = change(data);
            if (result && typeof result.then === 'function') throw new Error('Mutação assíncrona não permitida.');
            validate(data);
            try {
                await sdk.put(pathname(collection), JSON.stringify(data), {
                    access: 'private', contentType: 'application/json',
                    addRandomSuffix: false, allowOverwrite: true, ifMatch: etag,
                });
                return result;
            } catch (err) {
                if (!(err instanceof sdk.BlobPreconditionFailedError)) throw unavailable('Não foi possível confirmar a gravação JSON.');
            }
        }
        throw unavailable('Conflito de gravação. Tente novamente.');
    }
    async function initialize(collection, records) {
        const nextId = records.reduce((max, row) => Math.max(max, row.id), 0) + 1;
        const data = validate({ schema: 1, nextId, records });
        // Explicit initialization only. Never overwrite an existing collection.
        await sdk.put(pathname(collection), JSON.stringify(data), {
            access: 'private', contentType: 'application/json',
            addRandomSuffix: false, allowOverwrite: false,
        });
    }
    return { read, mutate, initialize };
}

let store;
async function configuredStore() {
    if (!store) {
        const mode = process.env.YARA_STORAGE || 'disk';
        if (!['disk','postgres'].includes(mode)) throw unavailable('Modo de armazenamento inválido.');
        const prefix = process.env.YARA_JSON_PREFIX;
        if (!prefix) throw unavailable('Prefixo do armazenamento não configurado.');
        const sdk = mode === 'postgres'
            ? require('./postgresStore').createPostgresStore(require('./postgresStore').configuredPool(), prefix)
            : require('./diskStore').configuredDisk();
        store = createStore(sdk, prefix);
    }
    return store;
}

module.exports = {
    createStore, validate, configuredStore,
    async records(collection) { return (await (await configuredStore()).read(collection)).data.records; },
    async mutate(collection, change) { return (await configuredStore()).mutate(collection, change); },
};
