/**
 * assets/js/utils.js — utilidades compartilhadas (carregar depois de config.js).
 */

/**
 * Escapa texto antes de colocá-lo em innerHTML.
 * Conceito: XSS. Se um nome como  <img src=x onerror=alert(1)>  fosse inserido
 * como HTML, o navegador executaria o script. Escapando, vira texto inofensivo.
 * (Alternativa mais segura ainda: element.textContent, que nunca interpreta HTML.)
 */
function escapeHtml(valor) {
    const mapa = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return String(valor ?? '').replace(/[&<>"']/g, (c) => mapa[c]);
}

/**
 * Wrapper de fetch para a API Yarã.
 * Retorna { ok, status, data }. Lança Error só quando não há conexão.
 * Se uma rota autenticada devolver 401 (token expirado), encerra a sessão.
 */
async function apiFetch(caminho, { method = 'GET', body, formData, auth = false } = {}) {
    const headers = {};
    if (auth) {
        const token = typeof getToken === 'function' ? getToken() : null;
        if (token) headers.Authorization = `Bearer ${token}`;
    }
    let corpo;
    if (formData) {
        corpo = formData; // o navegador define o Content-Type multipart sozinho
    } else if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
        corpo = JSON.stringify(body);
    }

    let res;
    try {
        res = await fetch(`${API_URL}${caminho}`, { method, headers, body: corpo });
    } catch {
        throw new Error('Não foi possível conectar à API. Verifique se o servidor está rodando.');
    }

    let data = null;
    try { data = await res.json(); } catch { /* resposta sem JSON */ }

    if (auth && res.status === 401 && typeof encerrarSessao === 'function') encerrarSessao();
    return { ok: res.ok && data?.success !== false, status: res.status, data };
}

/** Mostra uma mensagem de status acessível (role=status) em um elemento. */
function mostrarStatus(el, mensagem, tipo = 'info') {
    if (!el) return;
    el.textContent = mensagem;
    el.dataset.tipo = tipo; // estilizado via CSS: [data-tipo="erro"] etc.
}
