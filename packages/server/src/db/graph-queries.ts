import { Spanner } from "@google-cloud/spanner";
import { database } from "./client.js";

export async function queryTicketsByGameAndPlatform(
  gameTitle: string,
  platformName?: string,
  limit = 50,
) {
  let sql = `
    GRAPH SupportGraph
    MATCH (t:Tickets)-[tg:TicketGame]->(g:Games)
    WHERE g.title = @gameTitle
  `;
  const params: Record<string, string> = { gameTitle };

  if (platformName) {
    sql += `
    MATCH (t)-[tp:TicketPlatform]->(p:Platforms)
    WHERE p.name = @platformName
    `;
    params.platformName = platformName;
  }

  sql += `
    MATCH (t)-[tc:TicketCategory]->(c:IssueCategories)
    RETURN t.ticket_id, t.title, t.severity, t.status, t.created_at,
           g.title AS game_title, c.name AS category_name
    ORDER BY t.created_at DESC
    LIMIT @limit
  `;

  const [rows] = await database.run({ sql, params: { ...params, limit: Spanner.int(limit) } });
  return rows.map((r) => r.toJSON());
}

export async function queryPlayerTicketPath(playerId: string) {
  const sql = `
    GRAPH SupportGraph
    MATCH (p:Players)-[tp:TicketPlayer]-(t:Tickets)-[tg:TicketGame]->(g:Games),
          (t)-[tc:TicketCategory]->(c:IssueCategories)
    WHERE p.player_id = @playerId
    RETURN p.username, t.ticket_id, t.title, t.severity, t.status,
           g.title AS game_title, c.name AS category_name
    ORDER BY t.created_at DESC
  `;
  const [rows] = await database.run({ sql, params: { playerId } });
  return rows.map((r) => r.toJSON());
}

export async function queryPatchesByGame(gameTitle: string) {
  const sql = `
    GRAPH SupportGraph
    MATCH (patch:Patches)-[pg:PatchGame]->(g:Games)
    WHERE g.title = @gameTitle
    OPTIONAL MATCH (patch)-[pf:PatchFixes]->(c:IssueCategories)
    RETURN patch.patch_id, patch.version, patch.release_date, patch.changelog,
           g.title AS game_title, c.name AS fixes_category
    ORDER BY patch.release_date DESC
  `;
  const [rows] = await database.run({ sql, params: { gameTitle } });
  return rows.map((r) => r.toJSON());
}

export async function queryTicketsByCategory(categoryName: string, limit = 50) {
  const sql = `
    GRAPH SupportGraph
    MATCH (t:Tickets)-[tc:TicketCategory]->(c:IssueCategories),
          (t)-[tg:TicketGame]->(g:Games),
          (t)-[tp:TicketPlatform]->(p:Platforms)
    WHERE c.name = @categoryName
    RETURN t.ticket_id, t.title, t.severity, t.status, t.created_at,
           g.title AS game_title, p.name AS platform_name
    ORDER BY t.created_at DESC
    LIMIT @limit
  `;
  const [rows] = await database.run({ sql, params: { categoryName, limit: Spanner.int(limit) } });
  return rows.map((r) => r.toJSON());
}

export async function queryImpactOfPatchRollback(gameTitle: string, patchVersion: string) {
  const sql = `
    GRAPH SupportGraph
    MATCH (patch:Patches)-[pg:PatchGame]->(g:Games),
          (patch)-[pf:PatchFixes]->(c:IssueCategories),
          (t:Tickets)-[tc:TicketCategory]->(c),
          (t)-[tp:TicketPlayer]->(player:Players)
    WHERE g.title = @gameTitle AND STARTS_WITH(patch.version, @patchVersion)
    RETURN DISTINCT player.player_id, player.username, player.account_tier,
           t.ticket_id, t.title, c.name AS category_name
  `;
  const [rows] = await database.run({ sql, params: { gameTitle, patchVersion } });
  return rows.map((r) => r.toJSON());
}

export async function queryVipOpenTickets() {
  const sql = `
    GRAPH SupportGraph
    MATCH (p:Players)-[tp:TicketPlayer]-(t:Tickets)-[tg:TicketGame]->(g:Games)
    WHERE p.account_tier = 'VIP' AND t.status = 'open'
    RETURN p.player_id, p.username, t.ticket_id, t.title, t.severity,
           g.title AS game_title
    ORDER BY t.severity DESC, t.created_at ASC
  `;
  const [rows] = await database.run(sql);
  return rows.map((r) => r.toJSON());
}

export async function queryResolutionEffectiveness(categoryName: string) {
  const sql = `
    SELECT r.type, r.description, r.success_rate,
           COUNT(t.ticket_id) AS times_used
    FROM Resolutions r
    JOIN Tickets t ON t.resolution_id = r.resolution_id
    JOIN IssueCategories c ON t.category_id = c.category_id
    WHERE c.name = @categoryName
    GROUP BY r.resolution_id, r.type, r.description, r.success_rate
    ORDER BY r.success_rate DESC
  `;
  const [rows] = await database.run({ sql, params: { categoryName } });
  return rows.map((r) => r.toJSON());
}

export async function queryCrossGameIssues() {
  const sql = `
    SELECT c.name AS category_name, g.title AS game_title, p.name AS platform_name,
           COUNT(t.ticket_id) AS ticket_count
    FROM Tickets t
    JOIN IssueCategories c ON t.category_id = c.category_id
    JOIN Games g ON t.game_id = g.game_id
    JOIN Platforms p ON t.platform_id = p.platform_id
    WHERE t.status IN ('open', 'in_progress')
    GROUP BY c.name, g.title, p.name
    HAVING COUNT(t.ticket_id) >= 3
    ORDER BY ticket_count DESC
  `;
  const [rows] = await database.run(sql);
  return rows.map((r) => r.toJSON());
}

export async function getEntityDetails(table: string, idColumn: string, id: string) {
  const sql = `SELECT * FROM ${table} WHERE ${idColumn} = @id`;
  const [rows] = await database.run({ sql, params: { id } });
  return rows.length > 0 ? rows[0].toJSON() : null;
}

export async function aggregateStats(filters?: {
  gameId?: string;
  platformId?: string;
  severity?: string;
  status?: string;
}) {
  let where = "WHERE 1=1";
  const params: Record<string, string> = {};

  if (filters?.gameId) { where += " AND t.game_id = @gameId"; params.gameId = filters.gameId; }
  if (filters?.platformId) { where += " AND t.platform_id = @platformId"; params.platformId = filters.platformId; }
  if (filters?.severity) { where += " AND t.severity = @severity"; params.severity = filters.severity; }
  if (filters?.status) { where += " AND t.status = @status"; params.status = filters.status; }

  const sql = `
    SELECT
      COUNT(*) AS total_tickets,
      COUNTIF(t.severity = 'critical') AS critical_tickets,
      COUNTIF(t.status IN ('resolved', 'closed')) / COUNT(*) AS resolution_rate,
      AVG(IF(t.resolved_at IS NOT NULL,
        TIMESTAMP_DIFF(t.resolved_at, t.created_at, HOUR), NULL)) AS avg_response_hours
    FROM Tickets t
    ${where}
  `;
  const [rows] = await database.run({ sql, params });
  return rows[0]?.toJSON() ?? {};
}

// ── Full graph data for visualization ──

export async function getAllGraphData() {
  const [games] = await database.run("SELECT game_id, title FROM Games");
  const [platforms] = await database.run("SELECT platform_id, name FROM Platforms");
  const [categories] = await database.run("SELECT category_id, name FROM IssueCategories");
  const [patches] = await database.run("SELECT patch_id, version, game_id FROM Patches");
  const [gamePlatforms] = await database.run("SELECT game_id, platform_id FROM GamePlatforms");
  const [patchFixes] = await database.run("SELECT patch_id, category_id FROM PatchFixes");

  // Ticket summaries (aggregated, not individual — too many for viz)
  const [ticketGroups] = await database.run(`
    SELECT game_id, category_id, platform_id, COUNT(*) as count, status
    FROM Tickets
    GROUP BY game_id, category_id, platform_id, status
  `);

  return {
    games: games.map((r) => r.toJSON()),
    platforms: platforms.map((r) => r.toJSON()),
    categories: categories.map((r) => r.toJSON()),
    patches: patches.map((r) => r.toJSON()),
    gamePlatforms: gamePlatforms.map((r) => r.toJSON()),
    patchFixes: patchFixes.map((r) => r.toJSON()),
    ticketGroups: ticketGroups.map((r) => r.toJSON()),
  };
}
