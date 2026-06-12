CREATE EXTENSION IF NOT EXISTS timescaledb;

CREATE SCHEMA IF NOT EXISTS market;
CREATE SCHEMA IF NOT EXISTS rag;
CREATE SCHEMA IF NOT EXISTS memory;

CREATE TABLE IF NOT EXISTS market.ticks (
  symbol TEXT NOT NULL,
  ts TIMESTAMPTZ NOT NULL,
  bid NUMERIC(18,8),
  ask NUMERIC(18,8),
  last NUMERIC(18,8),
  volume BIGINT,
  venue TEXT,
  source TEXT NOT NULL DEFAULT 'robinhood-mcp',
  raw_payload JSONB,
  PRIMARY KEY (symbol, ts)
);

SELECT create_hypertable('market.ticks', 'ts', if_not_exists => TRUE);
CREATE INDEX IF NOT EXISTS idx_ticks_symbol_ts_desc ON market.ticks(symbol, ts DESC);

CREATE TABLE IF NOT EXISTS market.raw_events (
  id BIGSERIAL PRIMARY KEY,
  event_type TEXT NOT NULL,
  symbol TEXT,
  ts TIMESTAMPTZ NOT NULL DEFAULT now(),
  source TEXT NOT NULL,
  payload JSONB NOT NULL
);

SELECT create_hypertable('market.raw_events', 'ts', if_not_exists => TRUE);
CREATE INDEX IF NOT EXISTS idx_raw_events_symbol_ts_desc ON market.raw_events(symbol, ts DESC);

CREATE TABLE IF NOT EXISTS rag.documents (
  id UUID PRIMARY KEY,
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  title TEXT,
  url TEXT,
  published_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ingested_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rag_documents_source ON rag.documents(source_type, source_id);

CREATE TABLE IF NOT EXISTS rag.chunks (
  id UUID PRIMARY KEY,
  document_id UUID NOT NULL REFERENCES rag.documents(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL,
  content TEXT NOT NULL,
  token_count INTEGER,
  qdrant_point_id TEXT UNIQUE NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(document_id, chunk_index)
);

CREATE INDEX IF NOT EXISTS idx_rag_chunks_document ON rag.chunks(document_id, chunk_index);

CREATE TABLE IF NOT EXISTS memory.episodes (
  id UUID PRIMARY KEY,
  role TEXT NOT NULL,
  kind TEXT NOT NULL,
  summary TEXT NOT NULL,
  importance SMALLINT NOT NULL CHECK (importance BETWEEN 1 AND 10),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_memory_episodes_created_desc ON memory.episodes(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_memory_episodes_kind_created_desc ON memory.episodes(kind, created_at DESC);

CREATE TABLE IF NOT EXISTS memory.facts (
  id UUID PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value JSONB NOT NULL,
  confidence NUMERIC(4,3) NOT NULL CHECK (confidence >= 0 AND confidence <= 1),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_memory_facts_updated_desc ON memory.facts(updated_at DESC);
