import { Hono } from "hono";
import { getAllGraphData, aggregateStats } from "../db/graph-queries.js";

export const dataRoutes = new Hono();

dataRoutes.get("/graph", async (c) => {
  const data = await getAllGraphData();
  return c.json(data);
});

dataRoutes.get("/stats", async (c) => {
  const gameId = c.req.query("gameId") ?? undefined;
  const platformId = c.req.query("platformId") ?? undefined;
  const severity = c.req.query("severity") ?? undefined;
  const status = c.req.query("status") ?? undefined;

  const stats = await aggregateStats({ gameId, platformId, severity, status });
  return c.json(stats);
});
