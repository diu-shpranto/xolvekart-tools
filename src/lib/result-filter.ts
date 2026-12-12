/**
 * Client-side email search over bulk fetch results. With many tokens
 * pasted, the owner types (part of) a mail address to see only that
 * account's result card / mailbox. Case-insensitive substring match
 * on the account email; empty/whitespace query returns everything.
 * Pure — order is preserved, so success-first sorting applied before
 * filtering stays intact in the filtered view.
 */
export interface ResultEntryLike {
  account: { email: string };
}

export function entryMatchesEmailQuery(
  entry: ResultEntryLike,
  query: string,
): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return entry.account.email.toLowerCase().includes(needle);
}

export function filterResultEntries<T extends ResultEntryLike>(
  entries: readonly T[],
  query: string,
): T[] {
  if (!query.trim()) return [...entries];
  return entries.filter((entry) => entryMatchesEmailQuery(entry, query));
}
