import type { FunctionDeclaration } from "@google/genai";

export const agentTools: FunctionDeclaration[] = [
  {
    name: "query_graph",
    description: "Query the support graph to find tickets, their relationships to games, platforms, players, patches, and issue categories. Use this for traversing entity relationships.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        query_type: {
          type: "string",
          enum: [
            "tickets_by_game",
            "player_tickets",
            "patches_by_game",
            "tickets_by_category",
            "patch_rollback_impact",
            "vip_open_tickets",
            "cross_game_issues",
          ],
          description: "The type of graph query to execute",
        },
        game_title: { type: "string", description: "Game title to filter by (e.g. 'Neon Racers')" },
        platform_name: { type: "string", description: "Platform name to filter by (e.g. 'PS5')" },
        player_id: { type: "string", description: "Player ID for player-specific queries" },
        category_name: { type: "string", description: "Issue category name (e.g. 'Crash', 'Lag')" },
        patch_version: { type: "string", description: "Patch version for rollback impact analysis" },
      },
      required: ["query_type"],
    },
  },
  {
    name: "search_similar_tickets",
    description: "Search for tickets semantically similar to a description. Use this when looking for tickets with similar symptoms or descriptions.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        description: { type: "string", description: "The ticket description to search for similar ones" },
        limit: { type: "number", description: "Max results to return (default 10)" },
      },
      required: ["description"],
    },
  },
  {
    name: "get_entity_details",
    description: "Fetch full details about a specific entity by its ID. Use this to get complete information about a player, game, ticket, patch, etc.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        entity_type: {
          type: "string",
          enum: ["player", "game", "platform", "issue_category", "ticket", "resolution", "patch"],
          description: "The type of entity to fetch",
        },
        entity_id: { type: "string", description: "The ID of the entity" },
      },
      required: ["entity_type", "entity_id"],
    },
  },
  {
    name: "aggregate_stats",
    description: "Get aggregated statistics about tickets — counts, resolution rates, average response times. Supports filtering by game, platform, severity, and status.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        game_id: { type: "string", description: "Filter by game ID" },
        platform_id: { type: "string", description: "Filter by platform ID" },
        severity: { type: "string", enum: ["low", "medium", "high", "critical"], description: "Filter by severity" },
        status: { type: "string", enum: ["open", "in_progress", "resolved", "closed"], description: "Filter by status" },
      },
    },
  },
  {
    name: "resolution_effectiveness",
    description: "Compare the effectiveness of different resolutions for a given issue category. Returns resolution types with their success rates.",
    parametersJsonSchema: {
      type: "object",
      properties: {
        category_name: { type: "string", description: "Issue category to analyze (e.g. 'Lag', 'Crash')" },
      },
      required: ["category_name"],
    },
  },
];
