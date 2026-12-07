# Deploy do Yarã 1.3

## Projetos

- Front-end Vite: diretório `yara-web`, build `npm run build`, saída `dist`.
- API Express: diretório `yara-api`, entrada `index.js`, Node.js compatível com as dependências.
- O front-end usa localhost apenas no desenvolvimento local. Em produção, o endereço de referência atual é `https://yar-1-3-e473.vercel.app`. Pode ser substituído pela variável pública de build `VITE_YARA_API_URL` (HTTPS), seguida de novo deploy.
- Configure no projeto da API, via painel de variáveis de ambiente: `JWT_SECRET` (aleatório e forte), `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME` e `ALLOWED_ORIGINS` (origens HTTPS exatas do front-end, separadas por vírgula). Nunca inclua segredos no GitHub ou em variáveis do front-end.

## Banco e arquivos

Use um servidor MySQL acessível pela API, com usuário de privilégio mínimo e conexão segura conforme o provedor. Para um banco novo, revise e aplique `yara-api/yara_db.sql`. Para um banco existente, faça backup e revise as migrações antes de aplicá-las. Não substitua a base por dados fictícios ou JSON legado. Os dados precisam ser autorizados para publicação.

A Vercel não fornece disco persistente para os uploads atuais. Quando `VERCEL=1`, as escritas do acervo (POST, PUT e DELETE) retornam 503 mesmo para admins. Não é usada a pasta temporária para armazenar documentos permanentes. A leitura continua disponível, mas os arquivos físicos devem ser migrados a um armazenamento persistente autorizado. Uma alternativa é executar a API em um servidor Node com volume persistente.

## Validação antes de publicar

1. `cd yara-api && npm ci && npm test` (ou `npm install` se não houver lockfile).
2. `cd yara-web && npm ci && npm run build` (ou `npm install` se não houver lockfile).
3. Configure as variáveis no ambiente de preview e faça deploy da API.
4. GET /health deve retornar 200, indicando que a aplicação inicializou.
5. GET /ready deve retornar 200 somente com o MySQL acessível; falha retorna 503. Isso não verifica a presença ou a completude de todas as tabelas.
6. GET /etnia, POST /traduzir, POST /agente e autenticação: valide contra um banco de testes autorizado e o domínio real do front-end. Não confunda build READY com API funcional.
7. Não promova para produção antes da revisão do acesso público, dados e armazenamento.

Nenhum segredo, migração automática ou alteração destrutiva é incluído nesta correção.
