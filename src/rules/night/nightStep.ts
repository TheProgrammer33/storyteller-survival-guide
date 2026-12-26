// The shape of one entry in tonight's list.

export interface NightStep {
  key: string;
  /** The night sheet entry: a character id or dusk, minioninfo, demoninfo, dawn, or "extra". */
  entryId: string;
  /** The character whose ability text is used: the believed one for the Drunk and Marionette. */
  actingAs: string | null;
  seat: number | null;
  realCharacterId: string | null;
  title: string;
  playerName: string | null;
  wakes: boolean;
  greyedReason: string | null;
  reminder: string;
  isExtra: boolean;
}
