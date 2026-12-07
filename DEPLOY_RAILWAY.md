# Preview integrado no Railway

O serviço existente usa o Dockerfile da raiz para construir a API e a interface Vite. O frontend é servido exclusivamente de yara-web/dist, com URL HTTPS da API Railway. A Vercel continua com a configuração de build independente; este preview não substitui a produção.

O volume montado /data e o prefixo yara/preview-v1 continuam os mesmos. YARA_INIT_NEW_VOLUME=0 impede uma nova inicialização caso os dados estejam ausentes. O segredo JWT permanece no volume. A lista CORS deve incluir apenas as origens autorizadas.

Após build, valide /ready, /health, /, /assets/js/config.js e páginas internas. Faça testes com registros de teste; não trate este preview como produção antes de auditar dependências, validar conteúdo e revisar consentimentos. O build não altera o volume. Não exponha a pasta privada. Em caso de falha, reverta para o commit 8030dd8749345876b2be1fd86e023157eda84075 e restaure rootDirectory=/yara-api, startCommand=node scripts/startRailway.js, buildCommand=npm install --include=dev && npm run test:store && npm test.
