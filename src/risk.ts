import type { AppConfig } from "./config.js";
import type { CandidateSignal, DryRunDecision, RiskDecision } from "./types.js";

export function applyRiskPolicy(config: AppConfig, signals: CandidateSignal[]): DryRunDecision[] {
  return signals.map((signal) => {
    const risk = assessSignal(config, signal);
    const decision: DryRunDecision = {
      ...signal,
      risk
    };

    if (signal.action === "candidate_buy" && risk.allowed) {
      decision.orderDraft = {
        side: "buy",
        type: "market",
        dollarAmount: signal.proposedNotionalUsd.toFixed(2),
        marketHours: "regular_hours"
      };
    }

    return decision;
  });
}

function assessSignal(config: AppConfig, signal: CandidateSignal): RiskDecision {
  const reasons: string[] = [];

  if (config.mode !== "dry_run") {
    reasons.push("Only dry_run mode is supported.");
  }

  if (signal.action !== "candidate_buy") {
    reasons.push("Signal is watch-only.");
  }

  if (signal.proposedNotionalUsd > config.risk.maxDryRunNotionalUsd) {
    reasons.push(
      `Proposed notional ${signal.proposedNotionalUsd.toFixed(2)} exceeds maxDryRunNotionalUsd ${config.risk.maxDryRunNotionalUsd.toFixed(2)}.`
    );
  }

  if (!config.risk.allowedOrderTypes.includes("market")) {
    reasons.push("Market order drafts are disabled by risk.allowedOrderTypes.");
  }

  if (config.risk.allowExtendedHours) {
    reasons.push("Extended-hours trading is disabled in v1 even if configured true.");
  }

  if (config.risk.allowShorts) {
    reasons.push("Short selling is disabled in v1 even if configured true.");
  }

  if (config.risk.allowOptions) {
    reasons.push("Options are disabled in v1.");
  }

  return {
    allowed: reasons.length === 0,
    reasons
  };
}
