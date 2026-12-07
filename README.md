# Yarã — Portal Indígena do Maranhão

Projeto acadêmico do IFMA — Informática para Internet. A infraestrutura organiza documentação linguística e cultural com distinção entre registro validado, hipótese, informação pendente e informação não documentada.

## Arquitetura experimental JSON

Frontend multipágina Vite (HTML/CSS/JS); API Express; services e repositories; armazenamento privado Vercel Blob. A versão SQL anterior é preservada em SQL/ e no histórico Git. A migração não deve ser publicada antes dos testes e da revisão dos dados.

Cada coleção usa um envelope {schema:1,nextId,records}. As escritas usam ETag/ifMatch e releitura sem cache, com até cinco tentativas de resolução de conflito. Uma falha de acesso nunca cria uma coleção vazia automaticamente. Não há transação entre coleções; não use esta solução para operações que exigem atomicidade distribuída.

## Configuração

Use Node.js compatível com Vercel (22.x ou 24.x). No diretório yara-api, execute npm install para atualizar o lockfile e npm test. Execute npm run test:store para testar a camada JSON com um SDK simulado. Copie .env.example para .env local, nunca publique o arquivo de segredos.

Variáveis da API:
- JWT_SECRET: segredo aleatório, pelo menos 32 bytes, obrigatório em produção e preview Vercel.
- BLOB_READ_WRITE_TOKEN: token de um store privado, exclusivamente no servidor.
- YARA_JSON_PREFIX: prefixo explícito e distinto por ambiente, por exemplo yara/dev.
- ALLOWED_ORIGINS: origens exatas do frontend separadas por vírgula.
- MAX_UPLOAD_SIZE_MB: até 4 MiB para o upload via API.

Em yara-web, npm install, npm run dev ou npm run build. Configure VITE_YARA_API_URL com a URL HTTPS da API correspondente ao ambiente.

## Inicialização e dados existentes

O script npm run init:json -- --confirm-new-prefix inicializa somente um prefixo novo e expressamente autorizado. Não sobrescreve coleções existentes. Revise os seeds e sua autorização de publicação antes de executar. O dicionário legado entra como pendente, sem fonte bibliográfica; as classificações e eventos importados do SQL também requerem revisão. Nenhum usuário real, senha ou depoimento antigo é importado automaticamente. A migração de uma base real exige exportação autorizada, revisão, preservação de IDs e backups. A inicialização não é executada por deploy.

npm run admin -- email@exemplo.com promove uma conta existente em ambiente autorizado. Não há administrador padrão.

## Acervo

Somente administradores podem criar ou modificar registros, com confirmação explícita de autorização de publicação. Metadados ficam em JSON privado e documentos em blobs privados. O download é servido pela API apenas para registros ativos autorizados. A exclusão é lógica, sem apagar imediatamente o documento físico. A autorização declarada no sistema não substitui o consentimento real nem a avaliação de direitos de uso. Arquivos acima de 4 MiB exigem implementação futura de upload direto autorizado e validação posterior. Falhas entre upload e gravação dos metadados podem deixar arquivos órfãos; revisar manualmente, sem exclusão automática. Não há mecanismo completo de revisão cultural nem de revogação de autorização fora da exclusão lógica.

## Backup e recuperação

Pause as escritas antes de executar npm run backup:json -- backup/<identificador-novo>. O script copia snapshots privados sem sobrescrever destinos. Valide as nove coleções e copie os arquivos físicos do acervo separadamente, respeitando o acesso. A restauração deve ocorrer em novo prefixo revisado, preservando nextId. O backup das coleções não é backup completo do acervo físico. Não mude o prefixo em produção antes de verificar integridade.

## Deploy e validação

Reutilize os projetos Git existentes: frontend raiz yara-web, Vite, npm run build, dist; backend raiz yara-api, Express. Configure segredos e store privado no ambiente de preview. Atualize o lockfile do backend antes de usar npm ci. Verifique /health (processo ativo) e /ready (coleções acessíveis); isso não comprova funcionamento de todas as rotas. Execute testes e verifique autenticação, CORS, traduções documentadas, contribuições, moderação, download, persistência após redeploy e concorrência. O rate limiting atual é por instância e não é global. Não promova produção antes de validar os resultados e a autorização dos dados.

## Rotas

POST /signup, POST /login, GET /etnia, GET /etnia/:slug, POST /traduzir, POST /agente, GET /timeline, GET /estatisticas, GET/POST /depoimentos, GET /depoimentos/pendentes, PATCH /depoimentos/:id/status, POST /contribuicao, GET/POST /api/acervo, GET/PUT/DELETE /api/acervo/:id, GET /api/acervo/:id/arquivo, GET /health, GET /ready.

A lista de frases é consultada pelo agente quando há registros; não há dados inventados para preencher a coleção. O tradutor permanece um dicionário consultivo, não um modelo generativo.

## Limites atuais

Protótipo para pequeno volume; cada escrita reenvia a coleção inteira. A infraestrutura e o código ainda devem ser validados com SDK real e dados autorizados. O histórico SQL e os scripts antigos não são parte do fluxo JSON. Nenhuma publicação deve ocorrer somente com base no status de build.
