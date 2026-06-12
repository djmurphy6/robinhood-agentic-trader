import { mkdir, appendFile } from "node:fs/promises";
import { join } from "node:path";
import type { AppConfig } from "./config.js";

export class AuditLog {
  constructor(private readonly config: AppConfig) {}

  async write(eventType: string, payload: unknown): Promise<void> {
    await mkdir(this.config.audit.directory, { recursive: true });
    const record = {
      timestamp: new Date().toISOString(),
      eventType,
      payload
    };
    const line = `${JSON.stringify(record)}\n`;
    await appendFile(join(this.config.audit.directory, "events.jsonl"), line, "utf8");

    if (this.config.audit.echoToConsole) {
      console.log(JSON.stringify(record, null, 2));
    }
  }
}
