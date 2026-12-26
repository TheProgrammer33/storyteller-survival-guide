// Tea Lady: while both her alive neighbors are good, they can't die. Rechecked after every death.
import { abilityFails } from '../../status/impairment';
import { neighbors } from '../../status/neighbors';
import { isLiving } from '../../status/players';
import { indexedDeaths, isAcknowledged } from '../deathPrompts';
import type { CharacterModule } from '../types';
import type { GameState, PlayerState } from '../../types';
import { joinNames } from '../../../utils/text';

/** Who the Tea Lady protects right now, and why not if nobody. */
export function teaLadyCover(state: GameState, teaLady: PlayerState): { protectedSeats: number[]; neighborNames: string[]; whyNot: string[] } {
  const around = neighbors(state, teaLady.seat, true);
  const whyNot: string[] = [];
  if (!isLiving(teaLady)) whyNot.push(`${teaLady.name} is dead`);
  const evilNeighbors = around.filter((player) => player.alignment === 'evil');
  if (evilNeighbors.length) {
    whyNot.push(`${evilNeighbors.length === 1 ? 'one' : 'both'} of ${teaLady.name}'s alive neighbors (${joinNames(evilNeighbors.map((player) => player.name))}) ${evilNeighbors.length === 1 ? 'is' : 'are'} evil`);
  }
  if (abilityFails(state, teaLady.seat)) whyNot.push(`${teaLady.name} is drunk or poisoned`);
  if (around.length < 2) whyNot.push(`${teaLady.name} does not have two alive neighbors`);
  return {
    protectedSeats: whyNot.length ? [] : around.map((player) => player.seat),
    neighborNames: around.map((player) => player.name),
    whyNot,
  };
}

export const tealadyModule: CharacterModule = {
  id: 'tealady',
  protection: (state, owner, target) => {
    const cover = teaLadyCover(state, owner);
    if (cover.protectedSeats.includes(target.seat)) {
      return { protects: true, kind: 'cannot-die', reason: `${target.name} can't die: both of the Tea Lady's (${owner.name}) alive neighbors are good.` };
    }
    if (!cover.protectedSeats.length) {
      return { protects: false, kind: 'cannot-die', reason: `The Tea Lady protects nobody, because ${joinNames(cover.whyNot)}.` };
    }
    return { protects: false, kind: 'cannot-die', reason: `The Tea Lady protects ${joinNames(cover.neighborNames)}, not ${target.name}.` };
  },
  reactions: (state, owner) =>
    indexedDeaths(state)
      .map(({ index }) => `tealady:${owner.seat}:${index}`)
      .filter((key) => !isAcknowledged(state, key))
      .slice(-1)
      .map((key) => {
        const cover = teaLadyCover(state, owner);
        return {
          key,
          title: 'Tea Lady check',
          text: cover.protectedSeats.length
            ? `${owner.name}'s alive neighbors are now ${joinNames(cover.neighborNames)}. Both are good, so they can't die.`
            : `${owner.name}'s neighbors are now ${joinNames(cover.neighborNames)}. The Tea Lady protects nobody.`,
          reasons: cover.whyNot.length ? [`Because ${joinNames(cover.whyNot)}.`] : ['Recheck after every death: her alive neighbors change.'],
          tone: 'info',
          actions: [{ label: 'Checked', events: [{ type: 'acknowledge', key }] }],
        };
      }),
};
