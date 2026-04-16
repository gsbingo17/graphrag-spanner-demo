import { GoogleGenAI, FunctionCallingConfigMode } from "@google/genai";
import type { Content, Part } from "@google/genai";
import { env } from "../env.js";
import { agentTools } from "./tools.js";
import { handleToolCall } from "./tool-handlers.js";
import type { ChatEvent } from "@gamedesk/shared";

const ai = new GoogleGenAI({
  vertexai: true,
  project: env.SPANNER_PROJECT_ID,
  location: env.GCP_LOCATION,
});

const SYSTEM_PROMPT = `You are the GameDesk Intelligence Agent — an AI assistant for a gaming company's support desk.

You have access to a knowledge graph containing:
- Players (with account tiers: free, premium, VIP)
- Support Tickets (with severity, status, sentiment)
- Games (Neon Racers, Dungeon Realms, StarForge Online, Shadow Tactics, Pixel Warriors, AeroStrike)
- Platforms (PC, PS5, Xbox Series X, Nintendo Switch, Mobile)
- Issue Categories (Crash, Lag, Matchmaking, Billing, Account Access, Gameplay Bug, Audio, Visual Glitch)
- Resolutions (workarounds, fixes, refunds, escalations with success rates)
- Patches (game updates that fix specific issue categories)

When answering questions:
1. Use the available tools to query the graph and find relevant data
2. Explain the relationships you traversed to find the answer
3. Highlight specific entities by wrapping them in brackets like [Game: Neon Racers] or [Category: Crash]
4. Provide actionable insights, not just raw data
5. If you find patterns across entities, call them out explicitly

IMPORTANT — Response formatting rules:
- **Never list raw IDs** (UUIDs, player_id, ticket_id, etc.). Users don't need them.
- **Summarize, don't enumerate.** If a query returns 50 tickets, group them by game, category, or severity and show counts — do NOT list every ticket individually.
- **Use tables or grouped bullet points** for structured data. For example, group VIP tickets by game, then show count and top severity.
- **Keep responses concise.** Aim for 3-8 bullet points or a short table, plus 1-2 sentences of insight. Never exceed ~300 words.
- **Lead with the key insight**, then provide supporting detail.
- Use markdown formatting: **bold** for emphasis, bullet lists, and tables where appropriate.

Always back your answers with data from the graph.`;

const MAX_TOOL_ROUNDS = 5;

export async function runAgent(
  userMessage: string,
  onEvent: (event: ChatEvent) => Promise<void>,
): Promise<void> {
  const contents: Content[] = [
    { role: "user", parts: [{ text: userMessage }] },
  ];

  await onEvent({ type: "thinking", data: "Analyzing your question..." });

  for (let round = 0; round < MAX_TOOL_ROUNDS; round++) {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        tools: [{ functionDeclarations: agentTools }],
        toolConfig: {
          functionCallingConfig: { mode: FunctionCallingConfigMode.AUTO },
        },
      },
    });

    const functionCalls = response.functionCalls;

    // If no function calls, we have a text response — done
    if (!functionCalls || functionCalls.length === 0) {
      const text = response.text ?? "";
      await onEvent({ type: "text", data: text });
      await onEvent({ type: "done", data: "" });
      return;
    }

    // Execute each function call
    const functionResponseParts: Part[] = [];

    for (const call of functionCalls) {
      await onEvent({
        type: "tool_call",
        data: JSON.stringify({ tool: call.name, args: call.args }),
      });

      const { result, traversedEntities } = await handleToolCall(
        call.name!,
        (call.args ?? {}) as Record<string, unknown>,
      );

      const resultStr = JSON.stringify(result);
      await onEvent({
        type: "tool_result",
        data: JSON.stringify({ tool: call.name, result: resultStr.slice(0, 200) + (resultStr.length > 200 ? "..." : "") }),
      });

      if (traversedEntities && traversedEntities.length > 0) {
        await onEvent({
          type: "graph_path",
          data: JSON.stringify({ nodeIds: traversedEntities, edgePairs: [] }),
        });
      }

      functionResponseParts.push({
        functionResponse: {
          name: call.name!,
          response: { result },
        },
      });
    }

    // Add assistant's function call + our responses to conversation
    contents.push({
      role: "model",
      parts: functionCalls.map((call) => ({ functionCall: call })),
    });
    contents.push({
      role: "user",
      parts: functionResponseParts,
    });
  }

  // If we hit max rounds, send what we have
  await onEvent({ type: "text", data: "I gathered a lot of data but ran out of analysis rounds. Here's what I found so far based on the tool results above." });
  await onEvent({ type: "done", data: "" });
}
