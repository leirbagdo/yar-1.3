/**
 * utils/validacao.js
 * Validação de entrada reutilizável. Regra: o controller nunca valida;
 * o service chama estas funções e lança erro 400 se algo estiver errado.
 */
const { erroHttp } = require('./erros');

/** Texto aparado, com tamanho máximo. Retorna null se vazio e opcional. */
function texto(valor, campo, { max, obrigatorio = false } = {}) {
    if (valor != null && typeof valor !== 'string') throw erroHttp(400, `${campo} inválido`);
    const v = (valor || '').trim();
    if (!v) {
        // Sem artigo ("Campo obrigatório: nome") para a frase concordar com qualquer gênero
        if (obrigatorio) throw erroHttp(400, `Campo obrigatório: ${campo.replace(/^[OA] /, '')}`);
        return null;
    }
    if (max && v.length > max) throw erroHttp(400, `${campo} deve ter no máximo ${max} caracteres`);
    return v;
}

function idInteiro(valor) {
    const n = Number(valor);
    if (!Number.isInteger(n) || n <= 0) throw erroHttp(400, 'Identificador inválido');
    return n;
}

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

module.exports = { texto, idInteiro, REGEX_EMAIL };
