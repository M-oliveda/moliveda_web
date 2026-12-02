/**
 * In-memory fixed-window rate limiter (MASTERPLAN 4.5, 4.8). It is per Cloud
 * Run instance; Cloudflare's edge rule and Turnstile are the first defenses.
 */
export interface IRateLimitResult {
  readonly allowed: boolean;
  /** Seconds until the window resets; `0` when allowed. */
  readonly retryAfterSeconds: number;
}

export interface IRateLimiter {
  hit(key: string): IRateLimitResult;
}

export interface IFixedWindowOptions {
  readonly max: number;
  readonly windowMs: number;
  readonly now?: () => number;
  /** Expired windows are dropped once the map grows past this size. */
  readonly maxKeys?: number;
}

interface IWindow {
  count: number;
  readonly resetAt: number;
}

export class FixedWindowRateLimiter implements IRateLimiter {
  readonly #max: number;
  readonly #windowMs: number;
  readonly #now: () => number;
  readonly #maxKeys: number;
  readonly #windows = new Map<string, IWindow>();

  constructor(options: IFixedWindowOptions) {
    this.#max = options.max;
    this.#windowMs = options.windowMs;
    this.#now = options.now ?? Date.now;
    this.#maxKeys = options.maxKeys ?? 10_000;
  }

  hit(key: string): IRateLimitResult {
    const now = this.#now();
    let current = this.#windows.get(key);
    if (current === undefined || current.resetAt <= now) {
      this.#prune(now);
      current = { count: 0, resetAt: now + this.#windowMs };
      this.#windows.set(key, current);
    }
    current.count += 1;
    if (current.count <= this.#max) {
      return { allowed: true, retryAfterSeconds: 0 };
    }
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((current.resetAt - now) / 1000),
    };
  }

  /** Number of tracked windows (tests and memory checks). */
  get size(): number {
    return this.#windows.size;
  }

  #prune(now: number): void {
    if (this.#windows.size < this.#maxKeys) {
      return;
    }
    for (const [key, window] of this.#windows) {
      if (window.resetAt <= now) {
        this.#windows.delete(key);
      }
    }
  }
}
