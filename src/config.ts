import { readFile } from "node:fs/promises";
import { z } from "zod";

const ModelRoleSchema = z.object({
  model: z.string().min(1),
  temperature: z.number().min(0).max(1),
  maxOutputTokens: z.number().int().min(256).max(8192)
});

const ConfigSchema = z.object({
  mode: z.literal("dry_run"),
  mcpServerName: z.string().min(1),
  account: z.object({
    accountNumber: z.string().min(1).nullable()
  }),
  runtime: z.object({
    intervalSeconds: z.number().int().min(30)
  }),
  universe: z.object({
    symbols: z.array(z.string().min(1)).min(1).max(20)
  }),
  risk: z.object({
    maxDryRunNotionalUsd: z.number().positive(),
    maxSymbolAllocationPct: z.number().positive().max(100),
    allowFractional: z.boolean(),
    allowExtendedHours: z.boolean(),
    allowShorts: z.boolean(),
    allowOptions: z.boolean(),
    allowedOrderTypes: z.array(z.enum(["market", "limit"])).min(1)
  }),
  strategy: z.object({
    name: z.literal("watchlist_momentum_pullback"),
    lookbackDays: z.number().int().min(5).max(252),
    minDropFromRecentHighPct: z.number().min(0),
    maxDropFromRecentHighPct: z.number().min(0),
    minAboveRecentLowPct: z.number().min(0),
    candidateNotionalUsd: z.number().positive()
  }),
  research: z.object({
    enabled: z.boolean(),
    provider: z.literal("gemini"),
    apiKeyEnv: z.string().min(1),
    candidateLimit: z.number().int().min(1).max(20),
    brainCandidateLimit: z.number().int().min(1).max(10),
    models: z.object({
      worker: ModelRoleSchema,
      brain: ModelRoleSchema
    })
  }),
  audit: z.object({
    directory: z.string().min(1),
    echoToConsole: z.boolean()
  })
});

export type AppConfig = z.infer<typeof ConfigSchema>;

export async function loadConfig(path: string): Promise<AppConfig> {
  const raw = await readFile(path, "utf8");
  const parsed = ConfigSchema.parse(JSON.parse(raw));

  if (parsed.strategy.minDropFromRecentHighPct > parsed.strategy.maxDropFromRecentHighPct) {
    throw new Error("strategy.minDropFromRecentHighPct cannot exceed maxDropFromRecentHighPct");
  }

  if (parsed.risk.allowOptions) {
    throw new Error("Options are intentionally disabled in v1.");
  }

  if (parsed.research.brainCandidateLimit > parsed.research.candidateLimit) {
    throw new Error("research.brainCandidateLimit cannot exceed research.candidateLimit");
  }

  return parsed;
}
