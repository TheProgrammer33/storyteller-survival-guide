// The ribbons, in order (spec section 6). Keys 1 to 9, then 0, switch between them.

export const tabs = [
  { id: 'setup', label: 'Setup' },
  { id: 'night', label: 'Night' },
  { id: 'day', label: 'Day' },
  { id: 'notes', label: 'Notes' },
  { id: 'characters', label: 'Characters' },
  { id: 'scripts', label: 'Scripts' },
  { id: 'sets', label: 'Sets' },
  { id: 'read', label: 'Read aloud' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'past', label: 'Past games' },
] as const;

export type TabId = (typeof tabs)[number]['id'] | 'settings';

export function isTabId(value: string): value is TabId {
  return value === 'settings' || tabs.some((tab) => tab.id === value);
}
