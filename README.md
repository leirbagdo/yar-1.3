# Yarã — implantação híbrida (Alwaysdata + Vercel)

Projeto acadêmico: documentação de línguas e culturas indígenas do Maranhão. Esta branch mantém a API Express, os oito repositórios JSON e o front-end Vite. Não usa MySQL ou Blob em execução. A branch feature/json-persistence preserva a alternativa Blob.

## Hospedagem da API

No painel Alwaysdata, habilite o acesso SSH e crie um site do tipo Node.js. Use uma conta gratuita elegível para finalidade não comercial. Node.js 22 ou 24, conforme versões disponíveis na conta. A aplicação usa o IP (ou HOST) e a porta PORT fornecidos pelo provedor.

Via SSH na própria conta:

```sh
umask 077
git clone --branch feature/alwaysdata-json https://github.com/leirbagdo/yar-1.3.git ~/yara
mkdir -p ~/yara-private
chmod 700 ~/yara-private
cd ~/yara/yara-api
npm install
npm test
npm run test:store
```

Configure as variáveis em yara-api/.env, com permissão 600, ou no painel de ambiente. Não use senhas reais no GitHub. Gere o JWT_SECRET localmente com node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))" e mantenha-o privado.

- NODE_ENV=production
- YARA_DATA_DIR: caminho absoluto de ~/yara-private, fora do checkout e de qualquer raiz pública.
- YARA_JSON_PREFIX=yara/prod-v1 (prefixo exclusivo por ambiente)
- JWT_SECRET: segredo aleatório gerado na própria conta.
- ALLOWED_ORIGINS: URL HTTPS exata do front-end Vercel, sem barra final.
- MAX_UPLOAD_SIZE_MB=4

Use o comando de site Node.js: node index.js; diretório de trabalho: ~/yara/yara-api (use o caminho absoluto se exigido). IP e PORT são fornecidos pelo painel. Não defina uma porta fixa na configuração de produção.

Antes de abrir ao público, revise os seeds e a autorização dos dados. Inicialize apenas um prefixo novo e autorizado com npm run init:json -- --confirm-new-prefix. Não substitua dados existentes. Os dados legados sem fonte são pendentes; nenhum usuário real é importado automaticamente. Para uma base existente, migre explicitamente os snapshots e arquivos autorizados, preservando IDs e fazendo backup. Se houver falha de inicialização parcial, inspecione os arquivos antes de continuar; não apague coleções.

## Front-end Vercel

Reutilize o projeto yar-1-3-9w8v, raiz yara-web, framework Vite, build npm run build, saída dist. Configure VITE_YARA_API_URL com a URL HTTPS real da Alwaysdata (sem credenciais). Faça preview da branch e valide CORS antes de integrar à main.

## Segurança e operação

Arquivos privados com modo 0600 e diretórios criados com 0700; mantenha a raiz privada com 0700. Não exponha a pasta por Express static, FTP público ou outro site. As gravações usam lock por arquivo, verificação de hash, fsync e rename atômico no mesmo diretório. Todos os escritores devem usar o adaptador. Não há transação entre coleções. Locks sobrevivem a falhas abruptas; com o serviço parado e sem outros escritores, inspecione o snapshot e remova apenas locks comprovadamente órfãos. Não utilize armazenamento em disco em funções Vercel.

O acervo exige confirmação de autorização por administrador. A exclusão é lógica. Arquivos são entregues pela API somente para registros ativos autorizados; limite inicial de 4 MiB. Os metadados usam o campo histórico blob_path para evitar migração de formato, mas referenciam caminhos locais. A autorização declarada não substitui consentimento real. O rate limiting é por processo. O backup JSON não copia documentos; para recuperação completa, pare as escritas e copie todo o diretório privado para um destino seguro, preserve permissões e nextId, valide a restauração em ambiente separado. Nunca publique dados pessoais no GitHub.

## Verificação

GET /health deve retornar 200. GET /ready verifica as nove coleções. Teste cadastro, login, etnias, traduções, agente, contribuições, depoimentos, moderação e acervo. Valide gravações concorrentes e persistência após reiniciar a API. Não publique sem testes integrados, auditoria de dependências e revisão dos dados. O lockfile deve ser atualizado com npm install antes de npm ci. A versão anterior SQL permanece no histórico. Não foram migrados dados de uma base externa.

Documentação oficial: https://help.alwaysdata.com/en/docs/web-hosting/languages/nodejs/configuration/
