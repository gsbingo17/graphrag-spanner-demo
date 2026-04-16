import { Hono } from "hono";
import { streamSSE } from "hono/streaming";
import { runAgent } from "../agent/orchestrator.js";

export const chatRoutes = new Hono();

chatRoutes.post("/chat", async (c) => {
  const { message } = await c.req.json<{ message: string }>();

  if (!message || typeof message !== "string") {
    return c.json({ error: "message is required" }, 400);
  }

  return streamSSE(c, async (stream) => {
    try {
      await runAgent(message, async (event) => {
        await stream.writeSSE({
          event: event.type,
          data: event.data,
          id: String(Date.now()),
        });
      });
    } catch (err) {
      console.error("Agent error:", err);
      await stream.writeSSE({
        event: "error",
        data: err instanceof Error ? err.message : String(err),
        id: String(Date.now()),
      });
    }
  });
});
