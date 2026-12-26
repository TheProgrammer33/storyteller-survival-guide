// Splits official reminder text into plain text, *INFO TOKEN* and :reminder: parts for rendering.

export type ReminderPart =
  | { kind: 'text'; text: string }
  | { kind: 'info'; text: string }
  | { kind: 'reminder' };

/** Parses reminder text (spec section 5: `*TEXT*` is an info token, `:reminder:` means place a reminder). */
export function parseReminderText(reminderText: string): ReminderPart[] {
  const parts: ReminderPart[] = [];
  const pattern = /\*([^*]+)\*|:reminder:/g;
  let cursor = 0;
  for (const match of reminderText.matchAll(pattern)) {
    const start = match.index ?? 0;
    if (start > cursor) parts.push({ kind: 'text', text: reminderText.slice(cursor, start) });
    parts.push(match[1] !== undefined ? { kind: 'info', text: match[1] } : { kind: 'reminder' });
    cursor = start + match[0].length;
  }
  if (cursor < reminderText.length) parts.push({ kind: 'text', text: reminderText.slice(cursor) });
  return parts;
}

/** Reminder text as plain words, for search and printing. */
export function reminderPlainText(reminderText: string): string {
  return parseReminderText(reminderText)
    .map((part) => (part.kind === 'reminder' ? '(place a reminder)' : part.text))
    .join('');
}
