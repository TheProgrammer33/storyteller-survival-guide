// Win prompts: the site never ends a game itself; it asks (spec section 11).
import { setupDetailsFor } from './state/gameSetup';
import type { Prompt } from './characters/types';
import { abilityFails } from './status/impairment';
import { demons, isLiving, livingNonTravellers, livingPlayers, playerWith, registersDead } from './status/players';
import type { GameState } from './types';

function endActions(key: string, winner: 'good' | 'evil', reason: string): Prompt['actions'] {
  return [
    { label: winner === 'good' ? 'Good wins' : 'Evil wins', tone: 'primary', events: [{ type: 'game-end', winner, reason }, { type: 'acknowledge', key }] },
    { label: 'Not yet', events: [{ type: 'acknowledge', key }] },
  ];
}

function demonDeadPrompt(state: GameState): Prompt | null {
  const allDemons = demons(state);
  if (!allDemons.length || allDemons.some((demon) => isLiving(demon) || demon.apparentlyDead)) return null;
  const key = `victory:demon-dead:${state.deaths.length}`;
  const reasons = ['Good wins when the Demon is dead, unless an ability changes that.'];
  const scarlet = playerWith(state, 'scarletwoman');
  if (scarlet && isLiving(scarlet)) reasons.push('Check the Scarlet Woman first: she may become the Demon.');
  const mastermind = playerWith(state, 'mastermind');
  if (mastermind && isLiving(mastermind) && !abilityFails(state, mastermind.seat)) reasons.push('A living Mastermind means one more day if the Demon was executed.');
  const evilTwin = playerWith(state, 'eviltwin');
  const twinSeat = setupDetailsFor(state, 'eviltwin')?.twinSeat;
  const goodTwin = twinSeat === undefined ? undefined : state.players.find((player) => player.seat === twinSeat);
  if (evilTwin && goodTwin && isLiving(evilTwin) && isLiving(goodTwin)) reasons.push("Both twins live: good can't win yet (Evil Twin).");
  return { key, title: 'The Demon is dead', text: 'Does good win?', reasons, tone: 'warning', actions: endActions(key, 'good', 'The Demon died.') };
}

function twoAlivePrompt(state: GameState): Prompt | null {
  const living = livingPlayers(state).filter((player) => !player.isTraveller);
  if (living.length > 2 || !demons(state).some((demon) => isLiving(demon) || demon.apparentlyDead)) return null;
  const key = `victory:two-alive:${state.deaths.length}`;
  const reasons = ['Evil wins when just two players are left alive and a Demon lives.'];
  if (playerWith(state, 'mastermind')?.flags.mastermindDay) reasons.push('The Mastermind extra day overrides this.');
  return { key, title: 'Only two players alive', text: 'Does evil win?', reasons, tone: 'warning', actions: endActions(key, 'evil', 'Two players were left alive with a living Demon.') };
}

/** Prompts that the game may have ended. Dismissing one keeps it away until something else changes. */
export function victoryPrompts(state: GameState): Prompt[] {
  if (state.ended || state.phase.kind === 'setup') return [];
  return [demonDeadPrompt(state), twoAlivePrompt(state)].filter(
    (prompt): prompt is Prompt => prompt !== null && !state.acknowledged.includes(prompt.key),
  );
}

/** Prompts checked at nightfall: Mayor's peaceful win, Vortox with no execution (spec sections 9 and 11). */
export function nightfallPrompts(state: GameState, day: number): Prompt[] {
  const prompts: Prompt[] = [];
  const executed = state.executions[day];
  const noExecution = !executed || executed.seat === null;
  const mayor = playerWith(state, 'mayor');
  if (noExecution && mayor && isLiving(mayor) && !abilityFails(state, mayor.seat) && livingNonTravellers(state).length === 3 && state.players.every((player) => !player.isTraveller || registersDead(player))) {
    const key = `victory:mayor:${day}`;
    prompts.push({ key, title: 'Mayor: 3 alive and no execution', text: 'Does good win?', reasons: ['Mayor: "If only 3 players live & no execution occurs, your team wins."'], tone: 'warning', actions: endActions(key, mayor.alignment, 'The Mayor won peacefully.') });
  }
  const vortox = playerWith(state, 'vortox');
  if (noExecution && vortox && isLiving(vortox) && !abilityFails(state, vortox.seat)) {
    const key = `victory:vortox:${day}`;
    prompts.push({ key, title: 'Vortox: no execution today', text: 'Does evil win?', reasons: ['Vortox: "Each day, if no-one is executed, evil wins." Exiles do not count.'], tone: 'death', actions: endActions(key, 'evil', 'No execution under the Vortox.') });
  }
  const mastermind = playerWith(state, 'mastermind');
  if (mastermind && mastermind.flags.mastermindDay === day) {
    const key = `victory:mastermind:${day}`;
    const executedPlayer = executed?.seat === null || executed === undefined ? undefined : state.players.find((player) => player.seat === executed.seat);
    const winner = executedPlayer?.alignment === 'good' ? 'evil' : 'good';
    prompts.push({ key, title: 'Mastermind extra day ends', text: executedPlayer ? `${executedPlayer.name} was executed: ${winner} wins.` : 'Nobody was executed: good wins.', reasons: ['If a player is executed, their team loses.'], tone: 'warning', actions: endActions(key, winner, 'Mastermind extra day.') });
  }
  return prompts.filter((prompt) => !state.acknowledged.includes(prompt.key));
}
