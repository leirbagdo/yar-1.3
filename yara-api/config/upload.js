/**
 * config/upload.js
 * Multer + validação de CONTEÚDO. O `mimetype` enviado pelo navegador é
 * escolhido pelo cliente, logo não prova nada: um .html pode vir rotulado
 * como "image/png". Por isso, depois do multer salvar o arquivo, o
 * middleware `validarAssinatura` confere os primeiros bytes (magic bytes)
 * e apaga o arquivo se não corresponderem ao tipo declarado.
 */
const multer = require('multer');
const env = require('./env');
const { erroHttp } = require('../utils/erros');

// mimetype aceito -> função que confere os bytes iniciais do arquivo
const ascii = (buf, ini, txt) => buf.subarray(ini, ini + txt.length).toString('latin1') === txt;
const ASSINATURAS = {
    'application/pdf': (b) => ascii(b, 0, '%PDF'),
    'application/msword': (b) => b.subarray(0, 4).equals(Buffer.from([0xD0, 0xCF, 0x11, 0xE0])),
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document': (b) => ascii(b, 0, 'PK\x03\x04'),
    'image/jpeg': (b) => b.subarray(0, 3).equals(Buffer.from([0xFF, 0xD8, 0xFF])),
    'image/png': (b) => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4E, 0x47])),
    'image/gif': (b) => ascii(b, 0, 'GIF8'),
    'image/webp': (b) => ascii(b, 0, 'RIFF') && ascii(b, 8, 'WEBP'),
    'audio/mpeg': (b) => ascii(b, 0, 'ID3') || (b[0] === 0xFF && (b[1] & 0xE0) === 0xE0),
    'audio/wav': (b) => ascii(b, 0, 'RIFF') && ascii(b, 8, 'WAVE'),
    'audio/ogg': (b) => ascii(b, 0, 'OggS'),
    'video/ogg': (b) => ascii(b, 0, 'OggS'),
    'video/mp4': (b) => ascii(b, 4, 'ftyp'),
    'video/webm': (b) => b.subarray(0, 4).equals(Buffer.from([0x1A, 0x45, 0xDF, 0xA3])),
};

const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
    if (ASSINATURAS[file.mimetype]) return cb(null, true);
    return cb(erroHttp(400, 'Tipo de arquivo não suportado. Envie PDF, DOCX, imagem, áudio ou vídeo.'));
}

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: Math.min(4, env.MAX_UPLOAD_SIZE_MB) * 1024 * 1024, files: 1, fields: 16, fieldSize: 16000 },
});

function validarAssinatura(req, res, next) {
    if (!req.file) return next();
    const validate = ASSINATURAS[req.file.mimetype];
    if (!validate || !validate(req.file.buffer.subarray(0, 16))) {
        return next(erroHttp(400, 'O conteúdo do arquivo não corresponde ao tipo informado.'));
    }
    return next();
}

module.exports = { upload, validarAssinatura };
