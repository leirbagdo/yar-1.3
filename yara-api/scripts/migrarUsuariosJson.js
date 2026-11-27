/**
 * scripts/migrarUsuariosJson.js
 * Copia os usuários de legado/users.json (antigo fallback) para o MySQL.
 * Idempotente: e-mail já existente é ignorado. Mantém hash e papel.
 * Uso: node scripts/migrarUsuariosJson.js
 */
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

(async () => {
    const usuarios = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'legado', 'users.json'), 'utf8'));
    let novos = 0;
    for (const u of usuarios) {
        const role = u.role === 'admin' ? 'admin' : 'user';
        const [r] = await pool.execute(
            'INSERT IGNORE INTO usuarios (nome, email, senha_hash, role) VALUES (?, ?, ?, ?)',
            [String(u.nome).trim(), String(u.email).toLowerCase().trim(), u.senha, role]
        );
        novos += r.affectedRows;
    }
    console.log(`✅ ${novos} usuário(s) migrado(s) de ${usuarios.length}.`);
    await pool.end();
})().catch((e) => { console.error('Falha:', e.message); process.exit(1); });
