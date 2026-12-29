/**
 * Typed client wrapper for the Dedicated Simulation Web Worker.
 * Uses Vite module Worker URL syntax (Invariant 3: GitHub Pages subpath safe).
 * ZERO react or react-dom imports.
 */

import type { WorkerCommand, WorkerEvent } from './protocol';

export type WorkerEventListener = (event: WorkerEvent) => void;
export type WorkerErrorListener = (error: ErrorEvent) => void;

export interface SimWorkerClientOptions {
  onEvent?: WorkerEventListener;
  onError?: WorkerErrorListener;
  /** Optional factory for unit testing with mock workers. */
  workerFactory?: () => Worker;
}

export class SimWorkerClient {
  private readonly worker: Worker;
  private readonly listeners = new Set<WorkerEventListener>();
  private readonly errorListeners = new Set<WorkerErrorListener>();
  private reqCounter = 0;
  private terminated = false;

  constructor(options: SimWorkerClientOptions = {}) {
    if (options.onEvent) this.listeners.add(options.onEvent);
    if (options.onError) this.errorListeners.add(options.onError);

    this.worker = options.workerFactory
      ? options.workerFactory()
      : new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module' });

    this.worker.onmessage = (event: MessageEvent<WorkerEvent>) => {
      const data = event.data;
      if (!data || typeof data !== 'object') return;
      for (const listener of this.listeners) {
        listener(data);
      }
    };

    this.worker.onerror = (event: ErrorEvent) => {
      for (const listener of this.errorListeners) {
        listener(event);
      }
    };
  }

  public subscribe(listener: WorkerEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public subscribeError(listener: WorkerErrorListener): () => void {
    this.errorListeners.add(listener);
    return () => {
      this.errorListeners.delete(listener);
    };
  }

  public send(cmd: WorkerCommand, transfer?: Transferable[]): string {
    if (this.terminated) {
      throw new Error('Cannot send command to a terminated SimWorkerClient');
    }
    const requestId = cmd.requestId ?? `req_${++this.reqCounter}`;
    const payload = { ...cmd, requestId } as WorkerCommand;
    if (transfer && transfer.length > 0) {
      this.worker.postMessage(payload, transfer);
    } else {
      this.worker.postMessage(payload);
    }
    return requestId;
  }

  public init(autoMigrateV3 = true): string {
    return this.send({ type: 'INIT', autoMigrateV3 });
  }

  public terminate(): void {
    if (this.terminated) return;
    this.terminated = true;
    this.listeners.clear();
    this.errorListeners.clear();
    this.worker.terminate();
  }
}

export function createSimWorkerClient(options?: SimWorkerClientOptions): SimWorkerClient {
  return new SimWorkerClient(options);
}
