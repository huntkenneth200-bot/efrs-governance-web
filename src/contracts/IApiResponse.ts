export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "AUTH_MISSING"
  | "AUTH_INVALID"
  | "QUEUE_ERROR"
  | "INTERNAL_SERVER_ERROR";

export interface IApiSuccessResponse {
  status: "ACCEPTED";
  documentId: string;
  tenantId: string;
  version: number; // For DGE sequencing tracking
}

export interface IApiErrorResponse {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: Record<string, unknown>;
  };
}
