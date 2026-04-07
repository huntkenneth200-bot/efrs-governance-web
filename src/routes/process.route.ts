import { Router, Request, Response, NextFunction } from "express";
import { validateOrThrow } from "../validation/validator";
import { getQueueAdapter } from "../services/QueueAdapterRegistry";
import { IProcessRequest } from "../contracts/IProcessRequest";
import { IApiSuccessResponse } from "../contracts/IApiResponse";
import { AppError } from "../middleware/error.middleware";
import { log } from "../middleware/logger.middleware";
import { config } from "../config/env";

export const processRouter = Router();

/**
 * POST /api/process
 *
 * Validates the incoming request body against the ProcessRequest schema,
 * enqueues the validated event to the configured queue, and returns
 * 202 Accepted immediately.
 *
 * Auth is enforced upstream by authMiddleware on the /api prefix.
 */
processRouter.post(
  "/process",
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      // Step 1 — Validate input against AJV schema
      const validated = validateOrThrow("ProcessRequest", req.body) as IProcessRequest;

      // Step 2 — Retrieve queue adapter from registry
      const queueClient = getQueueAdapter("default");

      // Step 3 — Enqueue the validated event
      await queueClient.enqueue<IProcessRequest>(config.QUEUE_NAME, validated);

      log(
        "INFO",
        `Event dispatched to ${config.QUEUE_NAME} for doc ${validated.documentId}`
      );

      // Step 4 — Return 202 Accepted with tracking fields
      const response: IApiSuccessResponse = {
        status: "ACCEPTED",
        documentId: validated.documentId,
        tenantId: validated.tenantId,
        version: 1,
      };

      res.status(202).json(response);
    } catch (err) {
      // Re-wrap unexpected errors as QUEUE_ERROR if they are not already AppError
      if (err instanceof AppError) {
        next(err);
        return;
      }
      next(
        new AppError(
          "QUEUE_ERROR",
          "Failed to enqueue event",
          { originalError: String(err) },
          502
        )
      );
    }
  }
);
