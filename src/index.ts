import "dotenv/config";
import { existsSync } from "node:fs";
import { loadConfig } from "./config.js";
import { CursorMcpTradingDataProvider, MockTradingDataProvider } from "./mcp.js";
import type { TradingDataProvider } from "./mcp.js";
import { GeminiResearchProvider, MockResearchProvider, NoopResearchProvider } from "./research.js";
import type { ResearchProvider } from "./research.js";
import { runScan } from "./scanner.js";

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const command = args.find((arg) => !arg.startsWith("--")) ?? "scan";
  const configPath = getFlag(args, "--config") ?? "config.example.json";
  const useMock = args.includes("--mock") || process.env.TRADER_USE_MOCK === "true";
  const enableResearch = args.includes("--research") || process.env.TRADER_RESEARCH === "true";
  const useMockResearch = args.includes("--mock-research") || process.env.TRADER_MOCK_RESEARCH === "true";

  if (command !== "scan" && command !== "watch") {
    throw new Error(`Unknown command: ${command}`);
  }

  if (!existsSync(configPath)) {
    throw new Error(`Config file not found: ${configPath}`);
  }

  const loadedConfig = await loadConfig(configPath);
  const config = enableResearch
    ? {
        ...loadedConfig,
        research: {
          ...loadedConfig.research,
          enabled: true
        }
      }
    : loadedConfig;
  const provider = useMock
    ? new MockTradingDataProvider()
    : new CursorMcpTradingDataProvider(config.mcpServerName);
  const researchProvider = createResearchProvider(config, useMockResearch);

  if (command === "scan") {
    await runScan(config, provider, researchProvider);
    return;
  }

  await runWatchLoop(config, provider, researchProvider);
}

async function runWatchLoop(
  config: Awaited<ReturnType<typeof loadConfig>>,
  provider: TradingDataProvider,
  researchProvider: ResearchProvider
): Promise<void> {
  console.log(`Starting deterministic dry-run agent. Interval: ${config.runtime.intervalSeconds}s`);
  while (true) {
    await runScan(config, provider, researchProvider);
    await sleep(config.runtime.intervalSeconds * 1000);
  }
}

function createResearchProvider(config: Awaited<ReturnType<typeof loadConfig>>, useMockResearch: boolean): ResearchProvider {
  if (!config.research.enabled) return new NoopResearchProvider();
  if (useMockResearch) return new MockResearchProvider();
  return new GeminiResearchProvider(config);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function getFlag(args: string[], name: string): string | undefined {
  const index = args.indexOf(name);
  if (index === -1) return undefined;
  return args[index + 1];
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
