// Half-made step choices, kept in local storage so a reload in the middle of a step loses nothing (spec section 16).
import { useCallback, useEffect, useState } from 'react';
import type { Choice } from '../../rules/types';

interface Drafts {
  choices: Record<string, Choice>;
  shown: Record<string, string>;
}

function storageKey(gameId: string): string {
  return `storyteller-site:drafts:${gameId}`;
}

function load(gameId: string | null): Drafts {
  if (!gameId) return { choices: {}, shown: {} };
  try {
    const raw = localStorage.getItem(storageKey(gameId));
    const parsed = raw ? (JSON.parse(raw) as Partial<Drafts>) : {};
    return { choices: parsed.choices ?? {}, shown: parsed.shown ?? {} };
  } catch {
    return { choices: {}, shown: {} };
  }
}

export function useStepDrafts(gameId: string | null) {
  const [drafts, setDraftsState] = useState<Drafts>(() => load(gameId));
  useEffect(() => {
    setDraftsState(load(gameId));
  }, [gameId]);
  const save = useCallback((next: Drafts) => {
    setDraftsState(next);
    if (gameId) {
      try {
        localStorage.setItem(storageKey(gameId), JSON.stringify(next));
      } catch {
        // Storage full or blocked: the draft still lives in memory.
      }
    }
  }, [gameId]);
  return {
    choices: drafts.choices,
    shown: drafts.shown,
    setChoice: (key: string, choice: Choice) => save({ ...drafts, choices: { ...drafts.choices, [key]: choice } }),
    setShown: (key: string, text: string) => save({ ...drafts, shown: { ...drafts.shown, [key]: text } }),
  };
}
