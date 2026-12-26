// First-night Minion and Demon information (nightsheet entries minioninfo and demoninfo), 7 or more players.
import { roleName } from '../../../official/roles';
import { joinNames } from '../../../utils/text';
import { teamOf } from '../../status/players';
import type { NightBehaviour, StepContext } from '../types';

function seatsOfTeam(context: StepContext, team: 'minion' | 'demon'): number[] {
  return context.state.players.filter((player) => teamOf(player) === team).map((player) => player.seat);
}

function names(context: StepContext, seats: number[]): string {
  return joinNames(seats.map((seat) => context.state.players.find((player) => player.seat === seat)?.name ?? '?'));
}

export const minionInfo: NightBehaviour = {
  instruction(context) {
    const minions = seatsOfTeam(context, 'minion');
    const demon = seatsOfTeam(context, 'demon');
    if (!minions.length) return 'There are no Minions. Nothing to do.';
    return `Wake the Minions (${names(context, minions)}). Show the THIS IS THE DEMON token and point to ${demon.length ? names(context, demon) : 'nobody: there is no Demon yet'}.`;
  },
  showCards(context) {
    return [{ kind: 'demon', seats: seatsOfTeam(context, 'demon') }];
  },
  result(context) {
    return `Shown ${names(context, seatsOfTeam(context, 'demon')) || 'no Demon'}`;
  },
};

export const demonInfo: NightBehaviour = {
  instruction(context) {
    const demon = seatsOfTeam(context, 'demon');
    const minions = seatsOfTeam(context, 'minion');
    const bluffs = context.state.demonBluffs;
    const parts = [`Wake the Demon (${demon.length ? names(context, demon) : 'nobody'}).`];
    parts.push(minions.length ? `Show THESE ARE YOUR MINIONS and point to ${names(context, minions)}.` : 'There are no Minions to show.');
    parts.push(bluffs.length ? `Show THESE CHARACTERS ARE NOT IN PLAY with ${joinNames(bluffs.map(roleName))}.` : 'No bluffs were chosen in Setup. Choose 3 good characters that are not in play.');
    return parts.join(' ');
  },
  showCards(context) {
    const cards: ReturnType<NonNullable<NightBehaviour['showCards']>> = [{ kind: 'minions', seats: seatsOfTeam(context, 'minion') }];
    if (context.state.demonBluffs.length) cards.push({ kind: 'bluffs', characterIds: context.state.demonBluffs });
    return cards;
  },
  result(context) {
    return context.state.demonBluffs.length ? `Bluffs ${joinNames(context.state.demonBluffs.map(roleName))}` : 'Shown Minions';
  },
};
