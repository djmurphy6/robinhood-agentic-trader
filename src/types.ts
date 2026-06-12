export type Mode = "dry_run";

export type EquityQuote = {
  symbol: string;
  lastTradePrice: number;
  bidPrice: number;
  askPrice: number;
  adjustedPreviousClose: number;
  state: string;
  hasTraded: boolean;
  asOf: string;
};

export type HistoricalBar = {
  beginsAt: string;
  openPrice: number;
  closePrice: number;
  highPrice: number;
  lowPrice: number;
  volume: number;
  interpolated: boolean;
};

export type CandidateSignal = {
  symbol: string;
  action: "watch" | "candidate_buy";
  reason: string;
  score: number;
  currentPrice: number;
  recentHigh: number;
  recentLow: number;
  dropFromHighPct: number;
  aboveLowPct: number;
  proposedNotionalUsd: number;
};

export type RiskDecision = {
  allowed: boolean;
  reasons: string[];
};

export type ResearchAssessment = {
  symbol: string;
  verdict: "support" | "needs_review" | "reject";
  confidence: number;
  thesis: string;
  keyRisks: string[];
  catalysts: string[];
  dataQualityNotes: string[];
  workerVerdict?: "support" | "needs_review" | "reject";
  workerFlags?: string[];
  sourceModels?: {
    worker?: string;
    brain?: string;
  };
};

export type DryRunDecision = CandidateSignal & {
  risk: RiskDecision;
  research?: ResearchAssessment;
  blockedByResearch?: boolean;
  orderDraft?: {
    side: "buy";
    type: "market";
    dollarAmount: string;
    marketHours: "regular_hours";
  };
};
