/**
 * assets/js/timeline.js — linha do tempo vinda da API (tabela eventos_timeline).
 * Cada evento mostra seu nível de validação e fonte; sem fonte, isso é dito.
 */
const ROTULO_VALIDACAO = {
    validado: 'Validado',
    hipotese: 'Hipótese',
    pendente: 'Pendente de confirmação',
    nao_documentado: 'Não documentado',
};

function itemTimeline(ev, indice) {
    const lado = indice % 2 === 0 ? 'left' : 'right';
    const fonte = ev.fonte ? `Fonte: ${escapeHtml(ev.fonte)}` : 'Sem fonte registrada';
    return `
    <div class="timeline-item ${lado} visible">
        <div class="timeline-content glass card-hover-effect">
            <span class="timeline-date">${Number(ev.ano)}</span>
            <h3>${escapeHtml(ev.titulo)}</h3>
            <p>${escapeHtml(ev.descricao || '')}</p>
            <p class="timeline-meta">
                <span class="badge-validacao" data-nivel="${escapeHtml(ev.nivel_validacao)}">${escapeHtml(ROTULO_VALIDACAO[ev.nivel_validacao] || ev.nivel_validacao)}</span>
                <span>${fonte}</span>
            </p>
        </div>
    </div>`;
}

async function initTimeline() {
    const container = document.getElementById('timeline');
    try {
        const { ok, data } = await apiFetch('/timeline');
        if (!ok) throw new Error(data?.message || 'Falha ao carregar a linha do tempo.');
        container.innerHTML = data.data.length
            ? data.data.map(itemTimeline).join('')
            : '<p class="u-text-muted u-text-center">Nenhum evento cadastrado ainda.</p>';
    } catch (err) {
        container.innerHTML = `<p class="u-text-muted u-text-center">${escapeHtml(err.message)}</p>`;
    }
}

document.addEventListener('DOMContentLoaded', initTimeline);
