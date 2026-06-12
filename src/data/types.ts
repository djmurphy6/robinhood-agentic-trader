export type TickPoint = {
  symbol: string;
  ts: string;
  bid?: number;
  ask?: number;
  last?: number;
  volume?: number;
  venue?: string;
  source?: string;
  rawPayload?: unknown;
};

export type RawMarketEvent = {
  eventType: string;
  symbol?: string;
  ts?: string;
  source: string;
  payload: unknown;
};

export type RagDocument = {
  id: string;
  sourceType: string;
  sourceId: string;
  title?: string;
  url?: string;
  publishedAt?: string;
  metadata?: Record<string, unknown>;
};

export type RagChunk = {
  id: string;
  documentId: string;
  chunkIndex: number;
  content: string;
  tokenCount?: number;
  qdrantPointId: string;
  metadata?: Record<string, unknown>;
};

export type MemoryEpisode = {
  id: string;
  role: "system" | "agent" | "user";
  kind: string;
  summary: string;
  importance: number;
  createdAt?: string;
  metadata?: Record<string, unknown>;
};

export type MemoryFact = {
  id: string;
  key: string;
  value: unknown;
  confidence: number;
  updatedAt?: string;
  metadata?: Record<string, unknown>;
};
