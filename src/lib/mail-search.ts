/**
 * Client-side keyword search over an already-fetched mailbox list.
 * Matches case-insensitively against sender name, sender address,
 * subject, preview and full body text. An empty/whitespace query
 * returns every message. Pure — no fetching, nothing stored.
 */
export interface SearchableMessage {
  fromName?: string | null;
  fromAddress?: string | null;
  subject?: string | null;
  preview?: string | null;
  bodyText?: string | null;
}

export function messageMatchesQuery(
  message: SearchableMessage,
  query: string,
): boolean {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  const fields = [
    message.fromName,
    message.fromAddress,
    message.subject,
    message.preview,
    message.bodyText,
  ];
  return fields.some(
    (field) => typeof field === "string" && field.toLowerCase().includes(needle),
  );
}

export function filterMessages<T extends SearchableMessage>(
  messages: readonly T[],
  query: string,
): T[] {
  if (!query.trim()) return [...messages];
  return messages.filter((message) => messageMatchesQuery(message, query));
}
