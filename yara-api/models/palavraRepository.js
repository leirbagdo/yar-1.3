/**
 * models/palavraRepository.js — dicionário documentado (tabela `palavras`).
 */
const pool = require('../config/db');

const palavraRepository = {
    async buscarTraducoes(termo, de, para) {
        const [rows] = await pool.execute(
            `SELECT termo, traducao, povo, variante, fonte, contexto, observacoes, validacao
               FROM palavras
              WHERE termo = ? AND lingua_origem = ? AND lingua_destino = ?
              ORDER BY FIELD(validacao, 'validado', 'hipotese', 'pendente', 'nao_documentado'), variante`,
            [termo, de, para]
        );
        return rows;
    },

    /** Busca exata (termo ou tradução) usada pelo Agente — sem LIKE para não gerar falsos positivos. */
    async buscarExata(tokens) {
        const cond = tokens.map(() => '(termo = ? OR traducao = ?)').join(' OR ');
        const params = tokens.flatMap((t) => [t, t]);
        const [rows] = await pool.execute(
            `SELECT termo, traducao, lingua_origem, lingua_destino, povo, variante, fonte, validacao
               FROM palavras WHERE ${cond} LIMIT 8`,
            params
        );
        return rows;
    },
};

module.exports = palavraRepository;
