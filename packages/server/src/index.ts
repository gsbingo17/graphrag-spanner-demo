import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { chatRoutes } from "./routes/chat.js";
import { dataRoutes } from "./routes/data.js";
import { env } from "./env.js";

const app = new Hono();

app.use("/*", cors({ origin: "http://localhost:5173" }));

app.route("/api", chatRoutes);
app.route("/api", dataRoutes);

app.get("/health", (c) => c.json({ status: "ok" }));

console.log(`Server starting on port ${env.PORT}...`);
serve({ fetch: app.fetch, port: env.PORT });
console.log(`Server running at http://localhost:${env.PORT}`);
