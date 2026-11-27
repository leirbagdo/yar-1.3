-- ============================================================
--  MIGRAÇÃO 002 (DOWN) — desfaz SQL/002_integridade_dados_up.sql
--  ATENÇÃO: remove a tabela `palavras` e as colunas novas (dados
--  nelas serão perdidos). Faça backup antes (mysqldump).
-- ============================================================
SET NAMES utf8mb4;
USE yara_db;

UPDATE depoimentos SET status = 'aprovado'
WHERE status = 'pendente'
  AND (autor, texto) IN (
    ('Maria Guajajara', 'Nossa língua é a memória viva do nosso povo. Cada palavra carrega séculos de história.'),
    ('João Krikati',    'A pintura corporal não é apenas arte — é identidade, é pertencimento, é resistência.')
  );

ALTER TABLE eventos_timeline DROP COLUMN fonte, DROP COLUMN nivel_validacao;

-- Contribuições do tipo 'traducao' viram 'outro' antes de remover o valor do ENUM
UPDATE contribuicoes SET tipo = 'outro' WHERE tipo = 'traducao';
ALTER TABLE contribuicoes
  DROP COLUMN traducao_sugerida, DROP COLUMN palavra_portugues, DROP COLUMN etnia,
  MODIFY tipo ENUM('documento','foto','audio','video','relato','outro') NOT NULL DEFAULT 'outro';

DROP TABLE IF EXISTS palavras;

-- restaura as regiões anteriores
UPDATE etnias SET regiao = 'centro' WHERE slug = 'guajajara';
UPDATE etnias SET regiao = 'norte' WHERE slug = 'kaapor';
UPDATE etnias SET regiao = 'oeste' WHERE slug = 'awa-guaja';
UPDATE etnias SET regiao = 'sul' WHERE slug = 'canela-apa';
UPDATE etnias SET regiao = 'sul' WHERE slug = 'canela-ram';
UPDATE etnias SET regiao = 'leste' WHERE slug = 'gaviao';
UPDATE etnias SET regiao = 'centro' WHERE slug = 'krikati';
UPDATE etnias SET regiao = 'centro' WHERE slug = 'kreye';
UPDATE etnias SET regiao = 'leste' WHERE slug = 'krenye';
UPDATE etnias SET regiao = 'sul' WHERE slug = 'timbira';
DELETE FROM etnias WHERE slug = 'gamela';
ALTER TABLE etnias
  DROP INDEX uq_etnias_slug, DROP INDEX uq_etnias_nome,
  DROP COLUMN slug, DROP COLUMN populacao_fonte, DROP COLUMN populacao_ano, DROP COLUMN nivel_validacao;
-- lingua/tronco permanecem mais permissivos (compatível com o schema antigo).
