import type { EquityQuote, HistoricalBar } from "./types.js";

export interface TradingDataProvider {
  getEquityQuotes(symbols: string[]): Promise<EquityQuote[]>;
  getEquityHistoricals(symbols: string[], startTime: string, endTime: string): Promise<Map<string, HistoricalBar[]>>;
}

export class MockTradingDataProvider implements TradingDataProvider {
  async getEquityQuotes(symbols: string[]): Promise<EquityQuote[]> {
    return symbols.map((symbol, index) => {
      const base = 100 + index * 20;
      return {
        symbol,
        lastTradePrice: base,
        bidPrice: base - 0.05,
        askPrice: base + 0.05,
        adjustedPreviousClose: base * 1.01,
        state: "active",
        hasTraded: true,
        asOf: new Date().toISOString()
      };
    });
  }

  async getEquityHistoricals(symbols: string[], startTime: string, endTime: string): Promise<Map<string, HistoricalBar[]>> {
    const start = new Date(startTime).getTime();
    const end = new Date(endTime).getTime();
    const dayMs = 24 * 60 * 60 * 1000;

    return new Map(
      symbols.map((symbol, symbolIndex) => {
        const bars: HistoricalBar[] = [];
        for (let cursor = start, i = 0; cursor <= end; cursor += dayMs, i += 1) {
          const price = 100 + symbolIndex * 20 + Math.sin(i / 3) * 4 - i * 0.15;
          bars.push({
            beginsAt: new Date(cursor).toISOString(),
            openPrice: round(price + 0.2),
            closePrice: round(price),
            highPrice: round(price + 2.5),
            lowPrice: round(price - 2.5),
            volume: 1_000_000 + i * 10_000,
            interpolated: false
          });
        }
        return [symbol, bars];
      })
    );
  }
}

export class CursorMcpTradingDataProvider implements TradingDataProvider {
  constructor(private readonly serverName: string) {}

  async getEquityQuotes(_symbols: string[]): Promise<EquityQuote[]> {
    throw new Error(
      `Live MCP adapter for ${this.serverName} is not enabled in this standalone CLI. Run with --mock or wire this adapter to your MCP host.`
    );
  }

  async getEquityHistoricals(_symbols: string[], _startTime: string, _endTime: string): Promise<Map<string, HistoricalBar[]>> {
    throw new Error(
      `Live MCP adapter for ${this.serverName} is not enabled in this standalone CLI. Run with --mock or wire this adapter to your MCP host.`
    );
  }
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
