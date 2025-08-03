import { mkdirSync, readFileSync, writeFileSync, existsSync, statSync } from "fs";
import { join } from "path";

const CACHE_DIR = process.env.LENS_CACHE_DIR ?? join(process.cwd(), ".lens-cache");

interface CacheEntry<T> {
  value: T;
  expires: number;
}

/**
 * Tiny on-disk JSON cache. Keys are hashed onto safe filenames.
 *
 * Persisted because invocations are short-lived (CLI). Cache is shared between
 * runs, which makes repeated `lens pool 0x...` calls effectively free.
 */
export function readCache<T>(key: string): T | null {
  if (!existsSync(CACHE_DIR)) return null;
  const path = entryPath(key);
  if (!existsSync(path)) return null;
  try {
    const raw = readFileSync(path, "utf8");
    const entry: CacheEntry<T> = JSON.parse(raw);
    if (entry.expires && entry.expires < Date.now()) return null;
    return entry.value;
  } catch {
    return null;
  }
}

export function writeCache<T>(key: string, value: T, ttlSeconds: number = 3600): void {
  if (!existsSync(CACHE_DIR)) mkdirSync(CACHE_DIR, { recursive: true });
  const entry: CacheEntry<T> = {
    value,
    expires: Date.now() + ttlSeconds * 1000,
  };
  writeFileSync(entryPath(key), JSON.stringify(entry), "utf8");
}

function entryPath(key: string): string {
  // Replace anything that's not alnum with underscore; truncate to 80 chars.
  const safe = key.replace(/[^a-zA-Z0-9]/g, "_").slice(0, 80);
  return join(CACHE_DIR, safe + ".json");
}

/** Wrap a fetcher with cache. */
export async function cached<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>,
): Promise<T> {
  const hit = readCache<T>(key);
  if (hit !== null) return hit;
  const value = await fetcher();
  writeCache(key, value, ttlSeconds);
  return value;
}

// Reserved for future use when we want to invalidate caches by file age.
export function cacheFileAge(key: string): number | null {
  const path = entryPath(key);
  if (!existsSync(path)) return null;
  return Date.now() - statSync(path).mtimeMs;
}
