/**
 * scripts/importarDicionario.js
 * Importa legado/dicionario.json para a tabela `palavras`.
 * Idempotente (INSERT IGNORE). Tudo entra como validacao='pendente' e
 * sem fonte: o arquivo original não registrava fonte nem validação, e
 * o Yarã não pode afirmar que as formas estão corretas.
 *
 * Uso: node scripts/importarDicionario.js
 */
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

const ARQUIVO = path.join(__dirname, '..', 'legado', 'dicionario.json');
const POVO_POR_LINGUA = { guajajara: 'Guajajara' };

(async () => {
    const dic = JSON.parse(fs.readFileSync(ARQUIVO, 'utf8'));
    let novos = 0;
    for (const [par, tabela] of Object.entries(dic)) {
        const [de, para] = par.split('-');
        const povo = POVO_POR_LINGUA[de] || POVO_POR_LINGUA[para] || null;
        for (const [termo, traducao] of Object.entries(tabela)) {
            const [r] = await pool.execute(
                `INSERT IGNORE INTO palavras (termo, lingua_origem, lingua_destino, traducao, povo, validacao, observacoes)
                 VALUES (?, ?, ?, ?, ?, 'pendente', ?)`,
                [termo.toLowerCase().trim(), de, para, traducao, povo,
                    'Importado de dicionario.json (legado) sem fonte registrada. Aguardando validação.']
            );
            novos += r.affectedRows;
        }
    }
    console.log(`✅ ${novos} entrada(s) importada(s) como "pendente".`);
    await pool.end();
})().catch((e) => { console.error('Falha:', e.message); process.exit(1); });
