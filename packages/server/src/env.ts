function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required env var: ${name}`);
  return value;
}

export const env = {
  SPANNER_PROJECT_ID: requireEnv("SPANNER_PROJECT_ID"),
  SPANNER_INSTANCE_ID: requireEnv("SPANNER_INSTANCE_ID"),
  SPANNER_DATABASE_ID: requireEnv("SPANNER_DATABASE_ID"),
  GCP_LOCATION: process.env.GCP_LOCATION ?? "us-central1",
  PORT: parseInt(process.env.PORT ?? "3001", 10),
};
