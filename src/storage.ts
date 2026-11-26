/**
 * Safe localStorage helpers. Storage can be unavailable (private mode, quota,
 * file:// quirks), so every call is guarded — the site must keep working
 * without persistence rather than crash.
 */

export function readStore(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStore(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage unavailable — degrade gracefully (progress is not kept).
  }
}

export function readNumber(key: string): number | null {
  const raw = readStore(key);
  if (raw === null) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}
