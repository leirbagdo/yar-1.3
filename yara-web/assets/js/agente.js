/**
 * assets/js/agente.js — Agente Yarã.
 * Antes: devolvia sempre a mesma frase fixa, com "informações" que ninguém
 * verificou. Agora consulta POST /agente, que só devolve registros existentes
 * no banco (com nível de validação e fonte) ou diz que não há informação.
 */
function initAgentePage() {
    const chat = document.getElementById('chatContainer');
    const entrada = document.getElementById('userInput');
    const botao = document.getElementById('sendBtn');

    function mensagem(html, tipo) {
        const div = document.createElement('div');
        div.className = `msg msg-${tipo}`;
        div.innerHTML = html; // só recebe HTML já escapado por escapeHtml()
        chat.appendChild(div);
        chat.scrollTop = chat.scrollHeight;
        return div;
    }

    function renderReferencias(refs) {
        return `<ul class="ref-lista">${refs.map((r) => `
            <li>
                <strong>${escapeHtml(r.titulo)}</strong>
                <span class="ref-tipo">${escapeHtml(r.tipo)}</span><br>
                ${escapeHtml(r.detalhe)}
                ${r.validacao ? `<br><small>Validação: ${escapeHtml(r.validacao)}</small>` : ''}
                ${r.tipo !== 'acervo' ? `<br><small>${r.fonte ? `Fonte: ${escapeHtml(r.fonte)}` : 'Sem fonte registrada'}</small>` : ''}
            </li>`).join('')}</ul>`;
    }

    async function enviar() {
        const pergunta = entrada.value.trim();
        if (!pergunta) return;

        mensagem(escapeHtml(pergunta), 'user');
        entrada.value = '';
        botao.disabled = true;
        const espera = mensagem('Consultando os registros...', 'bot');

        try {
            const { ok, data } = await apiFetch('/agente', { method: 'POST', body: { pergunta } });
            if (!ok) throw new Error(data?.message || 'Não foi possível consultar o agente.');
            espera.innerHTML = escapeHtml(data.resposta) + (data.referencias.length ? renderReferencias(data.referencias) : '');
        } catch (err) {
            espera.textContent = err.message;
        } finally {
            botao.disabled = false;
            chat.scrollTop = chat.scrollHeight;
        }
    }

    botao.addEventListener('click', enviar);
    entrada.addEventListener('keydown', (e) => { if (e.key === 'Enter') enviar(); });
}

document.addEventListener('DOMContentLoaded', initAgentePage);
