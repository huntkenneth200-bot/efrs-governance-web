import { Request, Response, NextFunction } from "express";
import { randomUUID } from "crypto";
import { config } from "../config/env";

// Augment Express Request to carry correlationId through the pipeline
declare global {
  namespace Express {
    interface Request {
      correlationId: string;
    }
  }
}

const LOG_LEVEL_ORDER: Record<string, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

/**
 * Structured log emitter. Respects LOG_LEVEL from env.
 */
export function log(level: "DEBUG" | "INFO" | "WARN" | "ERROR", message: string): void {
  const configuredLevel = (config.LOG_LEVEL ?? "info").toLowerCase();
  const messageLevel = level.toLowerCase();

  const configuredOrder = LOG_LEVEL_ORDER[configuredLevel] ?? 1;
  const messageOrder = LOG_LEVEL_ORDER[messageLevel] ?? 1;

  if (messageOrder < configuredOrder) return;

  const entry = JSON.stringify({
    level,
    message,
    timestamp: new Date().toISOString(),
  });

  process.stdout.write(entry + "\n");
}

/**
 * Logger middleware — must be first in the chain.
 * Assigns a correlationId to every request and logs ingress/egress.
 */
export function loggerMiddleware(req: Request, res: Response, next: NextFunction): void {
  req.correlationId = randomUUID();

  log("INFO", `--> ${req.method} ${req.path} (cid: ${req.correlationId})`);

  const startTime = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - startTime;
    log("INFO", `<-- ${res.statusCode} (cid: ${req.correlationId}, ${duration}ms)`);
  });

  next();
}
