import type { AppConfig } from "./config.js";
import type { CandidateSignal, EquityQuote, HistoricalBar } from "./types.js";

export function evaluateWatchlistStrategy(
  config: AppConfig,
  quotes: EquityQuote[],
  historicals: Map<string, HistoricalBar[]>
): CandidateSignal[] {
  return quotes.map((quote) => {
    const bars = (historicals.get(quote.symbol) ?? []).filter((bar) => !bar.interpolated);
    const highs = bars.map((bar) => bar.highPrice);
    const lows = bars.map((bar) => bar.lowPrice);
    const recentHigh = highs.length > 0 ? Math.max(...highs) : quote.lastTradePrice;
    const recentLow = lows.length > 0 ? Math.min(...lows) : quote.lastTradePrice;
    const dropFromHighPct = pct((recentHigh - quote.lastTradePrice) / recentHigh);
    const aboveLowPct = pct((quote.lastTradePrice - recentLow) / recentLow);

    const inPullbackBand =
      dropFromHighPct >= config.strategy.minDropFromRecentHighPct &&
      dropFromHighPct <= config.strategy.maxDropFromRecentHighPct;
    const recoveredFromLow = aboveLowPct >= config.strategy.minAboveRecentLowPct;
    const tradableQuote = quote.state === "active" && quote.hasTraded;

    const score = scoreSignal(dropFromHighPct, aboveLowPct, tradableQuote);
    const action = inPullbackBand && recoveredFromLow && tradableQuote ? "candidate_buy" : "watch";

    return {
      symbol: quote.symbol,
      action,
      reason: buildReason(action, dropFromHighPct, aboveLowPct, quote),
      score,
      currentPrice: quote.lastTradePrice,
      recentHigh,
      recentLow,
      dropFromHighPct,
      aboveLowPct,
      proposedNotionalUsd: config.strategy.candidateNotionalUsd
    };
  });
}

function scoreSignal(dropFromHighPct: number, aboveLowPct: number, tradableQuote: boolean): number {
  if (!tradableQuote) return 0;
  const pullbackScore = Math.max(0, 20 - Math.abs(dropFromHighPct - 7.5) * 2);
  const recoveryScore = Math.min(20, aboveLowPct);
  return Math.round((pullbackScore + recoveryScore) * 10) / 10;
}

function buildReason(action: CandidateSignal["action"], dropFromHighPct: number, aboveLowPct: number, quote: EquityQuote): string {
  if (quote.state !== "active" || !quote.hasTraded) {
    return `Quote is not normally tradable: state=${quote.state}, hasTraded=${quote.hasTraded}`;
  }

  if (action === "candidate_buy") {
    return `Pullback candidate: ${dropFromHighPct.toFixed(2)}% below recent high and ${aboveLowPct.toFixed(2)}% above recent low.`;
  }

  return `Watching: ${dropFromHighPct.toFixed(2)}% below recent high and ${aboveLowPct.toFixed(2)}% above recent low.`;
}

function pct(ratio: number): number {
  return Math.round(ratio * 10_000) / 100;
}
