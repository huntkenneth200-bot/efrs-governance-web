# EFRS Governance Web Service

HTTP ingress layer for the EFRS Governance Suite. Validates incoming requests
and enqueues governance events for processing by the Governance Worker.

---

## Folder Structure

```
efrs-governance-web/
├── src/
│   ├── contracts/            # TypeScript interfaces
│   │   ├── IProcessRequest.ts
│   │   └── IApiResponse.ts
│   ├── validation/
│   │   ├── validator.ts      # AJV bootstrap and validateOrThrow
│   │   └── schemas/
│   │       └── ProcessRequest.json
│   ├── middleware/
│   │   ├── logger.middleware.ts
│   │   ├── auth.middleware.ts
│   │   └── error.middleware.ts
│   ├── routes/
│   │   └── process.route.ts
│   ├── services/
│   │   └── QueueAdapterRegistry.ts
│   ├── config/
│   │   └── env.ts
│   └── index.ts
├── render.yaml
├── tsconfig.json
└── package.json
```

---

## Endpoints

| Method | Path          | Auth Required | Description                     | Status |
|--------|---------------|---------------|----------------------------------|--------|
| POST   | /api/process  | Yes           | Validate and enqueue event       | 202    |
| GET    | /health       | No            | Liveness check                   | 200    |
| GET    | /ready        | No            | Readiness check (registry state) | 200    |

---

## Environment Variables

| Key               | Required | Default         | Description                        |
|-------------------|----------|-----------------|------------------------------------|
| PORT              | Yes      | 3000            | HTTP listen port                   |
| NODE_ENV          | Yes      | production      | Runtime environment                |
| LOG_LEVEL         | No       | info            | Minimum log level (debug/info/warn/error) |
| QUEUE_NAME        | No       | document-events | Target queue for enqueued events   |
| TENANT_KEY_SECRET | Yes      | —               | API key validated against X-Tenant-Key header |

---

## Auth

All `/api` routes require the `X-Tenant-Key` header.

```
X-Tenant-Key: <value of TENANT_KEY_SECRET>
```

Missing header → 401 `AUTH_MISSING`
Wrong key → 403 `AUTH_INVALID`

---

## Running Locally

```bash
npm install
npm run dev
```

## Building for Production

```bash
npm run build
npm start
```

## Type Check (no emit)

```bash
npm run typecheck
```

---

## Sample Request

```bash
curl -X POST http://localhost:3000/api/process \
  -H "Content-Type: application/json" \
  -H "X-Tenant-Key: your-secret-here" \
  -d '{
    "documentId": "doc-001",
    "tenantId": "tenant-abc",
    "eventType": "DOCUMENT_SUBMITTED",
    "occurredAt": "2026-04-07T12:00:00.000Z",
    "payload": { "category": "formation", "priority": 1 }
  }'
```

Expected response (`202 Accepted`):

```json
{
  "status": "ACCEPTED",
  "documentId": "doc-001",
  "tenantId": "tenant-abc",
  "version": 1
}
```

---

## Error Envelope

All errors return the canonical envelope:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": { "errors": [] }
  }
}
```

Error codes: `VALIDATION_ERROR` · `AUTH_MISSING` · `AUTH_INVALID` · `QUEUE_ERROR` · `INTERNAL_SERVER_ERROR`

---

## Queue Adapter

The default adapter is in-memory (for local development and testing).
To connect to the Governance Worker's SQS queue in production:

1. Replace `InMemoryQueueClient` in `src/services/QueueAdapterRegistry.ts`
   with an `SqsQueueClient` using the same `@aws-sdk/client-sqs` pattern as the Worker.
2. Add `QUEUE_URL`, `AWS_REGION`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`
   to the Render environment variables.

---

## Middleware Chain (Deterministic)

```
loggerMiddleware   → assigns correlationId, logs ingress
express.json()     → parses request body
authMiddleware     → validates X-Tenant-Key (on /api only)
processRouter      → validates schema, enqueues event
errorMiddleware    → formats all errors as canonical envelope
```
