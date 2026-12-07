/**
 * config/env.js
 * Ponto único de leitura das variáveis de ambiente.
 * Em produção o JWT_SECRET é OBRIGATÓRIO: um segredo padrão público
 * permitiria a qualquer pessoa forjar um token de administrador.
 */
require('dotenv').config();

const NODE_ENV = process.env.NODE_ENV || 'development';

if ((NODE_ENV === 'production' || process.env.VERCEL === '1') && (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32)) {
    throw new Error('JWT_SECRET forte (mínimo 32 bytes) é obrigatório no ambiente hospedado.');
}
if (NODE_ENV !== 'production' && !process.env.JWT_SECRET) {
    console.warn('⚠️  JWT_SECRET não definido — usando segredo de DESENVOLVIMENTO. Defina no .env.');
}

module.exports = {
    NODE_ENV,
    PORT: Number(process.env.PORT) || 8080,

    JWT_SECRET: process.env.JWT_SECRET || 'yara_secret_dev_apenas_local',
    JWT_EXPIRES_IN: '8h',

    ALLOWED_ORIGINS: (process.env.ALLOWED_ORIGINS || 'http://localhost:5173,http://localhost:3000')
        .split(',').map((o) => o.trim()).filter(Boolean),

    DB_HOST: process.env.DB_HOST || 'localhost',
    DB_USER: process.env.DB_USER || 'root',
    DB_PASS: process.env.DB_PASS || '',
    DB_NAME: process.env.DB_NAME || 'yara_db',
    DB_PORT: Number(process.env.DB_PORT) || 3307,

    SALT_ROUNDS: 10,

    UPLOAD_DIR: process.env.UPLOAD_DIR || 'uploads',
    MAX_UPLOAD_SIZE_MB: Number(process.env.MAX_UPLOAD_SIZE_MB) || 25,
};
