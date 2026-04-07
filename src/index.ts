import express from "express";
import { bootstrapSchemas } from "./validation/validator";
import {
  initializeQueueRegistry,
  getQueueAdapter,
} from "./services/QueueAdapterRegistry";
import { loggerMiddleware, log } from "./middleware/logger.middleware";
import { authMiddleware } from "./middleware/auth.middleware";
import { errorMiddleware } from "./middleware/error.middleware";
import { processRouter } from "./routes/process.route";
import { config } from "./config/env";

async function bootstrap(): Promise<void> {
  // ─── Invariant: schema bootstrap must complete before any validation ─────────
  bootstrapSchemas();
  log("INFO", "Schemas bootstrapped");

  // ─── Invariant: queue registry must be ready before app.listen() ─────────────
  await initializeQueueRegistry();
  log("INFO", "Queue registry initialized");

  const app = express();

  // ─── Middleware chain (order is deterministic and fixed) ─────────────────────
  // 1. Logger — assigns correlationId, logs ingress/egress
  app.use(loggerMiddleware);

  // 2. Body parser — must run before auth so tenantId is available for logging
  app.use(express.json());

  // ─── Public routes (no auth) ─────────────────────────────────────────────────
  app.get("/health", (_req, res) => {
    res.status(200).json({ ok: true, data: { status: "ok" } });
  });

  app.get("/ready", (_req, res) => {
    try {
      getQueueAdapter("default"); // throws if registry not initialized
      res.status(200).json({ ok: true, data: { status: "ready" } });
    } catch {
      res.status(503).json({ ok: false, data: { status: "not_ready" } });
    }
  });

  // ─── Protected routes (/api) ─────────────────────────────────────────────────
  // 3. Auth middleware — validates X-Tenant-Key header
  app.use("/api", authMiddleware);

  // 4. Route handlers — business logic
  app.use("/api", processRouter);

  // ─── Error handler — must be last ────────────────────────────────────────────
  app.use(errorMiddleware);

  // ─── Listen ──────────────────────────────────────────────────────────────────
  app.listen(config.PORT, () => {
    log(
      "INFO",
      `EFRS Governance Web Service listening on port ${config.PORT} [${config.NODE_ENV}]`
    );
  });
}

bootstrap().catch((err: unknown) => {
  process.stderr.write(`[FATAL] Bootstrap failed: ${String(err)}\n`);
  process.exit(1);
});
