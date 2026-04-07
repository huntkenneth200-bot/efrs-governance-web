import { Request, Response, NextFunction } from "express";
import { config } from "../config/env";
import { AppError } from "./error.middleware";
import { log } from "./logger.middleware";

/**
 * Auth middleware — validates X-Tenant-Key header against TENANT_KEY_SECRET.
 *
 * Chain behaviour:
 *   Missing header  → 401 AUTH_MISSING
 *   Invalid key     → 403 AUTH_INVALID
 *   Valid key       → next()
 */
export function authMiddleware(req: Request, _res: Response, next: NextFunction): void {
  const rawKey = req.headers["x-tenant-key"];
  const tenantKey = Array.isArray(rawKey) ? rawKey[0] : rawKey;

  if (!tenantKey) {
    next(
      new AppError(
        "AUTH_MISSING",
        "Authentication header X-Tenant-Key is required",
        undefined,
        401
      )
    );
    return;
  }

  if (tenantKey !== config.TENANT_KEY_SECRET) {
    next(
      new AppError(
        "AUTH_INVALID",
        "Invalid tenant key",
        undefined,
        403
      )
    );
    return;
  }

  const tenantId =
    typeof req.body?.tenantId === "string" ? req.body.tenantId : "unknown";

  log("DEBUG", `Auth verified for tenant: ${tenantId}`);

  next();
}
