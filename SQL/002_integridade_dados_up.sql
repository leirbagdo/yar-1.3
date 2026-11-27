-- ============================================================
--  MIGRAÇÃO 002 (UP) — integridade e rastreabilidade dos dados
--  Aplicar UMA vez em bancos criados com a versão antiga do schema:
--    mysql -u root -p yara_db < SQL/002_integridade_dados_up.sql
--  Reverter:  SQL/002_integridade_dados_down.sql
--  Nenhum registro é apagado. Dados sem fonte são apenas SINALIZADOS.
-- ============================================================
SET NAMES utf8mb4;
USE yara_db;

-- 1) etnias: slug, fonte da população, nível de validação
ALTER TABLE etnias
  ADD COLUMN slug VARCHAR(60) NULL AFTER id,
  ADD COLUMN populacao_fonte VARCHAR(500) NULL AFTER populacao_estimada,
  ADD COLUMN populacao_ano SMALLINT NULL AFTER populacao_fonte,
  ADD COLUMN nivel_validacao ENUM('validado','hipotese','pendente','nao_documentado') NOT NULL DEFAULT 'pendente',
  MODIFY lingua VARCHAR(100) NULL,
  MODIFY tronco_linguistico ENUM('Tupi','Jê','Isolada','Não documentado') NOT NULL DEFAULT 'Não documentado';

UPDATE etnias SET slug = CASE nome
  WHEN 'Guajajara'            THEN 'guajajara'
  WHEN 'Ka''apor'             THEN 'kaapor'
  WHEN 'Awá-Guajá'            THEN 'awa-guaja'
  WHEN 'Canela Apãniekrã'     THEN 'canela-apa'
  WHEN 'Canela Ramkokamekrã'  THEN 'canela-ram'
  WHEN 'Gavião'               THEN 'gaviao'
  WHEN 'Krikati'              THEN 'krikati'
  WHEN 'Kreye'                THEN 'kreye'
  WHEN 'Krenyê'               THEN 'krenye'
  WHEN 'Timbira'              THEN 'timbira'
  ELSE LOWER(REPLACE(nome, ' ', '-')) END
WHERE slug IS NULL;

ALTER TABLE etnias
  MODIFY slug VARCHAR(60) NOT NULL,
  ADD UNIQUE KEY uq_etnias_slug (slug),
  ADD UNIQUE KEY uq_etnias_nome (nome);

INSERT IGNORE INTO etnias (slug, nome, lingua, tronco_linguistico, regiao, nivel_validacao)
VALUES ('gamela', 'Gamela', NULL, 'Não documentado', 'centro', 'nao_documentado');

-- 2) dicionário documentado
CREATE TABLE IF NOT EXISTS palavras (
  id                 INT           NOT NULL AUTO_INCREMENT,
  termo              VARCHAR(120)  NOT NULL,
  lingua_origem      VARCHAR(20)   NOT NULL,
  lingua_destino     VARCHAR(20)   NOT NULL,
  traducao           VARCHAR(120)  NOT NULL,
  povo               VARCHAR(100)  DEFAULT NULL,
  variante           VARCHAR(60)   NOT NULL DEFAULT '',
  fonte              VARCHAR(500)  DEFAULT NULL,
  contexto           VARCHAR(500)  DEFAULT NULL,
  observacoes        TEXT          DEFAULT NULL,
  validacao          ENUM('validado','hipotese','pendente','nao_documentado') NOT NULL DEFAULT 'pendente',
  registrado_por     INT           DEFAULT NULL,
  created_at         TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_palavra (termo, lingua_origem, lingua_destino, traducao, variante),
  KEY idx_busca (lingua_origem, lingua_destino, termo),
  FOREIGN KEY (registrado_por) REFERENCES usuarios(id) ON DELETE SET NULL
);
-- Depois: node scripts/importarDicionario.js  (importa o dicionario.json legado como 'pendente')

-- 3) contribuições de tradução
ALTER TABLE contribuicoes
  MODIFY tipo ENUM('documento','foto','audio','video','relato','traducao','outro') NOT NULL DEFAULT 'outro',
  ADD COLUMN etnia VARCHAR(100) NULL AFTER tipo,
  ADD COLUMN palavra_portugues VARCHAR(120) NULL AFTER etnia,
  ADD COLUMN traducao_sugerida VARCHAR(120) NULL AFTER palavra_portugues;

-- 4) timeline com fonte e validação (tudo existente fica 'pendente')
ALTER TABLE eventos_timeline
  ADD COLUMN fonte VARCHAR(500) NULL,
  ADD COLUMN nivel_validacao ENUM('validado','hipotese','pendente','nao_documentado') NOT NULL DEFAULT 'pendente';

-- 5) depoimentos de exemplo do schema antigo (autores inventados):
--    saem da publicação (ficam 'pendente'), mas NÃO são apagados.
UPDATE depoimentos SET status = 'pendente'
WHERE status = 'aprovado'
  AND (autor, texto) IN (
    ('Maria Guajajara', 'Nossa língua é a memória viva do nosso povo. Cada palavra carrega séculos de história.'),
    ('João Krikati',    'A pintura corporal não é apenas arte — é identidade, é pertencimento, é resistência.')
  );

-- 6) região: alinhada ao mapa exibido pelo site (data-region das páginas), que é
--    a fonte visível; o valor anterior do banco não estava em uso. Revisar com a equipe.
UPDATE etnias SET regiao = 'oeste' WHERE slug = 'guajajara';
UPDATE etnias SET regiao = 'norte' WHERE slug = 'kaapor';
UPDATE etnias SET regiao = 'norte' WHERE slug = 'awa-guaja';
UPDATE etnias SET regiao = 'centro' WHERE slug = 'canela-apa';
UPDATE etnias SET regiao = 'centro' WHERE slug = 'canela-ram';
UPDATE etnias SET regiao = 'oeste' WHERE slug = 'gaviao';
UPDATE etnias SET regiao = 'oeste' WHERE slug = 'krikati';
UPDATE etnias SET regiao = 'sul' WHERE slug = 'kreye';
UPDATE etnias SET regiao = 'sul' WHERE slug = 'krenye';
UPDATE etnias SET regiao = 'centro' WHERE slug = 'timbira';
UPDATE etnias SET regiao = 'leste' WHERE slug = 'gamela';
