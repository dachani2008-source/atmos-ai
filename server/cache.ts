interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

/**
 * Bounded-size TTL LRU cache with in-flight request deduplication.
 * Prevents redundant upstream API calls and caps server memory usage.
 */
export class TtlLruCache<T> {
  private readonly store = new Map<string, CacheEntry<T>>();
  private readonly inFlight = new Map<string, Promise<T>>();
  private readonly maxEntries: number;
  private readonly defaultTtlMs: number;
  private readonly now: () => number;

  constructor(options: {
    maxEntries?: number;
    defaultTtlMs: number;
    now?: () => number;
  }) {
    this.maxEntries = Math.max(1, options.maxEntries ?? 250);
    this.defaultTtlMs = Math.max(100, options.defaultTtlMs);
    this.now = options.now ?? (() => Date.now());
  }

  get(key: string): T | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      return undefined;
    }

    if (this.now() >= entry.expiresAt) {
      this.store.delete(key);
      return undefined;
    }

    // Refresh recency for LRU ordering
    this.store.delete(key);
    this.store.set(key, entry);
    return entry.value;
  }

  set(key: string, value: T, ttlMs: number = this.defaultTtlMs): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }

    this.store.set(key, {
      value,
      expiresAt: this.now() + Math.max(100, ttlMs),
    });
  }

  /**
   * Coalesces concurrent requests for the same key so only one upstream fetch runs.
   */
  async getOrFetch(
    key: string,
    fetcher: () => Promise<T>,
    ttlMs: number = this.defaultTtlMs,
  ): Promise<T> {
    const cached = this.get(key);
    if (cached !== undefined) {
      return cached;
    }

    const pending = this.inFlight.get(key);
    if (pending) {
      return pending;
    }

    const promise = fetcher()
      .then((result) => {
        this.set(key, result, ttlMs);
        return result;
      })
      .finally(() => {
        this.inFlight.delete(key);
      });

    this.inFlight.set(key, promise);
    return promise;
  }

  size(): number {
    return this.store.size;
  }

  clear(): void {
    this.store.clear();
    this.inFlight.clear();
  }
}
