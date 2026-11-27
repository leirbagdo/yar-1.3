/**
 * assets/js/contribuir.js — estatísticas reais + formulário de contribuição.
 * Antes: o formulário apontava para /api/sugestoes (rota inexistente) e o script
 * para um caminho que não existia; os números da tela eram fixos.
 */
async function carregarEstatisticas() {
    try {
        const { ok, data } = await apiFetch('/estatisticas');
        if (!ok) return;
        document.querySelectorAll('[data-stat]').forEach((el) => {
            const v = data.data[el.dataset.stat];
            if (v != null) el.textContent = Number(v).toLocaleString('pt-BR');
        });
    } catch { /* mantém "—" quando a API está fora do ar */ }
}

function alternarCamposTraducao() {
    const ehTraducao = document.getElementById('cTipo').value === 'traducao';
    document.getElementById('camposTraducao').classList.toggle('u-hidden', !ehTraducao);
    document.getElementById('rotuloDescricao').textContent = ehTraducao
        ? 'Observações (variante, contexto de uso, fonte)'
        : 'Descrição';
}

/** Validação no cliente = só conforto do usuário; a API valida de novo (nunca confie só no front). */
function validarContribuicao(d) {
    if (!d.nome) return 'Informe seu nome.';
    if (d.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) return 'E-mail inválido.';
    if (d.tipo === 'traducao') {
        if (!d.etnia) return 'Informe sua etnia ou comunidade.';
        if (!d.palavra_portugues) return 'Informe a palavra em português.';
        if (!d.traducao_sugerida) return 'Informe a tradução sugerida.';
    } else if (!d.descricao) {
        return 'Escreva uma descrição.';
    }
    return null;
}

async function enviarContribuicao(e) {
    e.preventDefault();
    const status = document.getElementById('statusContrib');
    const botao = document.getElementById('btnContribuir');
    const valor = (id) => document.getElementById(id).value.trim();

    const dados = {
        tipo: valor('cTipo'),
        nome: valor('cNome'),
        email: valor('cEmail'),
        descricao: valor('cDescricao'),
    };
    if (dados.tipo === 'traducao') {
        Object.assign(dados, { etnia: valor('cEtnia'), palavra_portugues: valor('cPalavra'), traducao_sugerida: valor('cTraducao') });
    }

    const erro = validarContribuicao(dados);
    if (erro) { mostrarStatus(status, erro, 'erro'); return; }

    botao.disabled = true;
    try {
        const { ok, data } = await apiFetch('/contribuicao', { method: 'POST', body: dados });
        if (!ok) throw new Error(data?.message || 'Não foi possível enviar.');
        mostrarStatus(status, data.message || 'Contribuição recebida. Obrigado!', 'ok');
        e.target.reset();
        alternarCamposTraducao();
    } catch (err) {
        mostrarStatus(status, err.message, 'erro');
    } finally {
        botao.disabled = false;
    }
}

function initContribuir() {
    carregarEstatisticas();
    alternarCamposTraducao();
    document.getElementById('cTipo').addEventListener('change', alternarCamposTraducao);
    document.getElementById('formContribuicao').addEventListener('submit', enviarContribuicao);
}

document.addEventListener('DOMContentLoaded', initContribuir);
