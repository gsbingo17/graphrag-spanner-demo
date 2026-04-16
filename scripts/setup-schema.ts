import { Spanner } from "@google-cloud/spanner";
import { DDL_STATEMENTS } from "../packages/server/src/db/schema.js";

const projectId = process.env.SPANNER_PROJECT_ID!;
const instanceId = process.env.SPANNER_INSTANCE_ID!;
const databaseId = process.env.SPANNER_DATABASE_ID!;

const spanner = new Spanner({ projectId });
const instance = spanner.instance(instanceId);

async function main() {
  // Try creating the database first
  try {
    console.log(`Creating database "${databaseId}" with schema...`);
    const [database, operation] = await instance.createDatabase(databaseId, {
      schema: DDL_STATEMENTS,
    });
    await operation.promise();
    console.log(`Database "${database.id}" created with graph schema.`);
    await database.close();
  } catch (err: any) {
    if (err.code === 6) {
      // ALREADY_EXISTS — drop and recreate for a clean slate
      console.log(`Database "${databaseId}" already exists. Dropping and recreating...`);
      const existing = instance.database(databaseId);
      await existing.delete();
      console.log(`Dropped database "${databaseId}".`);
      const [database, op] = await instance.createDatabase(databaseId, {
        schema: DDL_STATEMENTS,
      });
      await op.promise();
      console.log(`Database "${database.id}" recreated with graph schema.`);
      await database.close();
    } else {
      throw err;
    }
  }
}

main().catch((err) => {
  console.error("Schema setup failed:", err);
  process.exit(1);
});
