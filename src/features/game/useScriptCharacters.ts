// The script a setup uses and its character ids, for character sets and games (spec section 7).
import { useMemo } from 'react';
import { repositories } from '../../data/repositories';
import type { Script } from '../../data/schemas/content';
import { useLive } from '../../data/useLive';
import { baseScriptCharacters, isBaseEdition } from '../../official/editions';

/** Every script, the one with `scriptId`, and the characters on it. */
export function useScriptCharacters(scriptId: string): { scripts: Script[]; script: Script | undefined; scriptCharacterIds: string[] } {
  const scripts = useLive(() => repositories.scripts.list(), []);
  const script = scripts?.find((candidate) => candidate.id === scriptId);
  const scriptCharacterIds = useMemo(() => {
    if (script) return script.characterIds;
    return isBaseEdition(scriptId) ? baseScriptCharacters(scriptId) : [];
  }, [script, scriptId]);
  return { scripts: scripts ?? [], script, scriptCharacterIds };
}
