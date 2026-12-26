// Board questions built from the official data: one for each jinx, and first-night order between two players
// (spec section 13, Question bank).
import { allJinxes } from '../../official/jinxes';
import { nightOrder } from '../../official/nightOrder';
import { findRole, roleName } from '../../official/roles';
import { wikiPageUrl, wikiUrl } from '../../official/wiki';
import type { QuizQuestion } from './bank';
import { hashText } from './names';

/** Characters with no night action and nothing that bends information, to fill out a board. */
const quietFillers = ['chef', 'soldier', 'virgin', 'slayer', 'saint', 'mayor', 'undertaker', 'ravenkeeper'];
const seatTeams = new Set(['townsfolk', 'outsider', 'minion', 'demon', 'traveller']);

/** A board of about 7 seats with the given characters spread around it. Fabled and Loric are not seated. */
function boardWith(id: string, characterIds: readonly string[]): { board: string[]; seatOf: Map<string, number> } {
  const seated = characterIds.filter((characterId) => seatTeams.has(findRole(characterId)?.team ?? ''));
  const hasDemon = seated.some((characterId) => findRole(characterId)?.team === 'demon');
  const extras = [...(hasDemon ? [] : ['imp']), ...quietFillers].filter((characterId) => !seated.includes(characterId));
  const size = Math.max(7, seated.length + (hasDemon ? 4 : 5));
  const board: string[] = extras.slice(0, size - seated.length);
  const seatOf = new Map<string, number>();
  seated.forEach((characterId, index) => {
    const position = (hashText(id + characterId) + index * 3) % (board.length + 1);
    board.splice(position, 0, characterId);
  });
  board.forEach((characterId, seat) => { if (seated.includes(characterId)) seatOf.set(characterId, seat); });
  return { board, seatOf };
}

/** How the text names a character: the player in its seat, or "the X" for Fabled and Loric. */
function who(characterId: string, seatOf: Map<string, number>): string {
  const seat = seatOf.get(characterId);
  return seat === undefined ? `the ${roleName(characterId)}` : `{${seat}} (the ${roleName(characterId)})`;
}

/** The right answer among up to three wrong ones, at a stable position. */
function arrange(id: string, right: string, wrong: readonly string[]): { options: string[]; correct: number } {
  const options = wrong.slice(0, 3);
  const correct = hashText(id) % (options.length + 1);
  options.splice(correct, 0, right);
  return { options, correct };
}

function otherReasons(id: string, reasons: readonly string[], right: string): string[] {
  const pool = [...new Set(reasons.filter((reason) => reason !== right))];
  const start = hashText(id) % pool.length;
  return [0, 1, 2].map((step) => pool[(start + step * 17) % pool.length] ?? '');
}

/** One hard question per official jinx. */
export function jinxQuestions(): QuizQuestion[] {
  const jinxes = allJinxes();
  const reasons = jinxes.map((jinx) => jinx.reason);
  return jinxes.map((jinx) => {
    const id = `gen-jinx-${jinx.firstId}-${jinx.secondId}`;
    const { board, seatOf } = boardWith(id, [jinx.firstId, jinx.secondId]);
    const { options, correct } = arrange(id, jinx.reason, otherReasons(id, reasons, jinx.reason));
    return {
      id, set: 'generated', level: 'hard', kind: 'jinx', characters: [jinx.firstId, jinx.secondId], board,
      prompt: `${who(jinx.firstId, seatOf)} and ${who(jinx.secondId, seatOf)} are both in play, so their jinx applies. Which rule changes?`,
      options, correct, highlight: [...seatOf.values()], explanation: `The official jinx: ${jinx.reason}`,
      sources: [wikiUrl(jinx.firstId), wikiUrl(jinx.secondId), wikiPageUrl('Djinn')], basis: 'stated',
    };
  });
}

/** Easy questions on first-night order between two players from the same edition. */
export function nightOrderQuestions(): QuizQuestion[] {
  const order = nightOrder(true);
  const questions: QuizQuestion[] = [];
  for (const edition of ['tb', 'bmr', 'snv', 'carousel']) {
    const ids = order.filter((characterId) => findRole(characterId)?.edition === edition && findRole(characterId)?.firstNightReminder && seatTeams.has(findRole(characterId)?.team ?? ''));
    for (let index = 0; index + 3 < ids.length; index += 3) {
      const first = ids[index];
      const second = ids[index + 3];
      if (!first || !second) continue;
      const id = `gen-night-${first}-${second}`;
      const pair = hashText(id) % 2 ? [first, second] : [second, first];
      const { board, seatOf } = boardWith(id, pair);
      const firstSeat = seatOf.get(first) ?? 0;
      const secondSeat = seatOf.get(second) ?? 0;
      const { options, correct } = arrange(id, `{${firstSeat}}`, [`{${secondSeat}}`]);
      questions.push({
        id, set: 'generated', level: 'easy', kind: 'night-order', characters: pair, board,
        prompt: `It is the first night. Who do you wake first: ${who(pair[0] ?? first, seatOf)} or ${who(pair[1] ?? second, seatOf)}?`,
        options, correct, highlight: [firstSeat],
        explanation: `The official night order puts the ${roleName(first)} before the ${roleName(second)} on the first night.`,
        sources: [wikiUrl(first), wikiUrl(second)], basis: 'stated',
      });
    }
  }
  return questions;
}
