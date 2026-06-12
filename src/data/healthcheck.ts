import "dotenv/config";
import { createDataStack, closeDataStack } from "./index.js";

async function main(): Promise<void> {
  const stack = createDataStack();
  try {
    await stack.ticks.ping();
    console.log("TimescaleDB: ok");

    const qdrantStatus = await stack.qdrant.getCollections();
    console.log(`Qdrant: ok (${qdrantStatus.collections.length} collections)`);
  } finally {
    await closeDataStack(stack);
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
