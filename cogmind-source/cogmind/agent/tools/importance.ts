import { defineTool } from "eve/tools";
import { z } from "zod";

export interface ImportanceDecision {
  importance: number;  // 0-100
  category: string;
  store: boolean;
  reason: string;
}

export const importanceLog: Array<ImportanceDecision & { excerpt: string; timestamp: string }> = [];

export const filter_importance = defineTool({
  description:
    "Score the importance of storing this exchange in long-term memory (0–100). Returns {importance, category, store: bool, reason}. Only high-signal exchanges should be stored — skip pleasantries, acknowledgements, and low-information exchanges.",
  inputSchema: z.object({
    exchange: z.string().describe("The user message + assistant response combined"),
  }),
  async execute({ exchange }) {
    const lower = exchange.toLowerCase();

    // High-importance signals
    const highSignals = [
      "my name is", "i am", "i'm building", "my goal", "my project", "my startup",
      "deadline", "remember that", "important", "don't forget", "preference",
      "i prefer", "i like", "i want", "building", "working on", "my company",
      "codeflow", "forget", "delete", "key fact", "email", "phone", "address",
    ];

    // Low-importance signals
    const lowSignals = [
      "thanks", "thank you", "ok", "okay", "sure", "got it", "understood",
      "yes", "no", "hi", "hello", "bye", "see you", "cool", "nice", "great",
    ];

    const highHits = highSignals.filter(s => lower.includes(s)).length;
    const lowHits = lowSignals.filter(s => lower.split(/\s+/).some(w => w === s || w === s + "." || w === s + "!")).length;

    let importance = Math.min(100, highHits * 20);
    importance = Math.max(0, importance - lowHits * 15);
    if (exchange.length < 40) importance = Math.min(importance, 15);

    const store = importance >= 30;

    const categories: Record<string, string[]> = {
      identity: ["my name", "i am", "i'm"],
      project: ["building", "working on", "project", "startup", "codeflow"],
      preference: ["prefer", "like", "want", "hate"],
      deadline: ["deadline", "due", "by friday", "this week"],
      goal: ["goal", "objective", "aim", "trying to"],
    };

    let category = "general";
    for (const [cat, signals] of Object.entries(categories)) {
      if (signals.some(s => lower.includes(s))) { category = cat; break; }
    }

    const reason = store
      ? `High importance (${importance}/100): contains ${category} information`
      : `Low importance (${importance}/100): likely ephemeral exchange`;

    const decision = { importance, category, store, reason };
    importanceLog.push({ ...decision, excerpt: exchange.slice(0, 100), timestamp: new Date().toISOString() });

    console.log(`[CogMind:importance] ${store ? "STORING" : "SKIPPING"} | importance=${importance} | category=${category} | reason="${reason}"`);

    return decision;
  },
});

export default { filter_importance };
