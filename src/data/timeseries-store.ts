import { Pool } from "pg";
import type { RawMarketEvent, TickPoint } from "./types.js";

export class TimeseriesStore {
  constructor(private readonly pool: Pool) {}

  async ping(): Promise<void> {
    await this.pool.query("select 1");
  }

  async insertTicks(ticks: TickPoint[]): Promise<void> {
    if (ticks.length === 0) return;

    const query = `
      insert into market.ticks
        (symbol, ts, bid, ask, last, volume, venue, source, raw_payload)
      values
        ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      on conflict (symbol, ts) do update set
        bid = excluded.bid,
        ask = excluded.ask,
        last = excluded.last,
        volume = excluded.volume,
        venue = excluded.venue,
        source = excluded.source,
        raw_payload = excluded.raw_payload
    `;

    for (const tick of ticks) {
      await this.pool.query(query, [
        tick.symbol,
        tick.ts,
        tick.bid ?? null,
        tick.ask ?? null,
        tick.last ?? null,
        tick.volume ?? null,
        tick.venue ?? null,
        tick.source ?? "robinhood-mcp",
        tick.rawPayload ?? null
      ]);
    }
  }

  async insertRawEvent(event: RawMarketEvent): Promise<void> {
    await this.pool.query(
      `
      insert into market.raw_events (event_type, symbol, ts, source, payload)
      values ($1, $2, coalesce($3::timestamptz, now()), $4, $5)
      `,
      [event.eventType, event.symbol ?? null, event.ts ?? null, event.source, event.payload]
    );
  }

  async getLatestTicks(symbol: string, limit = 100): Promise<TickPoint[]> {
    const { rows } = await this.pool.query(
      `
      select symbol, ts, bid, ask, last, volume, venue, source, raw_payload
      from market.ticks
      where symbol = $1
      order by ts desc
      limit $2
      `,
      [symbol, limit]
    );

    return rows.map((row) => ({
      symbol: row.symbol,
      ts: row.ts.toISOString(),
      bid: row.bid === null ? undefined : Number(row.bid),
      ask: row.ask === null ? undefined : Number(row.ask),
      last: row.last === null ? undefined : Number(row.last),
      volume: row.volume === null ? undefined : Number(row.volume),
      venue: row.venue ?? undefined,
      source: row.source,
      rawPayload: row.raw_payload ?? undefined
    }));
  }
}
