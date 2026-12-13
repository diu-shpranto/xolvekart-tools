/** Auto-reload rule: only when the page was hidden for MORE than 5 minutes. */
export const AWAY_RELOAD_MS = 5 * 60 * 1000;

export type AwayDecision = "reload" | "skip-busy" | "none";

/**
 * Pure decision for returning to a page.
 * - No hidden timestamp, or away <= 5 min  -> "none" (never reload)
 * - Away > 5 min and nothing running      -> "reload"
 * - Away > 5 min but a fetch is running   -> "skip-busy" (keep results;
 *   reloading would throw away the code the user is waiting for)
 */
export function awayDecision(
  hiddenAt: number | null,
  now: number,
  busy: boolean,
): AwayDecision {
  if (hiddenAt === null || !Number.isFinite(hiddenAt)) return "none";
  if (now - hiddenAt <= AWAY_RELOAD_MS) return "none";
  return busy ? "skip-busy" : "reload";
}

/** Tiny busy registry so AwayReload never reloads mid-fetch. */
let busyCount = 0;
export function setBusy(on: boolean): void {
  busyCount = Math.max(0, busyCount + (on ? 1 : -1));
}
export function isBusy(): boolean {
  return busyCount > 0;
}
