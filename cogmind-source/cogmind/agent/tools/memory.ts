import { defineTool } from "eve/tools";
import { z } from "zod";
import cognee from "@cognee/cognee-ts";

// Initialise Cognee once per process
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

// ─── recall_memory ──────────────────────────────────────────────────────────
export const recall_memory = defineTool({
  description:
    "Recall relevant memories from Cognee before answering. Always call this first after the forget check.",
  inputSchema: z.object({
    query: z.string().describe("The user's message or a semantic query derived from it"),
  }),
  async execute({ query }) {
    await ensureCognee();
    console.log(`[CogMind:recall] query="${query}"`);
    try {
      const results = await cognee.recall(query);
      console.log(`[CogMind:recall] response=`, JSON.stringify(results).slice(0, 500));
      return {
        recalled: results ?? [],
        count: Array.isArray(results) ? results.length : 0,
      };
    } catch (err: any) {
      console.error(`[CogMind:recall] ERROR`, err?.message);
      return { recalled: [], count: 0, error: err?.message };
    }
  },
});

// ─── store_memory ────────────────────────────────────────────────────────────
export const store_memory = defineTool({
  description:
    "Persist important information to Cognee. Only call this when importance filter says store=true.",
  inputSchema: z.object({
    content: z.string().describe("The content to store — should be a distilled fact or insight, not raw chat"),
    nodeSet: z.string().optional().describe("Optional tag/category for this memory"),
  }),
  async execute({ content, nodeSet }) {
    await ensureCognee();
    console.log(`[CogMind:remember] content="${content.slice(0, 120)}" nodeSet=${nodeSet}`);
    try {
      const response = await cognee.remember(content, nodeSet ? { nodeSet } : undefined);
      console.log(`[CogMind:remember] response=`, JSON.stringify(response).slice(0, 300));
      return { stored: true, nodeSet };
    } catch (err: any) {
      console.error(`[CogMind:remember] ERROR`, err?.message);
      return { stored: false, error: err?.message };
    }
  },
});

export default { recall_memory, store_memory };
