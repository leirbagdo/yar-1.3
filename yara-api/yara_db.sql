-- ============================================================
--  YARÃ — schema completo (estado atual, v1.3)
--
--  Seguro para rodar mais de uma vez: usa CREATE ... IF NOT EXISTS
--  e NUNCA apaga o banco (a versão anterior começava com
--  DROP DATABASE; ela foi preservada em SQL/legado/).
--
--  Banco já existente (criado com a versão antiga)? Não rode este
--  arquivo: aplique SQL/002_integridade_dados_up.sql.
--  Para desfazer a 002: SQL/002_integridade_dados_down.sql.
--
--  Política de dados: NENHUM registro fictício é inserido aqui.
--  Etnias entram só com nome/língua/tronco/região (classificação
--  usada pelo site) e nivel_validacao = 'pendente'. População,
--  território e descrição ficam NULL até existir fonte.
-- ============================================================

SET NAMES utf8mb4;
CREATE DATABASE IF NOT EXISTS yara_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

SET NAMES utf8mb4;
USE yara_db;

CREATE TABLE IF NOT EXISTS usuarios (
  id         INT           NOT NULL AUTO_INCREMENT,
  nome       VARCHAR(100)  NOT NULL,
  email      VARCHAR(100)  NOT NULL,
  senha_hash VARCHAR(255)  NOT NULL,
  role       ENUM('user','admin') NOT NULL DEFAULT 'user',
  created_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_email (email)
);
-- Nenhum usuário padrão: crie o primeiro admin com
--   node scripts/promoverAdmin.js email@exemplo.com   (após o cadastro)

CREATE TABLE IF NOT EXISTS etnias (
  id                   INT          NOT NULL AUTO_INCREMENT,
  slug                 VARCHAR(60)  NOT NULL,
  nome                 VARCHAR(100) NOT NULL,
  lingua               VARCHAR(100) DEFAULT NULL,
  tronco_linguistico   ENUM('Tupi','Jê','Isolada','Não documentado') NOT NULL DEFAULT 'Não documentado',
  populacao_estimada   INT          DEFAULT NULL,
  populacao_fonte      VARCHAR(500) DEFAULT NULL COMMENT 'Sem fonte, a população NÃO é exibida',
  populacao_ano        SMALLINT     DEFAULT NULL,
  territorio           VARCHAR(150) DEFAULT NULL,
  descricao            TEXT         DEFAULT NULL,
  foto_url             VARCHAR(255) DEFAULT NULL,
  regiao               ENUM('norte','oeste','centro','leste','sul') DEFAULT 'centro',
  nivel_validacao      ENUM('validado','hipotese','pendente','nao_documentado') NOT NULL DEFAULT 'pendente',
  created_at           TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_etnias_slug (slug),
  UNIQUE KEY uq_etnias_nome (nome)
);

INSERT IGNORE INTO etnias (slug, nome, lingua, tronco_linguistico, regiao) VALUES
  ('guajajara',  'Guajajara',            'Tenetehara', 'Tupi', 'oeste'),
  ('kaapor',     'Ka''apor',             'Ka''apor',   'Tupi', 'norte'),
  ('awa-guaja',  'Awá-Guajá',            'Awá',        'Tupi', 'norte'),
  ('canela-apa', 'Canela Apãniekrã',     'Canela',     'Jê',   'centro'),
  ('canela-ram', 'Canela Ramkokamekrã',  'Canela',     'Jê',   'centro'),
  ('gaviao',     'Gavião',               'Pukobiê',    'Jê',   'oeste'),
  ('krikati',    'Krikati',              'Krikati',    'Jê',   'oeste'),
  ('kreye',      'Kreye',                'Kreye',      'Jê',   'sul'),
  ('krenye',     'Krenyê',               'Krenyê',     'Jê',   'sul'),
  ('timbira',    'Timbira',              'Timbira',    'Jê',   'centro');
INSERT IGNORE INTO etnias (slug, nome, lingua, tronco_linguistico, regiao, nivel_validacao) VALUES
  ('gamela',     'Gamela',               NULL, 'Não documentado', 'leste', 'nao_documentado');

CREATE TABLE IF NOT EXISTS aldeias (
  id         INT            NOT NULL AUTO_INCREMENT,
  etnia_id   INT            NOT NULL,
  nome       VARCHAR(100)   NOT NULL,
  municipio  VARCHAR(100)   DEFAULT NULL,
  latitude   DECIMAL(10,7)  NOT NULL,
  longitude  DECIMAL(10,7)  NOT NULL,
  PRIMARY KEY (id),
  FOREIGN KEY (etnia_id) REFERENCES etnias(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS acervo (
  id          INT           NOT NULL AUTO_INCREMENT,
  titulo      VARCHAR(200)  NOT NULL,
  descricao   TEXT          DEFAULT NULL,
  idioma      VARCHAR(100)  DEFAULT NULL,
  povo        VARCHAR(100)  DEFAULT NULL,
  categoria   VARCHAR(100)  DEFAULT NULL,
  autor       VARCHAR(150)  DEFAULT NULL,
  arquivo     VARCHAR(500)  DEFAULT NULL,
  tipo        ENUM('documento','audio','video','imagem','outro') NOT NULL DEFAULT 'outro',
  tamanho     INT           DEFAULT NULL COMMENT 'Tamanho do arquivo em bytes',
  data_upload TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  usuario_id  INT           DEFAULT NULL,
  PRIMARY KEY (id),
  FOREIGN KEY (usuario_id) REFERENCES usuarios(id) ON DELETE SET NULL
);

-- Dicionário documentado: única fonte do Tradutor e do Agente.
CREATE TABLE IF NOT EXISTS palavras (
  id                 INT           NOT NULL AUTO_INCREMENT,
  termo              VARCHAR(120)  NOT NULL COMMENT 'Palavra original, normalizada em minúsculas',
  lingua_origem      VARCHAR(20)   NOT NULL COMMENT 'pt, guajajara, ...',
  lingua_destino     VARCHAR(20)   NOT NULL,
  traducao           VARCHAR(120)  NOT NULL,
  povo               VARCHAR(100)  DEFAULT NULL,
  variante           VARCHAR(60)   NOT NULL DEFAULT '' COMMENT 'Variante linguística/dialetal',
  fonte              VARCHAR(500)  DEFAULT NULL COMMENT 'Fonte bibliográfica; NULL = sem fonte registrada',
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

CREATE TABLE IF NOT EXISTS depoimentos (
  id         INT           NOT NULL AUTO_INCREMENT,
  autor      VARCHAR(100)  NOT NULL,
  etnia      VARCHAR(100)  DEFAULT NULL,
  texto      TEXT          NOT NULL,
  status     ENUM('pendente','aprovado','rejeitado') NOT NULL DEFAULT 'pendente',
  created_at TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS contribuicoes (
  id                 INT           NOT NULL AUTO_INCREMENT,
  nome               VARCHAR(100)  NOT NULL,
  email              VARCHAR(100)  DEFAULT NULL,
  tipo               ENUM('documento','foto','audio','video','relato','traducao','outro') NOT NULL DEFAULT 'outro',
  etnia              VARCHAR(100)  DEFAULT NULL,
  palavra_portugues  VARCHAR(120)  DEFAULT NULL,
  traducao_sugerida  VARCHAR(120)  DEFAULT NULL,
  descricao          TEXT          NOT NULL,
  status             ENUM('recebido','em_analise','aceito','recusado') NOT NULL DEFAULT 'recebido',
  created_at         TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id)
);

CREATE TABLE IF NOT EXISTS eventos_timeline (
  id               INT          NOT NULL AUTO_INCREMENT,
  ano              INT          NOT NULL,
  titulo           VARCHAR(200) NOT NULL,
  descricao        TEXT         DEFAULT NULL,
  etnia_id         INT          DEFAULT NULL,
  fonte            VARCHAR(500) DEFAULT NULL,
  nivel_validacao  ENUM('validado','hipotese','pendente','nao_documentado') NOT NULL DEFAULT 'pendente',
  PRIMARY KEY (id),
  FOREIGN KEY (etnia_id) REFERENCES etnias(id) ON DELETE SET NULL
);

-- Eventos de marco histórico amplamente conhecidos. Entram como
-- 'pendente' (sem fonte registrada) até a equipe revisar.
-- Ficou de fora o evento "1500 — primeiros contatos com o litoral
-- maranhense": a chegada de 1500 foi na Bahia; o texto original
-- (preservado em SQL/legado) precisa de revisão com fonte.
INSERT INTO eventos_timeline (ano, titulo, descricao)
SELECT * FROM (
  SELECT 1612 AS ano, 'Fundação de São Luís' AS titulo, 'Fundação de São Luís pelos franceses e início de conflitos territoriais na região.' AS descricao
  UNION ALL SELECT 1910, 'Criação do SPI', 'Serviço de Proteção aos Índios — primeiro órgão federal indigenista.'
  UNION ALL SELECT 1988, 'Constituição Federal', 'Art. 231 reconhece direitos originários sobre terras e a organização social indígena.'
) novos
WHERE NOT EXISTS (SELECT 1 FROM eventos_timeline);
