/**
 * Cleans a member search typed by the user before it goes into a PostgREST `or(...ilike...)` filter:
 * keeps letters (any script, incl. Arabic), digits, spaces, `_ - .`; drops `@` at the start and
 * every character that has a meaning in filters or LIKE patterns (`, ( ) % * \ ' "`). Max 40 chars.
 */
export function cleanSearch(q: string): string {
  return q
    .normalize('NFC')
    .replace(/^@+/, '')
    .replace(/[^\p{L}\p{N}\s_.-]/gu, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40);
}
