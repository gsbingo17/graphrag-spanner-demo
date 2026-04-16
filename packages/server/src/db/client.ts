import { Spanner } from "@google-cloud/spanner";
import { env } from "../env.js";

const spanner = new Spanner({ projectId: env.SPANNER_PROJECT_ID });
const instance = spanner.instance(env.SPANNER_INSTANCE_ID);
export const database = instance.database(env.SPANNER_DATABASE_ID);
