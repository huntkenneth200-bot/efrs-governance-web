/**
 * Minimal QueueClient interface for the web service (producer role only).
 * Mirrors the contract defined in the Governance Worker.
 */
export interface QueueClient {
  enqueue<T>(queueName: string, payload: T): Promise<void>;
}

/**
 * In-memory queue client — default adapter for development and testing.
 * In production, swap for an SQS or cloud-backed implementation.
 */
class InMemoryQueueClient implements QueueClient {
  private readonly store = new Map<string, unknown[]>();

  async enqueue<T>(queueName: string, payload: T): Promise<void> {
    if (!this.store.has(queueName)) {
      this.store.set(queueName, []);
    }
    this.store.get(queueName)!.push(payload);
  }
}

type AdapterRegistry = Map<string, QueueClient>;

const registry: AdapterRegistry = new Map();

/**
 * Register a queue adapter under a named key.
 */
export function registerQueueAdapter(name: string, adapter: QueueClient): void {
  registry.set(name, adapter);
}

/**
 * Retrieve a registered queue adapter by name.
 * Throws if the adapter has not been registered — ensures fail-fast at boot.
 */
export function getQueueAdapter(name: string): QueueClient {
  const adapter = registry.get(name);
  if (!adapter) {
    throw new Error(`Queue adapter not registered: ${name}`);
  }
  return adapter;
}

/**
 * Bootstrap the queue registry.
 * Must complete before app.listen() per the invariant contract.
 *
 * Registers the "default" adapter. Swap InMemoryQueueClient for a real
 * cloud adapter (SQS, Azure Service Bus, etc.) when deploying to production.
 */
export async function initializeQueueRegistry(): Promise<void> {
  registerQueueAdapter("default", new InMemoryQueueClient());
}
