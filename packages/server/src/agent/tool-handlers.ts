import {
  queryTicketsByGameAndPlatform,
  queryPlayerTicketPath,
  queryPatchesByGame,
  queryTicketsByCategory,
  queryImpactOfPatchRollback,
  queryVipOpenTickets,
  queryCrossGameIssues,
  queryResolutionEffectiveness,
  getEntityDetails,
  aggregateStats,
} from "../db/graph-queries.js";
import { searchSimilarTickets } from "../db/vector-search.js";
import { database } from "../db/client.js";
import { GoogleGenAI } from "@google/genai";
import { env } from "../env.js";

const ai = new GoogleGenAI({
  vertexai: true,
  project: env.SPANNER_PROJECT_ID,
  location: env.GCP_LOCATION,
});

async function resolveNodeIds(args: Record<string, unknown>): Promise<string[]> {
  const ids: string[] = [];
  if (args.game_title) {
    const [rows] = await database.run({
      sql: "SELECT game_id FROM Games WHERE title = @t",
      params: { t: args.game_title as string },
    });
    if (rows.length) ids.push(rows[0].toJSON().game_id);
  }
  if (args.category_name) {
    const [rows] = await database.run({
      sql: "SELECT category_id FROM IssueCategories WHERE name = @n",
      params: { n: args.category_name as string },
    });
    if (rows.length) ids.push(rows[0].toJSON().category_id);
  }
  if (args.platform_name) {
    const [rows] = await database.run({
      sql: "SELECT platform_id FROM Platforms WHERE name = @n",
      params: { n: args.platform_name as string },
    });
    if (rows.length) ids.push(rows[0].toJSON().platform_id);
  }
  if (args.patch_version && args.game_title) {
    const [rows] = await database.run({
      sql: `SELECT p.patch_id FROM Patches p JOIN Games g ON p.game_id = g.game_id
            WHERE g.title = @t AND STARTS_WITH(p.version, @v)`,
      params: { t: args.game_title as string, v: args.patch_version as string },
    });
    for (const r of rows) ids.push(r.toJSON().patch_id);
  }
  return ids;
}

const TABLE_MAP: Record<string, { table: string; idCol: string }> = {
  player: { table: "Players", idCol: "player_id" },
  game: { table: "Games", idCol: "game_id" },
  platform: { table: "Platforms", idCol: "platform_id" },
  issue_category: { table: "IssueCategories", idCol: "category_id" },
  ticket: { table: "Tickets", idCol: "ticket_id" },
  resolution: { table: "Resolutions", idCol: "resolution_id" },
  patch: { table: "Patches", idCol: "patch_id" },
};

async function getEmbedding(text: string): Promise<number[]> {
  const response = await ai.models.embedContent({
    model: "text-embedding-004",
    contents: text,
  });
  return response.embeddings?.[0]?.values ?? [];
}

export async function handleToolCall(
  name: string,
  args: Record<string, unknown>,
): Promise<{ result: unknown; traversedEntities?: string[] }> {
  switch (name) {
    case "query_graph": {
      const queryType = args.query_type as string;
      let result: unknown;

      switch (queryType) {
        case "tickets_by_game":
          result = await queryTicketsByGameAndPlatform(
            args.game_title as string,
            args.platform_name as string | undefined,
          );
          break;
        case "player_tickets":
          result = await queryPlayerTicketPath(args.player_id as string);
          break;
        case "patches_by_game":
          result = await queryPatchesByGame(args.game_title as string);
          break;
        case "tickets_by_category":
          result = await queryTicketsByCategory(args.category_name as string);
          break;
        case "patch_rollback_impact":
          result = await queryImpactOfPatchRollback(
            args.game_title as string,
            args.patch_version as string,
          );
          break;
        case "vip_open_tickets":
          result = await queryVipOpenTickets();
          break;
        case "cross_game_issues":
          result = await queryCrossGameIssues();
          break;
        default:
          result = { error: `Unknown query_type: ${queryType}` };
      }
      const traversedEntities = await resolveNodeIds(args);
      return { result, traversedEntities };
    }

    case "search_similar_tickets": {
      const embedding = await getEmbedding(args.description as string);
      const result = await searchSimilarTickets(embedding, (args.limit as number) ?? 10);
      return { result };
    }

    case "get_entity_details": {
      const mapping = TABLE_MAP[args.entity_type as string];
      if (!mapping) return { result: { error: `Unknown entity type: ${args.entity_type}` } };
      const result = await getEntityDetails(mapping.table, mapping.idCol, args.entity_id as string);
      return { result };
    }

    case "aggregate_stats": {
      const result = await aggregateStats({
        gameId: args.game_id as string | undefined,
        platformId: args.platform_id as string | undefined,
        severity: args.severity as string | undefined,
        status: args.status as string | undefined,
      });
      return { result };
    }

    case "resolution_effectiveness": {
      const result = await queryResolutionEffectiveness(args.category_name as string);
      const traversedEntities = await resolveNodeIds(args);
      return { result, traversedEntities };
    }

    default:
      return { result: { error: `Unknown tool: ${name}` } };
  }
}
