import { Request, Response, NextFunction } from "express";
import { IApiErrorResponse, ApiErrorCode } from "../contracts/IApiResponse";
import { log } from "./logger.middleware";

/**
 * Application error class. All modules throw this to signal structured failures.
 * The errorMiddleware catches it and maps to the canonical error envelope.
 */
export class AppError extends Error {
  constructor(
    public readonly code: ApiErrorCode,
    message: string,
    public readonly details?: Record<string, unknown>,
    public readonly httpStatus: number = 500
  ) {
    super(message);
    this.name = "AppError";
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

const HTTP_STATUS_MAP: Record<ApiErrorCode, number> = {
  VALIDATION_ERROR: 400,
  AUTH_MISSING: 401,
  AUTH_INVALID: 403,
  QUEUE_ERROR: 502,
  INTERNAL_SERVER_ERROR: 500,
};

/**
 * Error handler middleware — must be the LAST middleware registered.
 * Catches all errors thrown or passed via next(err) and formats the
 * canonical error envelope.
 */
export function errorMiddleware(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const correlationId = req.correlationId ?? "unknown";

  if (err instanceof AppError) {
    log("WARN", `Error ${err.code} (cid: ${correlationId}): ${err.message}`);

    const body: IApiErrorResponse = {
      error: {
        code: err.code,
        message: err.message,
        details: err.details,
      },
    };

    res.status(HTTP_STATUS_MAP[err.code]).json(body);
    return;
  }

  // Unknown / unhandled error
  log("ERROR", `Unhandled error (cid: ${correlationId}): ${String(err)}`);

  const body: IApiErrorResponse = {
    error: {
      code: "INTERNAL_SERVER_ERROR",
      message: "An unexpected error occurred",
    },
  };

  res.status(500).json(body);
}
