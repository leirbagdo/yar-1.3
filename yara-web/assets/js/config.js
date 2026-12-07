/**
 * assets/js/config.js
 * URL da API em um único lugar. Para apontar para outro ambiente sem editar
 * este arquivo, defina antes dele:  <script>window.YARA_API_URL = 'https://...'</script>
 */
const YARA_LOCAL = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
const API_URL = (window.YARA_API_URL || (YARA_LOCAL ? 'http://localhost:8080' : 'https://yar-1-3-e473.vercel.app')).replace(/\/+$/, '');
