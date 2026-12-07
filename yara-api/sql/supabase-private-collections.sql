CREATE SCHEMA yara_private;
REVOKE ALL ON SCHEMA yara_private FROM PUBLIC, anon, authenticated;
CREATE TABLE yara_private.collections (
 name text PRIMARY KEY CHECK(name IN ('usuarios','etnias','palavras','acervo','eventos_timeline','depoimentos','contribuicoes','frases','aldeias')),
 snapshot jsonb NOT NULL CHECK(jsonb_typeof(snapshot)='object' AND snapshot @> '{"schema":1}'::jsonb AND jsonb_typeof(snapshot->'records')='array' AND jsonb_typeof(snapshot->'nextId')='number'),
 revision bigint NOT NULL DEFAULT 1 CHECK(revision>0),
 imported_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE yara_private.collections ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON yara_private.collections FROM PUBLIC, anon, authenticated;
CREATE ROLE yara_backend NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT CONNECT ON DATABASE postgres TO yara_backend;
GRANT USAGE ON SCHEMA yara_private TO yara_backend;
GRANT SELECT, INSERT, UPDATE ON yara_private.collections TO yara_backend;
CREATE POLICY yara_backend_select ON yara_private.collections FOR SELECT TO yara_backend USING (true);
CREATE POLICY yara_backend_insert ON yara_private.collections FOR INSERT TO yara_backend WITH CHECK (true);
CREATE POLICY yara_backend_update ON yara_private.collections FOR UPDATE TO yara_backend USING (true) WITH CHECK (true);
COMMENT ON TABLE yara_private.collections IS 'Transitional, lossless JSONB snapshots of the nine Yarã collections; original volume remains authoritative until verified cutover.';