/**
 * models/estatisticasRepository.js — contagens REAIS (substituem os números fixos
 * "15k+ palavras" e "450 colaboradores" que estavam escritos no HTML).
 */
const pool = require('../config/db');

const estatisticasRepository = {
    async contar() {
        const [[r]] = await pool.execute(
            `SELECT
               (SELECT COUNT(*) FROM etnias)                                   AS etnias,
               (SELECT COUNT(*) FROM palavras)                                 AS palavras,
               (SELECT COUNT(*) FROM palavras WHERE validacao = 'validado')    AS palavras_validadas,
               (SELECT COUNT(*) FROM acervo)                                   AS acervo,
               (SELECT COUNT(*) FROM depoimentos WHERE status = 'aprovado')    AS depoimentos`
        );
        return r;
    },
};

module.exports = estatisticasRepository;
