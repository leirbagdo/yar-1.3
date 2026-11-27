/**
 * assets/js/tradutor.js — tradução SOMENTE pelo dicionário documentado (API /traduzir).
 * Mostra todas as variantes, a fonte e o nível de validação de cada resultado.
 * Depende de config.js, utils.js e auth.js.
 */
function renderDetalhes(resultados) {
    return resultados.map((r) => `
        <div class="resultado-item glass">
            <strong>${escapeHtml(r.traducao)}</strong>
            <span class="badge-validacao" data-nivel="${escapeHtml(r.validacao)}">${escapeHtml(r.validacao_rotulo)}</span>
            <ul>
                ${r.povo ? `<li>Povo: ${escapeHtml(r.povo)}</li>` : ''}
                ${r.variante ? `<li>Variante: ${escapeHtml(r.variante)}</li>` : ''}
                ${r.contexto ? `<li>Contexto: ${escapeHtml(r.contexto)}</li>` : ''}
                <li>${r.fonte ? `Fonte: ${escapeHtml(r.fonte)}` : 'Sem fonte registrada'}</li>
                ${r.observacoes ? `<li>${escapeHtml(r.observacoes)}</li>` : ''}
            </ul>
        </div>`).join('');
}

async function traduzir() {
    const entrada = document.getElementById('inputText').value.trim();
    const from = document.getElementById('fromLang').value;
    const to = document.getElementById('toLang').value;
    const saida = document.getElementById('outputText');
    const detalhes = document.getElementById('detalhesTraducao');

    detalhes.innerHTML = '';
    if (!entrada) return;
    if (from === to) { saida.value = 'Escolha idiomas diferentes de origem e destino.'; return; }

    saida.value = 'Traduzindo...';
    try {
        const { ok, data } = await apiFetch('/traduzir', { method: 'POST', body: { texto: entrada, from, to } });
        if (!ok) throw new Error(data?.message || 'Não foi possível traduzir.');

        if (data.encontrado) {
            saida.value = data.resultados.map((r) => r.traducao).join(' / ');
            detalhes.innerHTML = renderDetalhes(data.resultados);
        } else {
            saida.value = '';
            detalhes.innerHTML = `<p class="u-text-muted">${escapeHtml(data.mensagem)}</p>`;
        }
    } catch (err) {
        saida.value = '';
        detalhes.innerHTML = `<p class="u-text-muted">${escapeHtml(err.message)}</p>`;
    }
}

function initTradutorPage() {
    checkUser();
    const de = document.getElementById('fromLang');
    const para = document.getElementById('toLang');

    // Mantém origem e destino sempre diferentes ao trocar um deles
    de.addEventListener('change', () => { if (de.value === para.value) para.value = [...para.options].find((o) => o.value !== de.value).value; });
    para.addEventListener('change', () => { if (de.value === para.value) de.value = [...de.options].find((o) => o.value !== para.value).value; });

    document.getElementById('translateBtn').addEventListener('click', traduzir);
    document.getElementById('inputText').addEventListener('keydown', (e) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); traduzir(); }
    });
}

document.addEventListener('DOMContentLoaded', initTradutorPage);
