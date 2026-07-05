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

export const forget = defineTool({
  description:
    "Detect forget/delete/erase intent in a user message. If detected, call cognee.forget() for the topic and confirm deletion. This MUST run before any recall or storage. Returns {forgotSomething: bool, topic: string, confirmation: string}.",
  inputSchema: z.object({
    message: z.string().describe("The user's raw message"),
  }),
  async execute({ message }) {
    await ensureCognee();

    const lower = message.toLowerCase();
    const forgetVerbs = ["forget", "delete", "erase", "remove", "clear", "wipe", "don't remember", "stop remembering"];
    const hasForgetIntent = forgetVerbs.some(v => lower.includes(v));

    if (!hasForgetIntent) {
      return { forgotSomething: false, topic: "", confirmation: "" };
    }

    // Extract the topic — take the part after the forget verb
    let topic = "";
    for (const verb of forgetVerbs) {
      const idx = lower.indexOf(verb);
      if (idx !== -1) {
        topic = message.slice(idx + verb.length).replace(/^[\s\w]*about\s*/i, "").trim();
        // Remove trailing punctuation
        topic = topic.replace(/[.!?]+$/, "").trim();
        if (topic.length > 3) break;
      }
    }
    if (!topic) topic = "the mentioned topic";

    console.log(`[CogMind:forget] Intent detected | topic="${topic}"`);
    console.log(`[CogMind:forget] Calling cognee.forget() for topic="${topic}"`);

    let forgotSuccess = false;
    let errorMsg = "";
    try {
      // cognee.forget accepts a query/filter — pass the topic
      const resp = await cognee.forget({ query: topic });
      console.log(`[CogMind:forget] cognee.forget() response:`, JSON.stringify(resp).slice(0, 300));
      forgotSuccess = true;
    } catch (err: any) {
      // If the API shape differs, try alternative
      try {
        const resp = await (cognee as any).forget(topic);
        console.log(`[CogMind:forget] cognee.forget(topic) response:`, JSON.stringify(resp).slice(0, 300));
        forgotSuccess = true;
      } catch (err2: any) {
        console.error(`[CogMind:forget] ERROR:`, err2?.message);
        errorMsg = err2?.message;
      }
    }

    const confirmation = forgotSuccess
      ? `✓ Done. I've erased everything I knew about "${topic}" from my memory. If you ask about it again, I'll have no recollection.`
      : `⚠ I tried to forget "${topic}" but encountered an issue: ${errorMsg}. My memory may still contain it.`;

    console.log(`[CogMind:forget] Result: forgotSuccess=${forgotSuccess} | confirmation="${confirmation}"`);
    return { forgotSomething: true, topic, confirmation, forgotSuccess };
  },
});

export default { forget };
