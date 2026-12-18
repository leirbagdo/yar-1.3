'use strict';
// Permite digitar expressões registradas com ou sem pontuação terminal.
// Não remove acentos, não decompõe palavras e não aproxima significados.
function normalizarFrase(value) {
    return String(value ?? '').normalize('NFC').toLowerCase()
        .replace(/[’‘]/gu, "'").replace(/\s+/gu, ' ').trim()
        .replace(/[?!.,…]+$/u, '').trim();
}
module.exports = { normalizarFrase };
