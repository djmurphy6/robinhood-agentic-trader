import { Pool } from "pg";
import type { MemoryEpisode, MemoryFact } from "./types.js";

export class MemoryStore {
  constructor(private readonly pool: Pool) {}

  async insertEpisode(episode: MemoryEpisode): Promise<void> {
    await this.pool.query(
      `
      insert into memory.episodes (id, role, kind, summary, importance, created_at, metadata)
      values ($1, $2, $3, $4, $5, coalesce($6::timestamptz, now()), $7)
      `,
      [
        episode.id,
        episode.role,
        episode.kind,
        episode.summary,
        episode.importance,
        episode.createdAt ?? null,
        episode.metadata ?? {}
      ]
    );
  }

  async upsertFact(fact: MemoryFact): Promise<void> {
    await this.pool.query(
      `
      insert into memory.facts (id, key, value, confidence, updated_at, metadata)
      values ($1, $2, $3, $4, coalesce($5::timestamptz, now()), $6)
      on conflict (key) do update set
        value = excluded.value,
        confidence = excluded.confidence,
        updated_at = excluded.updated_at,
        metadata = excluded.metadata
      `,
      [fact.id, fact.key, fact.value, fact.confidence, fact.updatedAt ?? null, fact.metadata ?? {}]
    );
  }

  async getRecentEpisodes(limit = 50): Promise<MemoryEpisode[]> {
    const { rows } = await this.pool.query(
      `
      select id, role, kind, summary, importance, created_at, metadata
      from memory.episodes
      order by created_at desc
      limit $1
      `,
      [limit]
    );

    return rows.map((row) => ({
      id: row.id,
      role: row.role,
      kind: row.kind,
      summary: row.summary,
      importance: Number(row.importance),
      createdAt: row.created_at.toISOString(),
      metadata: row.metadata ?? {}
    }));
  }
}
