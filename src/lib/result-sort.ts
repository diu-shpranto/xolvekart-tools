/**
 * Display order for fetch results: successes first (the codes the user
 * came for), then no_code (mailbox read fine, just no code), then
 * everything else (errors, queued/running, cancelled).
 * Stable within each group — original order is preserved — and the
 * input array is never mutated, so retry/copy-failed logic that reads
 * the unsorted entries is unaffected.
 */
export function resultStatusRank(status: string): number {
  if (status === "success") return 0;
  if (status === "no_code") return 1;
  return 2;
}

export function sortResultEntries<T extends { status: string }>(
  entries: readonly T[],
): T[] {
  return entries
    .map((entry, index) => ({ entry, index }))
    .sort(
      (a, b) =>
        resultStatusRank(a.entry.status) - resultStatusRank(b.entry.status) ||
        a.index - b.index,
    )
    .map(({ entry }) => entry);
}
