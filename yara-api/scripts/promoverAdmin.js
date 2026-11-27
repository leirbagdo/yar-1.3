/**
 * scripts/promoverAdmin.js — torna um usuário já cadastrado administrador.
 * Uso: node scripts/promoverAdmin.js email@exemplo.com
 * (O token de login só reflete o novo papel após um novo login.)
 */
const pool = require('../config/db');
const usuarioRepository = require('../models/usuarioRepository');

const email = (process.argv[2] || '').toLowerCase().trim();
if (!email) { console.error('Informe o e-mail: node scripts/promoverAdmin.js email@exemplo.com'); process.exit(1); }

(async () => {
    const ok = await usuarioRepository.definirRole(email, 'admin');
    console.log(ok ? `✅ ${email} agora é administrador.` : `❌ Nenhum usuário com o e-mail ${email}.`);
    await pool.end();
    process.exit(ok ? 0 : 1);
})().catch((e) => { console.error('Falha:', e.message); process.exit(1); });
