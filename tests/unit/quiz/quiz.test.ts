import { describe, expect, it } from 'vitest';
import { baseScriptCharacters } from '../../../src/official/editions';
import { allQuestions, questionsFor } from '../../../src/rules/quiz/bank';
import { nextReview, orderQuestions, weakCharacters, type ProgressLike } from '../../../src/rules/quiz/schedule';
import { questionProblems, validateBank } from '../../../src/rules/quiz/validate';
import { parseSeat, reminderLabel, seatProblems } from '../../../src/rules/quiz/board';
import { fillNames, namesForBoard } from '../../../src/rules/quiz/names';
import { fitBoard } from '../../../src/rules/quiz/fitBoard';
import { parseSeat as seatOf } from '../../../src/rules/quiz/board';

describe('quiz bank', () => {
  it('passes the validator', () => {
    const report = validateBank();
    expect(report.problems).toEqual([]);
  });

  it('only uses questions whose characters are all on the script', () => {
    const tb = baseScriptCharacters('tb');
    const pool = questionsFor(tb);
    expect(pool.length).toBeGreaterThan(70);
    expect(pool.every((question) => question.characters.every((id) => tb.includes(id)))).toBe(true);
    expect(pool.some((question) => question.characters.includes('pukka'))).toBe(false);
  });

  it('has no questions on night order or on waking the first night, which the night sheet already answers', () => {
    const trivial = /who do you wake first|do you wake .* the first night|it is the first night\. (do you wake|does .* (kill|choose))/i;
    expect(allQuestions().filter((question) => question.id.startsWith('gen-night') || trivial.test(question.prompt)).map((question) => question.id)).toEqual([]);
  });

  it('only shows seats from the chosen characters', () => {
    for (const edition of ['tb', 'bmr', 'snv'] as const) {
      const allowed = baseScriptCharacters(edition);
      const offList = questionsFor(allowed).filter((question) => question.board.some((seat) => !allowed.includes(seatOf(seat).characterId)));
      expect(offList.map((question) => question.id)).toEqual([]);
    }
  });

  it('swaps a generated board\'s filler seats for characters on the list, keeping the jinxed pair', () => {
    const jinx = allQuestions().find((question) => question.kind === 'jinx');
    if (!jinx) throw new Error('no jinx questions');
    const allowed = [...jinx.characters, ...baseScriptCharacters('snv')];
    const fitted = fitBoard(jinx, allowed);
    expect(fitted?.board.every((seat) => allowed.includes(seatOf(seat).characterId))).toBe(true);
    for (const id of jinx.characters) expect(fitted?.board.map((seat) => seatOf(seat).characterId)).toContain(id);
  });

  it('drops a written question whose off-list seat could change the answer', () => {
    const question = allQuestions().find((candidate) => candidate.id === 'snv-e-seamstress-1');
    if (!question) throw new Error('missing question');
    expect(fitBoard(question, question.board.map((seat) => seatOf(seat).characterId).filter((id) => id !== 'witch'))).toBeNull();
  });

  it('asks about picked characters using the original boards, even with other sets on them', () => {
    const picked = ['monk', 'imp', 'dreamer', 'vortox'];
    const pool = questionsFor(picked, ['easy', 'hard'], 'about');
    expect(pool.length).toBeGreaterThan(10);
    expect(pool.every((question) => question.characters.some((id) => picked.includes(id)))).toBe(true);
    expect(pool.find((question) => question.id === 'tb-h-monk-poisoned')?.board).toEqual(allQuestions().find((question) => question.id === 'tb-h-monk-poisoned')?.board);
  });

  it('keeps generated questions stable between runs', () => {
    const first = allQuestions().find((question) => question.id.startsWith('gen-jinx-'));
    expect(first?.options[first.correct]).toContain(first?.explanation.replace('The official jinx: ', '').slice(0, 20) ?? 'x');
  });
});

describe('spaced repetition', () => {
  const now = new Date('2026-12-25T12:00:00Z');
  it('brings a miss back in 10 minutes and spaces right answers out', () => {
    expect(nextReview(undefined, false, now)).toEqual({ box: 0, dueAt: '2026-12-25T12:10:00.000Z' });
    expect(nextReview(undefined, true, now).box).toBe(0);
    expect(nextReview({ questionId: 'q', box: 0, dueAt: '', timesCorrect: 1, timesWrong: 0 }, true, now)).toEqual({ box: 1, dueAt: '2026-12-26T12:00:00.000Z' });
    expect(nextReview({ questionId: 'q', box: 3, dueAt: '', timesCorrect: 3, timesWrong: 0 }, false, now).box).toBe(0);
  });

  it('puts due misses first, then unseen questions', () => {
    const pool = questionsFor(baseScriptCharacters('tb')).slice(0, 5);
    const [missed, seen] = [pool[3], pool[4]];
    if (!missed || !seen) throw new Error('pool too small');
    const progress = new Map<string, ProgressLike>([
      [missed.id, { questionId: missed.id, box: 0, dueAt: '2026-12-25T11:00:00.000Z', timesCorrect: 0, timesWrong: 1 }],
      [seen.id, { questionId: seen.id, box: 2, dueAt: '2027-01-01T00:00:00.000Z', timesCorrect: 2, timesWrong: 0 }],
    ]);
    const ordered = orderQuestions(pool, progress, now, 1);
    expect(ordered[0]?.id).toBe(missed.id);
    expect(ordered.at(-1)?.id).toBe(seen.id);
    expect(weakCharacters(pool, progress)[0]?.wrong).toBe(1);
  });
});

describe('quiz boards', () => {
  it('reads seats with flags and reminders', () => {
    expect(parseSeat('chef|!novote|poisoner:Poisoned')).toEqual({
      characterId: 'chef', reminders: [{ from: 'poisoner', text: 'Poisoned' }], dead: true, voteUsed: true, alignment: 'good',
    });
    expect(parseSeat('goon|!evil').alignment).toBe('evil');
    expect(seatProblems('chef|poisoner:Drunk')).toEqual(['"Drunk" is not a Poisoner reminder']);
    expect(reminderLabel({ from: 'drunk', text: 'Is The Drunk' })).toBe('Is The Drunk');
    expect(reminderLabel({ from: 'poisoner', text: 'Poisoned' })).toBe('Poisoned (Poisoner)');
  });

  it('fills seat names into text, the same way every time', () => {
    const names = namesForBoard('tb-e-chef-1', 8);
    expect(names).toHaveLength(8);
    expect(new Set(names).size).toBe(8);
    expect(namesForBoard('tb-e-chef-1', 8)).toEqual(names);
    expect(fillNames('{0} sits next to {7}.', names)).toBe(`${names[0]} sits next to ${names[7]}.`);
  });

  it('keeps easy and hard questions apart', () => {
    const tb = baseScriptCharacters('tb');
    const easy = questionsFor(tb, ['easy']);
    const hard = questionsFor(tb, ['hard']);
    expect(easy.length).toBeGreaterThan(40);
    expect(hard.length).toBeGreaterThan(25);
    expect(easy.every((question) => question.level === 'easy')).toBe(true);
    expect(hard.every((question) => question.level === 'hard')).toBe(true);
  });

  it('flags a board that refers to a seat it does not have', () => {
    const [question] = questionsFor(baseScriptCharacters('tb'), ['easy']);
    if (!question) throw new Error('no question');
    expect(questionProblems({ ...question, prompt: 'What does {9} learn?' })).toContain(`refers to seat 9, but the board has ${question.board.length}`);
  });
});
