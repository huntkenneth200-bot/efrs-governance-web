export interface IProcessRequest {
  documentId: string;
  tenantId: string;
  eventType: string;
  occurredAt: string; // ISO-8601 string required by Worker
  payload: Record<string, unknown>;
}
