/**
 * config/db.js
 * Pool de conexões MySQL. O MySQL é a ÚNICA fonte da verdade: não há mais
 * fallback em arquivos JSON (que gerava IDs conflitantes e dados que nunca
 * sincronizavam). Se o banco cair, a API responde 503.
 */
const mysql = require('mysql2/promise');
const env = require('./env');

const pool = mysql.createPool({
    host: env.DB_HOST,
    user: env.DB_USER,
    password: env.DB_PASS,
    database: env.DB_NAME,
    port: env.DB_PORT,
    charset: 'utf8mb4',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
});

if (env.NODE_ENV !== 'test') {
    pool.getConnection()
        .then((conn) => { console.log('✅ MySQL conectado —', env.DB_NAME); conn.release(); })
        .catch((err) => console.error('❌ MySQL indisponível:', err.message));
}

module.exports = pool;
