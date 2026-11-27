/**
 * utils/erros.js
 * Fábrica única de erros HTTP. Substitui as várias cópias de
 * `erroValidacao()` que existiam nos services. O errorHandler lê
 * `err.status` para montar a resposta.
 */
function erroHttp(status, mensagem) {
    const erro = new Error(mensagem);
    erro.status = status;
    return erro;
}

module.exports = { erroHttp };
