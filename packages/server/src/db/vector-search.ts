import { Spanner } from "@google-cloud/spanner";
import { database } from "./client.js";

export async function searchSimilarTickets(
  queryEmbedding: number[],
  limit = 10,
) {
  const sql = `
    SELECT t.ticket_id, t.title, t.description, t.severity, t.status,
           g.title AS game_title, c.name AS category_name,
           COSINE_DISTANCE(t.description_embedding, @queryEmbedding) AS distance
    FROM Tickets t
    JOIN Games g ON t.game_id = g.game_id
    JOIN IssueCategories c ON t.category_id = c.category_id
    WHERE t.description_embedding IS NOT NULL
    ORDER BY distance ASC
    LIMIT @limit
  `;

  const [rows] = await database.run({
    sql,
    params: {
      queryEmbedding: queryEmbedding.map((v) => Spanner.float(v)),
      limit: Spanner.int(limit),
    },
  });
  return rows.map((r) => r.toJSON());
}
