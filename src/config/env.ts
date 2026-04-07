export const config = {
  PORT: Number(process.env.PORT ?? "3000"),
  NODE_ENV: process.env.NODE_ENV ?? "production",
  LOG_LEVEL: process.env.LOG_LEVEL ?? "info",
  QUEUE_NAME: process.env.QUEUE_NAME ?? "document-events",
  TENANT_KEY_SECRET: process.env.TENANT_KEY_SECRET ?? "",
} as const;
