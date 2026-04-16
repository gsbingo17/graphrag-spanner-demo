import { Spanner } from "@google-cloud/spanner";
import { GoogleGenAI } from "@google/genai";

const projectId = process.env.SPANNER_PROJECT_ID!;
const instanceId = process.env.SPANNER_INSTANCE_ID!;
const databaseId = process.env.SPANNER_DATABASE_ID!;
const location = process.env.GCP_LOCATION ?? "us-central1";

const spanner = new Spanner({ projectId });
const database = spanner.instance(instanceId).database(databaseId);

const ai = new GoogleGenAI({
  vertexai: true,
  project: projectId,
  location,
});

async function getEmbedding(text: string): Promise<number[]> {
  const response = await ai.models.embedContent({
    model: "text-embedding-004",
    contents: text,
  });
  return response.embeddings?.[0]?.values ?? [];
}

async function main() {
  // Read all tickets without embeddings
  const [rows] = await database.run(
    "SELECT ticket_id, title, description FROM Tickets WHERE description_embedding IS NULL"
  );

  const tickets = rows.map((r) => r.toJSON() as { ticket_id: string; title: string; description: string });
  console.log(`Found ${tickets.length} tickets without embeddings.\n`);

  if (tickets.length === 0) {
    console.log("Nothing to do.");
    await database.close();
    return;
  }

  const BATCH_SIZE = 20;
  let done = 0;

  for (let i = 0; i < tickets.length; i += BATCH_SIZE) {
    const batch = tickets.slice(i, i + BATCH_SIZE);

    // Generate embeddings concurrently within each batch
    const embeddings = await Promise.all(
      batch.map((t) => getEmbedding(`${t.title}. ${t.description}`))
    );

    // Update Spanner in a transaction
    await database.runTransactionAsync(async (txn) => {
      for (let j = 0; j < batch.length; j++) {
        const embedding = embeddings[j];
        if (embedding.length === 0) continue;

        await txn.runUpdate({
          sql: "UPDATE Tickets SET description_embedding = @emb WHERE ticket_id = @id",
          params: {
            emb: embedding.map((v) => Spanner.float(v)),
            id: batch[j].ticket_id,
          },
        });
      }
      await txn.commit();
    });

    done += batch.length;
    console.log(`Progress: ${done}/${tickets.length} tickets embedded`);
  }

  console.log("\nBackfill complete!");
  await database.close();
}

main().catch((err) => {
  console.error("Backfill failed:", err);
  process.exit(1);
});
