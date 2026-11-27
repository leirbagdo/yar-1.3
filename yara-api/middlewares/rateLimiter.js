/**
 * middlewares/rateLimiter.js
 * authLimiter: login/cadastro (brute force).
 * escritaLimiter: rotas públicas que gravam no banco (spam).
 */
const rateLimit = require('express-rate-limit');

const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 20,
    message: { success: false, message: 'Muitas tentativas. Tente novamente em 15 minutos.' },
    standardHeaders: true,
    legacyHeaders: false,
});

const escritaLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    message: { success: false, message: 'Muitos envios em pouco tempo. Tente novamente em alguns minutos.' },
    standardHeaders: true,
    legacyHeaders: false,
});

module.exports = { authLimiter, escritaLimiter };
