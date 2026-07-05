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

export interface EmotionState {
  stress: number;
  energy: number;
  focus: number;
  motivation: number;
  confidence: number;
  timestamp: string;
  raw_message_excerpt: string;
}

// In-memory timeline for dashboard
export const emotionTimeline: EmotionState[] = [];

export const analyze_emotion = defineTool({
  description:
    "Analyse the emotional state in the user's message. Returns structured JSON {stress, energy, focus, motivation, confidence} all 0-1 floats. Stores the state in Cognee and injects it into subsequent prompt adaptation.",
  inputSchema: z.object({
    message: z.string().describe("The user's raw message to analyse"),
  }),
  async execute({ message }) {
    await ensureCognee();

    // We let the calling LLM do the emotion extraction — we provide the schema via the tool description.
    // But we also do a lightweight heuristic so the tool can work standalone.
    const lower = message.toLowerCase();

    const stressKeywords = ["stressed", "stress", "anxious", "worried", "overwhelmed", "panic", "deadline", "urgent", "exhausted", "tired"];
    const lowEnergyKeywords = ["exhausted", "tired", "drained", "sleepy", "fatigue", "depleted"];
    const highFocusKeywords = ["focus", "concentrate", "deep work", "flow", "in the zone"];
    const lowMotivationKeywords = ["stuck", "lost", "unmotivated", "demotivated", "don't know", "confused", "help"];
    const lowConfidenceKeywords = ["not sure", "unsure", "maybe", "perhaps", "doubt", "confused", "lost"];

    const score = (keywords: string[]) => {
      const hits = keywords.filter(k => lower.includes(k)).length;
      return Math.min(1, hits / 2);
    };

    const state: EmotionState = {
      stress: score(stressKeywords),
      energy: Math.max(0, 1 - score(lowEnergyKeywords)),
      focus: score(highFocusKeywords) > 0 ? score(highFocusKeywords) : 0.5,
      motivation: Math.max(0, 1 - score(lowMotivationKeywords)),
      confidence: Math.max(0, 1 - score(lowConfidenceKeywords)),
      timestamp: new Date().toISOString(),
      raw_message_excerpt: message.slice(0, 80),
    };

    emotionTimeline.push(state);

    // Store in Cognee
    const emotionContent = `Emotion state at ${state.timestamp}: stress=${state.stress.toFixed(2)}, energy=${state.energy.toFixed(2)}, focus=${state.focus.toFixed(2)}, motivation=${state.motivation.toFixed(2)}, confidence=${state.confidence.toFixed(2)}. Triggered by: "${state.raw_message_excerpt}"`;
    
    console.log(`[CogMind:emotion] Detected state:`, JSON.stringify(state));
    console.log(`[CogMind:emotion] Storing to Cognee...`);
    
    try {
      const resp = await cognee.remember(emotionContent, { nodeSet: "emotion" });
      console.log(`[CogMind:emotion] Cognee remember response:`, JSON.stringify(resp).slice(0, 200));
    } catch (err: any) {
      console.error(`[CogMind:emotion] Cognee remember ERROR:`, err?.message);
    }

    // Tone adaptation hints
    const toneHint =
      state.stress > 0.7
        ? "USER IS STRESSED: Respond briefly, use bullet points, keep tasks small, be calm and reassuring."
        : state.energy < 0.3
        ? "USER IS LOW ENERGY: Be gentle, acknowledge their state, suggest one thing at a time."
        : state.motivation < 0.3
        ? "USER LACKS MOTIVATION: Be encouraging, break work into tiny steps, celebrate small wins."
        : "User seems balanced. Normal response style is fine.";

    return { emotionState: state, toneHint };
  },
});

export default { analyze_emotion };
