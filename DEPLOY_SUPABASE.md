# Migração controlada: Yarã → Supabase

Projeto yara (lzadrllnfdlvreoazjwf), São Paulo. O SQL versionado está em yara-api/sql/supabase-private-collections.sql e foi aplicado no projeto remoto. A tabela privada usa JSONB como etapa de transição; não é ainda uma normalização relacional.

## Credencial e TLS
O papel yara_backend tem acesso apenas à coleção privada, sem privilégios administrativos; começa sem LOGIN. O operador deve definir uma senha aleatória única no painel SQL, usando ALTER ROLE yara_backend LOGIN PASSWORD 'SENHA_GERADA_LOCALMENTE' CONNECTION LIMIT 3; e inserir a senha exclusivamente em YARA_PG_PASSWORD no Railway. Nunca publicar no GitHub ou no chat. Obter o certificado CA do painel de configurações do banco e configurar YARA_PG_CA com o PEM. Host YARA_PG_HOST=db.lzadrllnfdlvreoazjwf.supabase.co, usuário YARA_PG_USER=yara_backend. Conexão direta usa IPv6; ativar e verificar egress IPv6 no Railway. Não desativar a verificação TLS.

## Migração
Instalar pg na versão fixada e atualizar/commitar package-lock.json. Testar em ambiente isolado. Não habilitar o adaptador antes de validar a migração. Parar todas as escritas no volume e fazer backup completo, inclusive binários e segredo JWT. Executar YARA_IMPORT_CONFIRMED=1 node scripts/importSupabase.js apenas no volume existente; a operação é atômica e não substitui snapshots divergentes. Verificar contagens, IDs, autenticação e permissões. Os arquivos do acervo permanecem no volume privado. O script não altera o disco.

A migração não foi executada. O sistema atualmente publicado continua usando JSON. Para ativar o backend PostgreSQL depois da validação, configurar YARA_STORAGE=postgres e testar em ambiente de manutenção. A partir da primeira escrita no PostgreSQL, voltar para o JSON antigo exige exportação e reconciliação; não alternar por falha automática. O JWT do Railway continua no volume. Nenhum segredo de banco é gravado no repositório.
