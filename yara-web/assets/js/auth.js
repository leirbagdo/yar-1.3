/**
 * assets/js/auth.js — sessão no navegador.
 * Depende de config.js e utils.js.
 *
 * IMPORTANTE (conceito): esconder um botão para quem não é admin é só
 * conveniência de interface. A proteção REAL está na API (middleware
 * `apenasAdmin`), porque qualquer pessoa pode editar o localStorage.
 */

function getUsuarioLogado() {
    try {
        return JSON.parse(localStorage.getItem('yara_user'));
    } catch {
        return null;
    }
}

function getToken() {
    return localStorage.getItem('yara_token');
}

function ehAdmin() {
    return getUsuarioLogado()?.role === 'admin' && !!getToken();
}

function encerrarSessao() {
    localStorage.removeItem('yara_user');
    localStorage.removeItem('yara_token');
}

function logout() {
    encerrarSessao();
    window.location.reload();
}

/**
 * Atualiza o cabeçalho (#authContainer) conforme o estado de login.
 * @param {(usuario: object) => void} [aoLogar] executado quando há usuário logado
 */
function checkUser(aoLogar) {
    const usuario = getUsuarioLogado();
    const authContainer = document.getElementById('authContainer');
    if (!usuario || !authContainer) return;

    const primeiroNome = String(usuario.nome || '').split(' ')[0];
    authContainer.innerHTML = `
        <span class="user-greeting">Olá, ${escapeHtml(primeiroNome)}!${usuario.role === 'admin' ? ' <small>(admin)</small>' : ''}</span>
        <button type="button" onclick="logout()" class="btn-modern btn-ghost u-p-btn">Sair</button>
    `;

    if (typeof aoLogar === 'function') aoLogar(usuario);
}
