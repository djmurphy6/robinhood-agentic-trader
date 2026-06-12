# Robinhood Agentic Trader

Deterministic dry-run trading scanner for Robinhood's Trading MCP, with an optional Gemini research layer.

By default this project does not call LLM APIs. It is a rules engine that reads configured symbols, evaluates a watchlist pullback strategy, applies hard risk policy, and writes audit logs. When explicitly enabled, Gemini can annotate or veto deterministic candidate drafts for research purposes only. V1 is equities/ETFs only and cannot place real orders.

## Data Stack (Ticks + RAG + Memory)

This project now includes a local persistence stack:

- **TimescaleDB** for high-volume ticks and raw market event payloads.
- **Qdrant** for vector RAG over news, prospectuses, and narrative chunks.
- **General memory schema** in Timescale/Postgres for episodic memory and durable facts.

Start and verify:

```bash
npm run data:up
npm run data:health
```

Stop:

```bash
npm run data:down
```

Schema and infra files:

- `infra/docker-compose.yml`
- `infra/db/init/001_init.sql`
- `src/data/`

## Quick Start

```bash
npm install
npm run scan -- --mock
```

The mock run uses deterministic local market data and writes JSONL audit events to `audit/events.jsonl`.

To run it continuously as a deterministic dry-run agent:

```bash
npm run watch -- --mock
```

To exercise the research path without calling Gemini:

```bash
npm run scan -- --mock --research --mock-research
```

## Configuration

Copy `config.example.json` to `config.local.json` when you are ready to customize:

```bash
cp config.example.json config.local.json
npm run scan -- --config config.local.json --mock
```

Important v1 settings:

- `mode` must be `dry_run`.
- `runtime.intervalSeconds` controls the `watch` loop cadence.
- `risk.allowOptions`, `risk.allowShorts`, and live execution are disabled.
- `strategy.candidateNotionalUsd` is capped by `risk.maxDryRunNotionalUsd`.
- `universe.symbols` is the explicit watchlist scanned by the deterministic strategy.
- `research.enabled` is false by default. Use `--research` to turn it on for a run.
- `research.models.worker` defaults to `gemini-2.5-flash` for cheap screening.
- `research.models.brain` defaults to `gemini-2.5-pro` for deeper critique.

## Gemini Research Layer

Set your API key in the environment:

```bash
cp .env.example .env
# edit .env and set GEMINI_API_KEY
npm run scan -- --mock --research
```

The Gemini layer receives only deterministic candidate data and returns structured JSON:

- `support`: the candidate remains a dry-run draft.
- `needs_review`: the candidate is blocked from draft status and marked for review.
- `reject`: the candidate is blocked from draft status.

The research layer is two-stage:

- `worker`: cost-efficient triage over up to `research.candidateLimit` deterministic candidates.
- `brain`: deeper review over up to `research.brainCandidateLimit` candidates that survived the worker screen.

Gemini cannot create trades, size positions, bypass risk policy, or place orders. It is an advisory research/veto layer, not an execution engine. All math, candidate generation, risk limits, and draft order construction stay deterministic.

## Live MCP Boundary

The Robinhood MCP schemas expose read tools and real order tools. This app currently ships with:

- `MockTradingDataProvider` for local deterministic runs.
- `CursorMcpTradingDataProvider` as a deliberate boundary that throws until wired to an MCP host.

The next live-read step is to implement the provider with calls equivalent to:

- `get_equity_quotes`
- `get_equity_historicals`
- optionally `get_equity_tradability`, `get_accounts`, and `get_portfolio`

Real order placement should remain separate from this scanner and must preserve Robinhood's required review-before-place flow.

## Safety Model

V1 is intentionally incapable of placing orders. Future execution mode should add these gates before any write tool:

1. Explicit user-selected `account_number` with `agentic_allowed=true`.
2. `get_portfolio` buying-power check.
3. `get_equity_tradability` check.
4. `review_equity_order` preview.
5. Human confirmation of exact symbol, side, type, notional/quantity, market hours, and broker alerts.
6. `place_equity_order` with a UUID `ref_id`.
7. `get_equity_orders` follow-up for final state.

## Commands

```bash
npm run data:up
npm run data:health
npm run data:down
npm run scan -- --mock
npm run scan -- --mock --research --mock-research
npm run watch -- --mock
npm run scan -- --config config.local.json --mock
npm run typecheck
npm test
```
