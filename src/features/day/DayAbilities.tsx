// Day abilities: quick actions for characters in play, such as a Slayer shot or Juggler guesses (spec section 9).
import { useState } from 'react';
import { allRoles, roleName } from '../../official/roles';
import { allModules } from '../../rules/characters/registry';
import type { CharacterModule, InputSpec } from '../../rules/characters/types';
import type { EngineEvent } from '../../rules/events';
import { actingCharacter } from '../../rules/status/players';
import type { Choice, GameState } from '../../rules/types';
import { Button } from '../../ui/components/Button';
import styles from './day.module.css';

const oncePerGame = new Set(['slayer', 'artist', 'juggler']);

export function DayAbilities({ state, day, dispatch }: { state: GameState; day: number; dispatch(events: readonly EngineEvent[]): Promise<void> }) {
  const modules = allModules().filter((module) => module.dayAction && state.players.some((player) => actingCharacter(player) === module.id || player.characterId === module.id));
  const [openId, setOpenId] = useState<string | null>(null);
  if (!modules.length) return null;
  return (
    <section className={styles.panel} aria-label="Day abilities">
      <h3>Day abilities</h3>
      <div className={styles.row}>
        {modules.map((module) => (
          <Button key={module.id} size="small" aria-expanded={openId === module.id} onClick={() => setOpenId(openId === module.id ? null : module.id)}>{module.dayAction?.label}</Button>
        ))}
      </div>
      {modules.filter((module) => module.id === openId).map((module) => <AbilityForm key={module.id} module={module} state={state} day={day} dispatch={dispatch} onDone={() => setOpenId(null)} />)}
      <RecordedActions state={state} day={day} />
    </section>
  );
}

function RecordedActions({ state, day }: { state: GameState; day: number }) {
  const today = state.dayActions.filter((action) => action.day === day);
  if (!today.length) return null;
  return (
    <ul className={styles.small}>
      {today.map((action, index) => (
        <li key={index}>{roleName(action.kind)}{action.seat !== null ? ` (${state.players.find((player) => player.seat === action.seat)?.name ?? '?'})` : ''}: {action.result || 'recorded'}</li>
      ))}
    </ul>
  );
}

function AbilityForm({ module, state, day, dispatch, onDone }: { module: CharacterModule; state: GameState; day: number; dispatch(events: readonly EngineEvent[]): Promise<void>; onDone(): void }) {
  const spec = module.dayAction;
  const holder = state.players.find((player) => actingCharacter(player) === module.id) ?? state.players.find((player) => player.characterId === module.id);
  const [actorSeat, setActorSeat] = useState<number>(holder?.seat ?? 0);
  const [choice, setChoice] = useState<Choice>({});
  if (!spec) return null;
  const actor = state.players.find((player) => player.seat === actorSeat);
  const outcome = actor && hasAnswer(spec.input, choice) ? spec.describe(state, actor, choice) : null;
  const record = async () => {
    if (!actor) return;
    const events: EngineEvent[] = [{ type: 'day-action', day, kind: module.id, seat: actor.seat, choice, result: outcome?.result ?? '' }];
    if (oncePerGame.has(module.id) && actor.characterId === module.id) events.push({ type: 'ability-used', seat: actor.seat, used: true });
    await dispatch(events);
    onDone();
  };
  return (
    <div className={styles.draft}>
      <label className={styles.row}>
        Who is using it{' '}
        <select value={actorSeat} onChange={(event) => setActorSeat(Number(event.target.value))}>
          {state.players.map((player) => <option key={player.seat} value={player.seat}>{player.name}{player.characterId === module.id ? ` (the real ${roleName(module.id)})` : ''}</option>)}
        </select>
      </label>
      <ChoiceInputs spec={spec.input} state={state} choice={choice} setChoice={setChoice} />
      {outcome?.findings.map((finding) => (
        <div key={finding.key} className={styles.finding}>
          <p><strong>{finding.headline}</strong></p>
          {finding.reasons.length > 0 && <ul className={styles.reasons}>{finding.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
          <div className={styles.row}>
            {finding.actions.map((action) => <Button key={action.label} size="small" tone={action.tone === 'danger' ? 'danger' : 'normal'} onClick={() => void dispatch(action.events)}>{action.label}</Button>)}
          </div>
        </div>
      ))}
      <div className={styles.row}>
        <Button tone="primary" size="small" onClick={() => void record()}>Record</Button>
        <Button tone="quiet" size="small" onClick={onDone}>Cancel</Button>
      </div>
    </div>
  );
}

function hasAnswer(spec: InputSpec, choice: Choice): boolean {
  switch (spec.kind) {
    case 'players': return (choice.players?.length ?? 0) >= (spec.minimum ?? spec.count);
    case 'players-and-character': return (choice.players?.length ?? 0) > 0 && Boolean(choice.characterId);
    case 'character': return Boolean(choice.characterId);
    case 'number': return choice.number !== undefined;
    case 'yes-no': return choice.yesNo !== undefined;
    case 'text': return Boolean(choice.text);
    case 'statements': return (choice.statements ?? []).some((statement) => statement.text.trim());
  }
}

function ChoiceInputs({ spec, state, choice, setChoice }: { spec: InputSpec; state: GameState; choice: Choice; setChoice(choice: Choice): void }) {
  const playerSelects = (count: number) => (
    <div className={styles.row}>
      {Array.from({ length: count }, (_, index) => (
        <select key={index} aria-label={`Player ${index + 1}`} value={choice.players?.[index] ?? ''} onChange={(event) => {
          const players = [...(choice.players ?? [])];
          players[index] = Number(event.target.value);
          setChoice({ ...choice, players: players.filter((seat) => !Number.isNaN(seat)) });
        }}>
          <option value="">Choose a player</option>
          {state.players.map((player) => <option key={player.seat} value={player.seat}>{player.name}</option>)}
        </select>
      ))}
    </div>
  );
  const characterSelect = (
    <select aria-label="Character" value={choice.characterId ?? ''} onChange={(event) => setChoice({ ...choice, characterId: event.target.value || undefined })}>
      <option value="">Choose a character</option>
      {allRoles().filter((role) => role.edition === state.scriptEdition && role.team !== 'traveller').map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
    </select>
  );
  switch (spec.kind) {
    case 'players':
      return <div className={styles.column}><p className={styles.small}>{spec.prompt}</p>{playerSelects(spec.count)}</div>;
    case 'players-and-character':
      return <div className={styles.column}><p className={styles.small}>{spec.prompt}</p>{playerSelects(spec.count)}{characterSelect}</div>;
    case 'character':
      return <div className={styles.column}><p className={styles.small}>{spec.prompt}</p>{characterSelect}</div>;
    case 'number':
      return <label className={styles.row}>{spec.prompt} <input type="number" value={choice.number ?? ''} onChange={(event) => setChoice({ ...choice, number: Number(event.target.value) })} /></label>;
    case 'yes-no':
      return (
        <div className={styles.row}>
          <span>{spec.prompt}</span>
          <Button size="small" tone={choice.yesNo === true ? 'primary' : 'normal'} onClick={() => setChoice({ ...choice, yesNo: true })}>Yes</Button>
          <Button size="small" tone={choice.yesNo === false ? 'primary' : 'normal'} onClick={() => setChoice({ ...choice, yesNo: false })}>No</Button>
        </div>
      );
    case 'text':
      return <label className={styles.column}>{spec.prompt}<input type="text" value={choice.text ?? ''} onChange={(event) => setChoice({ ...choice, text: event.target.value })} /></label>;
    case 'statements':
      return <StatementInputs count={spec.count} prompt={spec.prompt} choice={choice} setChoice={setChoice} />;
  }
}

/** Separate boxes for statements told to a player, each with a "True" tick. Any mix of ticks is allowed. */
function StatementInputs({ count, prompt, choice, setChoice }: { count: number; prompt: string; choice: Choice; setChoice(choice: Choice): void }) {
  const statements = Array.from({ length: count }, (_, index) => choice.statements?.[index] ?? { text: '', isTrue: false });
  const change = (index: number, statement: { text: string; isTrue: boolean }) => setChoice({ ...choice, statements: statements.map((old, other) => (other === index ? statement : old)) });
  return (
    <fieldset className={[styles.column, styles.statements].join(' ')}>
      <legend className={styles.small}>{prompt}</legend>
      {statements.map((statement, index) => (
        <div key={index} className={styles.row}>
          <input type="text" aria-label={`Statement ${index + 1}`} value={statement.text} onChange={(event) => change(index, { ...statement, text: event.target.value })}/>
          <label><input type="checkbox" checked={statement.isTrue} onChange={(event) => change(index, { ...statement, isTrue: event.target.checked })} /> True</label>
        </div>
      ))}
    </fieldset>
  );
}
