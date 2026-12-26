// Nominations: nominator, nominee, warnings and special cases, then votes in clockwise order (spec section 9).
import { nominationFindings } from '../../rules/day/nominationChecks';
import { aboutToDie, exileVotesNeeded, nominationWarnings, votesNeeded } from '../../rules/day/votes';
import type { EngineEvent } from '../../rules/events';
import { isLiving } from '../../rules/status/players';
import type { GameState } from '../../rules/types';
import { joinNames } from '../../utils/text';
import { Button } from '../../ui/components/Button';
import { Warnings } from '../../ui/components/Warnings';
import styles from './day.module.css';

export interface NominationDraft {
  stage: 'nominator' | 'nominee' | 'votes';
  nominator: number | null;
  nominee: number | null;
  voters: number[];
  typedTotal: string;
  isExile: boolean;
}

export const emptyNomination: NominationDraft = { stage: 'nominator', nominator: null, nominee: null, voters: [], typedTotal: '', isExile: false };

function nameOf(state: GameState, seat: number | null): string {
  if (seat === null) return 'the Storyteller';
  return state.players.find((player) => player.seat === seat)?.name ?? '?';
}

/** Voters clockwise, starting from the seat after the nominee (the usual order for the hand). */
export function clockwiseFrom(state: GameState, nominee: number): number[] {
  const seats = state.players.map((player) => player.seat).sort((first, second) => first - second);
  const start = seats.indexOf(nominee);
  return [...seats.slice(start + 1), ...seats.slice(0, start + 1)];
}

export function NominationPanel({ state, day, draft, setDraft, dispatch }: {
  state: GameState;
  day: number;
  draft: NominationDraft | null;
  setDraft(draft: NominationDraft | null): void;
  dispatch(events: readonly EngineEvent[]): Promise<void>;
}) {
  const today = state.nominations[day] ?? [];
  const block = aboutToDie(state, day);
  const needed = draft?.isExile ? exileVotesNeeded(state) : votesNeeded(state);

  const record = async () => {
    if (!draft || draft.nominee === null) return;
    const voteCount = draft.typedTotal !== '' ? Number(draft.typedTotal) : draft.voters.length;
    const ghostVoters = draft.isExile ? [] : draft.voters.filter((seat) => {
      const player = state.players.find((candidate) => candidate.seat === seat);
      return player && !isLiving(player);
    });
    const events: EngineEvent[] = [{ type: 'nomination', day, nominator: draft.nominator, nominee: draft.nominee, voters: draft.voters, voteCount, ghostVoters, isExile: draft.isExile }];
    for (const seat of ghostVoters) events.push({ type: 'ghost-vote', seat, used: true });
    await dispatch(events);
    setDraft(null);
  };

  return (
    <section className={styles.panel} aria-label="Nominations">
      <h3>Nominations</h3>
      <p className={styles.block}><strong>{block.text}</strong> <span className={styles.small}>(Half the living, rounded up.)</span></p>
      {today.length > 0 && (
        <ol className={styles.nominations}>
          {today.map((nomination, index) => (
            <li key={index}>
              {nameOf(state, nomination.nominator)} nominated {nameOf(state, nomination.nominee)}{nomination.isExile ? ' for exile' : ''}: <strong>{nomination.voteCount}</strong> {nomination.voteCount === 1 ? 'vote' : 'votes'}
              {nomination.voters.length > 0 && <span className={styles.small}> ({joinNames(nomination.voters.map((seat) => nameOf(state, seat)))})</span>}
            </li>
          ))}
        </ol>
      )}
      {!draft ? (
        <Button tone="primary" onClick={() => setDraft(emptyNomination)}>New nomination</Button>
      ) : (
        <div className={styles.draft}>
          {draft.stage === 'nominator' && (
            <>
              <p><strong>Select the nominator</strong> in the circle.</p>
              <Button size="small" onClick={() => setDraft({ ...draft, nominator: null, stage: 'nominee' })}>No nominator (Storyteller)</Button>
            </>
          )}
          {draft.stage === 'nominee' && <p>{nameOf(state, draft.nominator)} nominates… <strong>select the nominee</strong> in the circle.</p>}
          {draft.stage === 'votes' && draft.nominee !== null && (
            <>
              <p>{nameOf(state, draft.nominator)} nominated <strong>{nameOf(state, draft.nominee)}</strong>. Tap seats for votes in clockwise order from {nameOf(state, clockwiseFrom(state, draft.nominee)[0] ?? null)}, or type a total.</p>
              <Warnings items={nominationWarnings(state, day, draft.nominator, draft.nominee)} />
              {nominationFindings(state, day, draft.nominator, draft.nominee).map((finding) => (
                <div key={finding.key} className={styles.finding}>
                  <p><strong>{finding.headline}</strong></p>
                  {finding.reasons.length > 0 && <ul className={styles.reasons}>{finding.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
                  {finding.actions.length > 0 && (
                    <div className={styles.row}>
                      {finding.actions.map((action) => <Button key={action.label} size="small" tone={action.tone === 'danger' ? 'danger' : 'normal'} onClick={() => void dispatch(action.events)}>{action.label}</Button>)}
                    </div>
                  )}
                </div>
              ))}
              {state.players.find((player) => player.seat === draft.nominee)?.isTraveller && (
                <label className={styles.row}><input type="checkbox" checked={draft.isExile} onChange={(event) => setDraft({ ...draft, isExile: event.target.checked })} /> This is an exile (needs {exileVotesNeeded(state)}, dead players vote freely)</label>
              )}
              <p>Votes: <strong>{draft.typedTotal !== '' ? draft.typedTotal : draft.voters.length}</strong> of {needed} needed {draft.voters.length > 0 && <span className={styles.small}>({joinNames(draft.voters.map((seat) => nameOf(state, seat)))})</span>}</p>
              <div className={styles.row}>
                <label className={styles.row}>Or type a total <input type="number" min={0} value={draft.typedTotal} onChange={(event) => setDraft({ ...draft, typedTotal: event.target.value })} style={{ width: 90 }} /></label>
                <Button tone="primary" onClick={() => void record()}>Record the vote</Button>
              </div>
            </>
          )}
          <Button size="small" tone="quiet" onClick={() => setDraft(null)}>Cancel</Button>
        </div>
      )}
    </section>
  );
}
