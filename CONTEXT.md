# Project Context

## Current Goal

Build an agentic trading tool for Robinhood's Trading MCP where deterministic code owns signals, risk, audit, and execution boundaries, while Gemini is optional research only.

## User-Selected Scope

- New standalone project.
- Dry-run scanner only for v1.
- Watchlist/rules strategy.
- Equities and ETFs only.
- Gemini research layer is allowed as opt-in analysis, not direct execution.

## Current State

- Node/TypeScript CLI scaffolded.
- TypeScript is configured for Node runtime types and ES module execution.
- `config.example.json` defines dry-run mode, watchlist symbols, risk limits, strategy thresholds, and optional Gemini research settings.
- The scanner evaluates a deterministic momentum/pullback rule over quotes and historical bars.
- `scan` runs once; `watch` runs the same dry-run scanner repeatedly using `runtime.intervalSeconds`.
- Risk policy blocks anything outside v1 scope and only creates dry-run order drafts.
- Gemini research can be enabled with `--research`; mock research can be tested with `--mock-research`.
- `.env.example` documents the `GEMINI_API_KEY` variable; `.env` is gitignored for local secrets.
- Gemini responses are validated as structured JSON and can only support, flag for review, or reject deterministic candidates.
- Audit logging writes JSONL records to `audit/events.jsonl`.
- Mock data and mock research providers support local runs without Robinhood MCP or Gemini API calls.
- Live MCP provider is intentionally a stub until a host integration is chosen.

## Robinhood MCP Tool Findings

- Read tools include accounts, portfolio, equity quotes, historicals, tradability, positions, and orders.
- Equity write tools are `review_equity_order`, `place_equity_order`, and `cancel_equity_order`.
- Order placement requires `agentic_allowed=true`.
- Robinhood schemas require review output to be shown before placement unless explicitly bypassed.
- Real placement should use a UUID `ref_id` for idempotency.
- Options are single-leg only through MCP and are out of scope for v1.

## Safety Decisions

- V1 cannot call real order placement tools.
- V1 cannot trade options, shorts, or extended-hours sessions.
- V1 does not infer account numbers.
- Gemini cannot create trades, size positions, bypass deterministic risk, or place orders.
- Gemini `needs_review` and `reject` verdicts remove dry-run order drafts; `support` does not override risk policy.
- V1 is designed so strategy, risk, review, execution, and audit are separate modules.

## Next Steps

1. Implement a live MCP data provider for read-only equity tools.
2. Add account and buying-power read checks.
3. Add tradability checks to dry-run decisions.
4. Add a lock file and graceful shutdown handling for the daemon loop.
5. Add external research data inputs for Gemini, such as earnings dates, SEC filings, and news.
6. Add manual-confirm execution mode only after dry-run output is trusted.
