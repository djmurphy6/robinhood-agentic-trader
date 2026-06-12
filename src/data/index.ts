import { Pool } from "pg";
import { QdrantClient } from "@qdrant/js-client-rest";
import { MemoryStore } from "./memory-store.js";
import { TimeseriesStore } from "./timeseries-store.js";
import { RagStore } from "./vector-store.js";

export type DataStack = {
  pool: Pool;
  qdrant: QdrantClient;
  ticks: TimeseriesStore;
  memory: MemoryStore;
  rag: RagStore;
};

export function createDataStack(): DataStack {
  const pool = new Pool({
    connectionString: process.env.TSDB_URL ?? "postgres://trader:trader@localhost:5432/trader"
  });
  const qdrant = new QdrantClient({
    url: process.env.QDRANT_URL ?? "http://localhost:6333"
  });
  const collectionName = process.env.QDRANT_COLLECTION ?? "market_rag";

  return {
    pool,
    qdrant,
    ticks: new TimeseriesStore(pool),
    memory: new MemoryStore(pool),
    rag: new RagStore(pool, qdrant, collectionName)
  };
}

export async function closeDataStack(stack: DataStack): Promise<void> {
  await stack.pool.end();
}
