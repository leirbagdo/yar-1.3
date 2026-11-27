/**
 * assets/js/etnia.js — comportamento comum às 11 páginas de etnia.
 *  1. Mapa em miniatura (região vem de data-region).
 *  2. População: vem da API e SÓ é mostrada se tiver fonte registrada.
 *     Antes cada HTML trazia um número fixo, sem fonte e inconsistente
 *     com o banco (ex.: Guajajara 27.000+ na página x 20.000 no SQL).
 *
 * Depende de map_generator.js, config.js e utils.js.
 */
async function preencherPopulacao(slug) {
    const el = document.getElementById('info-populacao');
    if (!el || !slug) return;
    try {
        const { ok, data } = await apiFetch(`/etnia/${encodeURIComponent(slug)}`);
        const pop = ok ? data.data.populacao : null;
        el.textContent = pop
            ? `${pop.valor.toLocaleString('pt-BR')} (${pop.ano ? pop.ano + ', ' : ''}fonte: ${pop.fonte})`
            : 'Não documentado';
    } catch {
        el.textContent = 'Não documentado';
    }
}

function initEtniaPage() {
    const miniMap = document.getElementById('miniMap');
    if (!miniMap) return;

    injectMap('miniMap');
    const regiao = miniMap.getAttribute('data-region');
    if (regiao) highlightRegion(regiao);

    preencherPopulacao(miniMap.getAttribute('data-slug'));
}

document.addEventListener('DOMContentLoaded', initEtniaPage);
