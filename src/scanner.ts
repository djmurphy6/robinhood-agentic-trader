import type { AppConfig } from "./config.js";
import type { TradingDataProvider } from "./mcp.js";
import { AuditLog } from "./audit.js";
import { NoopResearchProvider } from "./research.js";
import type { ResearchProvider } from "./research.js";
import { applyRiskPolicy } from "./risk.js";
import { evaluateWatchlistStrategy } from "./strategy.js";
import type { DryRunDecision } from "./types.js";

export async function runScan(
  config: AppConfig,
  provider: TradingDataProvider,
  researchProvider: ResearchProvider = new NoopResearchProvider()
): Promise<void> {
  const audit = new AuditLog(config);
  const symbols = config.universe.symbols.map((symbol) => symbol.toUpperCase());
  const end = new Date();
  const start = new Date(end.getTime() - config.strategy.lookbackDays * 24 * 60 * 60 * 1000);

  await audit.write("scan_started", {
    mode: config.mode,
    symbols,
    strategy: config.strategy,
    risk: config.risk
  });

  const [quotes, historicals] = await Promise.all([
    provider.getEquityQuotes(symbols),
    provider.getEquityHistoricals(symbols, start.toISOString(), end.toISOString())
  ]);

  await audit.write("market_snapshot", {
    quotes,
    historicalBarCounts: Object.fromEntries([...historicals.entries()].map(([symbol, bars]) => [symbol, bars.length]))
  });

  const signals = evaluateWatchlistStrategy(config, quotes, historicals);
  const decisions = applyRiskPolicy(config, signals).sort((left, right) => right.score - left.score);

  if (config.research.enabled) {
    await audit.write("research_started", {
      provider: config.research.provider,
      models: config.research.models,
      candidateLimit: config.research.candidateLimit,
      brainCandidateLimit: config.research.brainCandidateLimit
    });

    const assessments = await researchProvider.assessCandidates({
      config,
      decisions,
      quotes
    });

    for (const decision of decisions) {
      const assessment = assessments.get(decision.symbol);
      if (!assessment) continue;

      decision.research = assessment;
      if (assessment.verdict === "reject" || assessment.verdict === "needs_review") {
        decision.blockedByResearch = true;
        delete decision.orderDraft;
      }
    }

    await audit.write("research_assessments", {
      assessments: [...assessments.values()]
    });
  }

  await audit.write("dry_run_decisions", {
    decisions
  });

  printSummary(decisions);
}

function printSummary(decisions: DryRunDecision[]): void {
  console.log("\nDry-run summary");
  console.log("===============");

  for (const decision of decisions) {
    const status = decision.blockedByResearch ? "RESEARCH_BLOCK" : decision.orderDraft ? "DRAFT" : "WATCH";
    const risk = decision.risk.allowed ? "risk ok" : decision.risk.reasons.join("; ");
    const research = decision.research ? `, research=${decision.research.verdict}/${decision.research.confidence}` : "";
    console.log(
      `${status} ${decision.symbol}: score=${decision.score}, price=${decision.currentPrice.toFixed(2)}, ` +
        `drop=${decision.dropFromHighPct.toFixed(2)}%, notional=$${decision.proposedNotionalUsd.toFixed(2)} (${risk}${research})`
    );
  }
}
