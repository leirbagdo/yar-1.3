/**
 * assets/js/nossa-voz.js — depoimentos via API (substitui publicarRelato.js,
 * que guardava tudo no localStorage do navegador: ninguém mais via os relatos
 * e não havia moderação).
 * Depende de config.js, utils.js e auth.js.
 */

function iniciais(nome) {
    return String(nome || '?').trim().substring(0, 2).toUpperCase();
}

function formatarData(iso) {
    return iso ? new Date(iso).toLocaleDateString('pt-BR') : '';
}

function cartaoDepoimento(d, acoesHtml = '') {
    const subtitulo = [d.etnia, formatarData(d.created_at)].filter(Boolean).map(escapeHtml).join(' · ');
    return `
    <div class="quote-card glass card-hover-effect" data-id="${Number(d.id)}">
        <i class="fas fa-quote-left"></i>
        <p class="quote-text">"${escapeHtml(d.texto)}"</p>
        <div class="quote-author">
            <div class="author-img">${escapeHtml(iniciais(d.autor))}</div>
            <div class="author-info"><h4>${escapeHtml(d.autor)}</h4><p>${subtitulo}</p></div>
        </div>
        ${acoesHtml}
    </div>`;
}

async function carregarAprovados() {
    const feed = document.getElementById('feedRelatos');
    try {
        const { ok, data } = await apiFetch('/depoimentos');
        if (!ok) throw new Error(data?.message || 'Falha ao carregar');
        feed.innerHTML = data.data.length
            ? data.data.map((d) => cartaoDepoimento(d)).join('')
            : '<p class="u-text-muted">Ainda não há relatos publicados. Seja a primeira voz.</p>';
    } catch (err) {
        feed.innerHTML = `<p class="u-text-muted">${escapeHtml(err.message)}</p>`;
    }
}

async function carregarPendentes() {
    const lista = document.getElementById('listaPendentes');
    try {
        const { ok, data } = await apiFetch('/depoimentos/pendentes', { auth: true });
        if (!ok) throw new Error(data?.message || 'Falha ao carregar');
        const acoes = `
            <div class="mod-actions">
                <button type="button" class="btn-modern btn-primary" data-acao="aprovado">Aprovar</button>
                <button type="button" class="btn-modern btn-ghost" data-acao="rejeitado">Rejeitar</button>
            </div>`;
        lista.innerHTML = data.data.length
            ? data.data.map((d) => cartaoDepoimento(d, acoes)).join('')
            : '<p class="u-text-muted">Nenhum relato aguardando moderação.</p>';
    } catch (err) {
        lista.innerHTML = `<p class="u-text-muted">${escapeHtml(err.message)}</p>`;
    }
}

async function moderar(id, status) {
    try {
        const { ok, data } = await apiFetch(`/depoimentos/${id}/status`, { method: 'PATCH', auth: true, body: { status } });
        if (!ok) throw new Error(data?.message || 'Falha ao moderar');
        await Promise.all([carregarPendentes(), carregarAprovados()]);
    } catch (err) {
        alert(err.message);
    }
}

async function enviarDepoimento(e) {
    e.preventDefault();
    const status = document.getElementById('statusDep');
    const botao = document.getElementById('btnEnviarDep');
    const autor = document.getElementById('depAutor').value.trim();
    const texto = document.getElementById('depTexto').value.trim();
    const etnia = document.getElementById('depEtnia').value.trim();

    if (!autor || !texto) {
        mostrarStatus(status, 'Informe seu nome e escreva o relato.', 'erro');
        return;
    }

    botao.disabled = true;
    try {
        const { ok, data } = await apiFetch('/depoimentos', { method: 'POST', body: { autor, texto, etnia } });
        if (!ok) throw new Error(data?.message || 'Não foi possível enviar.');
        mostrarStatus(status, data.message || 'Relato enviado para moderação. Obrigado!', 'ok');
        e.target.reset();
    } catch (err) {
        mostrarStatus(status, err.message, 'erro');
    } finally {
        botao.disabled = false;
    }
}

function initNossaVoz() {
    checkUser();
    carregarAprovados();
    document.getElementById('formDepoimento').addEventListener('submit', enviarDepoimento);

    if (ehAdmin()) {
        document.getElementById('painelModeracao').classList.remove('u-hidden');
        carregarPendentes();
        // Delegação de eventos: um único listener para todos os botões, mesmo os criados depois
        document.getElementById('listaPendentes').addEventListener('click', (e) => {
            const botao = e.target.closest('[data-acao]');
            if (!botao) return;
            moderar(botao.closest('[data-id]').dataset.id, botao.dataset.acao);
        });
    }
}

document.addEventListener('DOMContentLoaded', initNossaVoz);
