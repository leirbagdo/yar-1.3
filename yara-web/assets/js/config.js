/**
 * assets/js/config.js
 * URL da API em um único lugar. Para apontar para outro ambiente sem editar
 * este arquivo, defina antes dele:  <script>window.YARA_API_URL = 'https://...'</script>
 */
const YARA_LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
if (!YARA_LOCAL && !window.YARA_API_URL) throw new Error('Configure VITE_YARA_API_URL antes de publicar o front-end.');
const API_URL = (window.YARA_API_URL || 'http://localhost:8080').replace(/\/+$/, '');
