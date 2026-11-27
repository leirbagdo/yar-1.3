/**
 * vite.config.js
 *
 * Problema que isto resolve: o site é MULTI-PÁGINA (index + pages/*.html) e usa
 * <script> clássicos (sem type="module"). Sem configuração, `vite build`
 * empacotava só o index.html e deixava os scripts de fora (site quebrado).
 *
 *  - rollupOptions.input lista todas as páginas HTML.
 *  - O plugin copia assets/js (scripts clássicos, que o Vite não processa) para dist.
 */
import { defineConfig } from 'vite';
import { resolve, join } from 'node:path';
import { readdirSync, cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('.', import.meta.url));

function htmlsEm(pasta) {
    return readdirSync(join(raiz, pasta))
        .filter((f) => f.endsWith('.html'))
        .map((f) => resolve(raiz, pasta, f));
}

const copiarScriptsClassicos = {
    name: 'yara-copiar-scripts-classicos',
    apply: 'build',
    closeBundle() {
        cpSync(join(raiz, 'assets/js'), join(raiz, 'dist/assets/js'), { recursive: true });
    },
};

export default defineConfig({
    base: './',
    build: {
        rollupOptions: {
            input: [resolve(raiz, 'index.html'), ...htmlsEm('pages'), ...htmlsEm('pages/etnias')],
        },
    },
    plugins: [copiarScriptsClassicos],
});
