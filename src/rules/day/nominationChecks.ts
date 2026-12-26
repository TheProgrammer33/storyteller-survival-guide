// Special cases when a nomination is made: Virgin, Witch, Butler, Traveller exile (spec section 9).
import { roleName } from '../../official/roles';
import type { Finding } from '../characters/types';
import { killFinding } from '../characters/helpers';
import { activeEffectsOn } from '../status/effects';
import { abilityFails } from '../status/impairment';
import { playerAt, teamOf } from '../status/players';
import type { GameState } from '../types';

function virginFinding(state: GameState, day: number, nominator: number | null, nominee: number): Finding | null {
  const virgin = playerAt(state, nominee);
  if (!virgin || virgin.characterId !== 'virgin' || virgin.abilityUsed) return null;
  const useUp = { type: 'ability-used' as const, seat: virgin.seat, used: true };
  const nominatorPlayer = nominator === null ? undefined : playerAt(state, nominator);
  if (!nominatorPlayer) return null;
  const works = !abilityFails(state, virgin.seat);
  const isTownsfolk = teamOf(nominatorPlayer) === 'townsfolk';
  const spyNote = nominatorPlayer.characterId === 'spy' ? ' The Spy may register as a Townsfolk: you choose.' : '';
  if (!works || (!isTownsfolk && !spyNote)) {
    return {
      key: 'virgin', tone: 'info',
      headline: `${virgin.name} is the Virgin: nothing happens, and the ability is used up.`,
      reasons: [works ? `${nominatorPlayer.name} is the ${roleName(nominatorPlayer.characterId ?? '')}, not a Townsfolk.` : 'The Virgin is drunk or poisoned.'],
      actions: [{ label: 'Mark Virgin used', events: [useUp] }],
    };
  }
  return {
    key: 'virgin', tone: 'death',
    headline: `Virgin: ${nominatorPlayer.name} is a Townsfolk and is executed immediately.`,
    reasons: [`The first nomination of the Virgin only.${spyNote}`, 'Nominations end for today: there is only one execution per day.'],
    actions: [
      { label: `Execute ${nominatorPlayer.name}`, tone: 'danger', events: [useUp, { type: 'execution', day, seat: nominatorPlayer.seat, died: true, reason: 'Virgin' }, { type: 'death', seat: nominatorPlayer.seat, cause: 'execution', sourceCharacterId: 'virgin' }] },
      { label: 'Mark Virgin used only', events: [useUp] },
    ],
  };
}

function witchFinding(state: GameState, nominator: number | null): Finding | null {
  if (nominator === null) return null;
  const cursed = activeEffectsOn(state, nominator, 'cursed');
  if (!cursed.length) return null;
  const finding = killFinding(state, nominator, 'ability', 'witch', 'Cursed by the Witch: ');
  return { ...finding, reasons: [...finding.reasons, 'The nomination still counts.'] };
}

function butlerFindings(state: GameState): Finding[] {
  return state.effects
    .filter((effect) => effect.kind === 'master')
    .map((effect) => {
      const master = playerAt(state, effect.target);
      return { key: `butler:${effect.id}`, tone: 'info' as const, headline: `${effect.label}: they may only vote if ${master?.name ?? 'their master'} votes too.`, reasons: ['It is the Butler\'s job to follow this, not yours. Exile votes are free.'], actions: [] };
    });
}

/** Everything to check when a nomination is made. */
export function nominationFindings(state: GameState, day: number, nominator: number | null, nominee: number): Finding[] {
  const nomineePlayer = playerAt(state, nominee);
  const findings: Finding[] = [];
  if (nomineePlayer?.isTraveller) {
    findings.push({ key: 'exile', tone: 'info', headline: 'This is an exile, not an execution.', reasons: ['Needs votes from half of all players. Dead players may vote freely. Abilities do not affect exiles.'], actions: [] });
    return findings;
  }
  const virgin = virginFinding(state, day, nominator, nominee);
  if (virgin) findings.push(virgin);
  const witch = witchFinding(state, nominator);
  if (witch) findings.push(witch);
  findings.push(...butlerFindings(state));
  return findings;
}
