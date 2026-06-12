import { loadConfig } from "./config.js";
import { MockTradingDataProvider } from "./mcp.js";
import { MockResearchProvider } from "./research.js";
import { runScan } from "./scanner.js";

async function main(): Promise<void> {
  const config = await loadConfig("config.example.json");
  await runScan(
    {
      ...config,
      audit: {
        ...config.audit,
        echoToConsole: false
      }
    },
    new MockTradingDataProvider()
  );

  await runScan(
    {
      ...config,
      research: {
        ...config.research,
        enabled: true
      },
      audit: {
        ...config.audit,
        echoToConsole: false
      }
    },
    new MockTradingDataProvider(),
    new MockResearchProvider()
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
