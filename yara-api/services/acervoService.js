/**
 * services/acervoService.js — regras do acervo digital.
 */
const fs = require('fs');
const path = require('path');
const acervoRepository = require('../models/acervoRepository');
const { UPLOAD_PATH } = require('../config/upload');
const { erroHttp } = require('../utils/erros');
const { texto, idInteiro } = require('../utils/validacao');

const TIPOS_VALIDOS = ['documento', 'audio', 'video', 'imagem', 'outro'];

function inferirTipoPorMime(mime) {
    if (!mime) return 'outro';
    if (mime === 'application/pdf' || mime.includes('word')) return 'documento';
    if (mime.startsWith('image/')) return 'imagem';
    if (mime.startsWith('audio/')) return 'audio';
    if (mime.startsWith('video/')) return 'video';
    return 'outro';
}

function removerArquivoFisico(caminhoPublico) {
    if (!caminhoPublico) return;
    fs.unlink(path.join(UPLOAD_PATH, path.basename(caminhoPublico)), (err) => {
        if (err && err.code !== 'ENOENT') console.error('Falha ao remover arquivo físico:', err.message);
    });
}

/** Valida/normaliza os campos de texto (limites = tamanho das colunas). */
function normalizar(d = {}) {
    return {
        titulo: texto(d.titulo, 'O título', { max: 200, obrigatorio: true }),
        descricao: texto(d.descricao, 'A descrição', { max: 5000 }),
        idioma: texto(d.idioma, 'O idioma', { max: 100 }),
        povo: texto(d.povo, 'O povo', { max: 100 }),
        categoria: texto(d.categoria, 'A categoria', { max: 100 }),
        autor: texto(d.autor, 'O autor', { max: 150 }),
    };
}

const acervoService = {
    listar: () => acervoRepository.findAll(),

    async buscarPorId(id) {
        const item = await acervoRepository.findById(idInteiro(id));
        if (!item) throw erroHttp(404, 'Item do acervo não encontrado');
        return item;
    },

    async criar(dados, arquivo, usuarioId) {
        let campos;
        try {
            campos = normalizar(dados);
        } catch (err) {
            // O multer já gravou o arquivo antes da validação: não deixar órfão no disco
            if (arquivo) removerArquivoFisico(arquivo.filename);
            throw err;
        }

        const id = await acervoRepository.create({
            ...campos,
            tipo: TIPOS_VALIDOS.includes(dados.tipo) ? dados.tipo : inferirTipoPorMime(arquivo?.mimetype),
            arquivo: arquivo ? `/uploads/${arquivo.filename}` : null,
            tamanho: arquivo ? arquivo.size : null,
            usuario_id: usuarioId || null,
        });
        return acervoService.buscarPorId(id);
    },

    async atualizar(id, dados, arquivo) {
        let existente;
        let campos;
        try {
            existente = await acervoService.buscarPorId(id);
            campos = normalizar(dados);
        } catch (err) {
            if (arquivo) removerArquivoFisico(arquivo.filename);
            throw err;
        }

        await acervoRepository.update(existente.id, {
            ...campos,
            tipo: TIPOS_VALIDOS.includes(dados.tipo) ? dados.tipo : existente.tipo,
            arquivo: arquivo ? `/uploads/${arquivo.filename}` : null,
            tamanho: arquivo ? arquivo.size : null,
        });

        // Só remove o arquivo antigo DEPOIS que o banco já aponta para o novo
        if (arquivo) removerArquivoFisico(existente.arquivo);
        return acervoService.buscarPorId(existente.id);
    },

    async excluir(id) {
        const existente = await acervoService.buscarPorId(id);
        await acervoRepository.remove(existente.id);
        removerArquivoFisico(existente.arquivo);
    },
};

module.exports = acervoService;
