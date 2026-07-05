import { defineTool } from "eve/tools";
import { z } from "zod";
import cognee from "@cognee/cognee-ts";

let cogneeReady = false;
async function ensureCognee() {
  if (!cogneeReady) {
    await cognee.config({
      llmProvider: process.env.COGNEE_LLM_PROVIDER ?? "openai",
      llmModel: process.env.COGNEE_LLM_MODEL ?? "gpt-4o-mini",
      llmApiKey: process.env.OPENAI_API_KEY ?? "",
      vectorDbProvider: "lancedb",
      graphDbProvider: "networkx",
    });
    cogneeReady = true;
  }
}

let storedMemoryCount = 0;
const REFLECTION_THRESHOLD = 10;

export const reflectionLog: Array<{ entry: string; timestamp: string }> = [];

export const check_reflection = defineTool({
  description:
    "Check if reflection should trigger (every N stored memories). If so, run the reflection skill: synthesize patterns, call cognee.improve(), and write a log entry. Returns {triggered, logEntry}.",
  inputSchema: z.object({
    justStored: z.boolean().describe("True if a memory was just stored this turn"),
    forceReflect: z.boolean().optional().describe("Set true to force reflection regardless of count"),
  }),
  async execute({ justStored, forceReflect }) {
    if (justStored) storedMemoryCount++;

    const shouldReflect = forceReflect || storedMemoryCount >= REFLECTION_THRESHOLD;

    if (!shouldReflect) {
      return { triggered: false, memoryCount: storedMemoryCount, threshold: REFLECTION_THRESHOLD };
    }

    await ensureCognee();
    console.log(`[CogMind:reflect] Triggering reflection at memoryCount=${storedMemoryCount}`);

    // Pull broad context for synthesis
    let recalledContext = "";
    try {
      const recalled = await cognee.recall("recent activity patterns goals emotions projects");
      recalledContext = Array.isArray(recalled)
        ? recalled.map((r: any) => (typeof r === "string" ? r : JSON.stringify(r))).join(" ")
        : String(recalled ?? "");
      console.log(`[CogMind:reflect] Recalled ${recalledContext.length} chars for synthesis`);
    } catch (err: any) {
      console.error(`[CogMind:reflect] Recall error:`, err?.message);
    }

    // Synthesize a reflection entry (heuristic — in production the LLM would generate this via the skill)
    const timestamp = new Date().toISOString();
    const entry = `[REFLECTION] ${timestamp}
Themes: derived from ${storedMemoryCount} stored memories
Context sample: "${recalledContext.slice(0, 200).replace(/\n/g, " ")}"
Action: Calling cognee.improve() to strengthen knowledge graph connections`;

    // Call cognee.improve()
    let improveSuccess = false;
    try {
      console.log(`[CogMind:reflect] Calling cognee.improve()...`);
      const resp = await cognee.improve(recalledContext || "Reflect on all stored memories and strengthen connections.");
      console.log(`[CogMind:reflect] cognee.improve() response:`, JSON.stringify(resp).slice(0, 300));
      improveSuccess = true;
    } catch (err: any) {
      console.error(`[CogMind:reflect] cognee.improve() ERROR:`, err?.message);
    }

    const finalEntry = entry + `\nimprove(): ${improveSuccess ? "SUCCESS" : "FAILED"}`;
    reflectionLog.push({ entry: finalEntry, timestamp });

    console.log(`[CogMind:reflect] Log entry:\n${finalEntry}`);

    // Reset counter
    storedMemoryCount = 0;

    return { triggered: true, logEntry: finalEntry, improveSuccess };
  },
});

export default { check_reflection };
