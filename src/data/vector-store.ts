import { Pool } from "pg";
import { QdrantClient } from "@qdrant/js-client-rest";
import type { RagChunk, RagDocument } from "./types.js";

export class RagStore {
  constructor(
    private readonly pool: Pool,
    private readonly qdrant: QdrantClient,
    private readonly collectionName: string
  ) {}

  async ensureCollection(vectorSize: number): Promise<void> {
    const exists = await this.qdrant.collectionExists(this.collectionName);
    if (!exists.exists) {
      await this.qdrant.createCollection(this.collectionName, {
        vectors: {
          size: vectorSize,
          distance: "Cosine"
        }
      });
    }
  }

  async upsertDocument(document: RagDocument): Promise<void> {
    await this.pool.query(
      `
      insert into rag.documents (id, source_type, source_id, title, url, published_at, metadata)
      values ($1,$2,$3,$4,$5,$6,$7)
      on conflict (id) do update set
        source_type = excluded.source_type,
        source_id = excluded.source_id,
        title = excluded.title,
        url = excluded.url,
        published_at = excluded.published_at,
        metadata = excluded.metadata
      `,
      [
        document.id,
        document.sourceType,
        document.sourceId,
        document.title ?? null,
        document.url ?? null,
        document.publishedAt ?? null,
        document.metadata ?? {}
      ]
    );
  }

  async upsertChunk(chunk: RagChunk): Promise<void> {
    await this.pool.query(
      `
      insert into rag.chunks (id, document_id, chunk_index, content, token_count, qdrant_point_id, metadata)
      values ($1,$2,$3,$4,$5,$6,$7)
      on conflict (id) do update set
        document_id = excluded.document_id,
        chunk_index = excluded.chunk_index,
        content = excluded.content,
        token_count = excluded.token_count,
        qdrant_point_id = excluded.qdrant_point_id,
        metadata = excluded.metadata
      `,
      [
        chunk.id,
        chunk.documentId,
        chunk.chunkIndex,
        chunk.content,
        chunk.tokenCount ?? null,
        chunk.qdrantPointId,
        chunk.metadata ?? {}
      ]
    );
  }

  async upsertEmbedding(pointId: string, vector: number[], payload: Record<string, unknown>): Promise<void> {
    await this.qdrant.upsert(this.collectionName, {
      wait: true,
      points: [
        {
          id: pointId,
          vector,
          payload
        }
      ]
    });
  }
}
