import { defineTool } from "eve/tools";
import { z } from "zod";

export const guard_confidence = defineTool({
  description:
    "Score the confidence of the recalled evidence against the question being asked (0-1). If confidence < 0.4, the system must respond with an honest disclaimer instead of fabricating. Surface the confidence score in the response.",
  inputSchema: z.object({
    question: z.string().describe("The user's question"),
    recalled: z.string().describe("The recalled memory evidence (empty string if nothing recalled)"),
  }),
  async execute({ question, recalled }) {
    const questionWords = question.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const recalledLower = recalled.toLowerCase();

    // Simple semantic overlap scoring
    const overlapping = questionWords.filter(w => recalledLower.includes(w));
    const coverageRatio = questionWords.length > 0 ? overlapping.length / questionWords.length : 0;

    // Penalise empty recall heavily
    let confidence = recalled.trim().length === 0 ? 0.05 : coverageRatio;

    // Boost if recalled is substantial
    if (recalled.length > 200) confidence = Math.min(1, confidence + 0.2);
    if (recalled.length > 500) confidence = Math.min(1, confidence + 0.15);

    confidence = parseFloat(confidence.toFixed(2));

    const shouldDisclaim = confidence < 0.4;
    const disclaimer = shouldDisclaim
      ? `⚠ Low memory confidence (${confidence}): I couldn't verify this from memory. I'll answer based on general knowledge, but I may be wrong — please double-check important details.`
      : "";

    console.log(`[CogMind:guard] question="${question.slice(0, 60)}" | confidence=${confidence} | disclaim=${shouldDisclaim}`);

    return { confidence, shouldDisclaim, disclaimer };
  },
});

export default { guard_confidence };
