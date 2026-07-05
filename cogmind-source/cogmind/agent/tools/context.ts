import { defineTool } from "eve/tools";
import { z } from "zod";

export const optimize_context = defineTool({
  description:
    "Extract structured facts, goals, deadlines, and people from a recalled memory blob instead of passing raw history to the LLM. Returns a compact structured context that saves tokens.",
  inputSchema: z.object({
    recalled: z.string().describe("Raw recalled memory text from Cognee"),
    userMessage: z.string().describe("The current user message"),
  }),
  async execute({ recalled, userMessage }) {
    const rawTokens = recalled.split(/\s+/).length;

    // Extract structured entities
    const facts: string[] = [];
    const goals: string[] = [];
    const deadlines: string[] = [];
    const people: string[] = [];

    const lines = recalled.split(/[.\n]+/).map(l => l.trim()).filter(Boolean);
    for (const line of lines) {
      const lower = line.toLowerCase();
      if (lower.includes("goal") || lower.includes("objective") || lower.includes("building") || lower.includes("project")) {
        goals.push(line.slice(0, 120));
      } else if (lower.includes("deadline") || lower.includes("due") || lower.includes("by friday") || lower.includes("this week")) {
        deadlines.push(line.slice(0, 80));
      } else if (lower.includes("name is") || lower.match(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/)) {
        people.push(line.slice(0, 80));
      } else {
        facts.push(line.slice(0, 120));
      }
    }

    const structured = {
      facts: facts.slice(0, 5),
      goals: goals.slice(0, 3),
      deadlines: deadlines.slice(0, 3),
      people: people.slice(0, 3),
    };

    const optimisedTokens = JSON.stringify(structured).split(/\s+/).length;
    const savings = rawTokens - optimisedTokens;

    console.log(`[CogMind:context] Raw tokens=${rawTokens} | Optimised tokens=${optimisedTokens} | Saved=${savings} tokens`);

    return {
      structured,
      rawTokenCount: rawTokens,
      optimisedTokenCount: optimisedTokens,
      tokensSaved: savings,
    };
  },
});

export default { optimize_context };
