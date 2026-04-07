import Ajv from "ajv";
import type { ValidateFunction } from "ajv";
import addFormats from "ajv-formats";
import ProcessRequestSchema from "./schemas/ProcessRequest.json";
import { AppError } from "../middleware/error.middleware";

const ajv = new Ajv({ allErrors: true });
addFormats(ajv);

/**
 * Register all application schemas with the AJV instance.
 * Must be called once before any call to validateOrThrow().
 */
export function bootstrapSchemas(): void {
  if (!ajv.getSchema("ProcessRequest")) {
    ajv.addSchema(ProcessRequestSchema, "ProcessRequest");
  }
}

/**
 * Validate `data` against the named schema.
 * Returns `unknown` — callers must cast the result to the appropriate interface.
 * Throws AppError("VALIDATION_ERROR") on failure.
 *
 * Example:
 *   const validated = validateOrThrow("ProcessRequest", req.body) as IProcessRequest;
 */
export function validateOrThrow(schemaName: string, data: unknown): unknown {
  const validate: ValidateFunction | undefined = ajv.getSchema(schemaName);

  if (!validate) {
    throw new AppError(
      "INTERNAL_SERVER_ERROR",
      `Schema not registered: ${schemaName}`,
      undefined,
      500
    );
  }

  const valid = validate(data);

  if (!valid) {
    throw new AppError(
      "VALIDATION_ERROR",
      "Request validation failed",
      { errors: (validate.errors ?? []) as unknown as Record<string, unknown>[] },
      400
    );
  }

  return data;
}
