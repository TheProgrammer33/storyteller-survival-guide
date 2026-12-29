// The current step, opened in place as a large card (spec section 8, A step card).
import { allRoles, findRole, isGoodTeam, roleName } from '../../official/roles';
import type { InputSpec, ShowCard } from '../../rules/characters/types';
import type { EngineEvent } from '../../rules/events';
import type { StepGuide } from '../../rules/night/guide';
import type { NightStep } from '../../rules/night/nightStep';
import type { Choice, GameState } from '../../rules/types';
import { joinNames } from '../../utils/text';
import { Button } from '../../ui/components/Button';
import { ReminderText } from '../game/ReminderText';
import { repositories } from '../../data/repositories';
import { useLive } from '../../data/useLive';
import styles from './night.module.css';

/** The owner's standing reminders for this character, from the Characters tab or the starter data. */
function StandingReminders({ characterId }: { characterId: string }) {
  const note = useLive(() => repositories.characterNotes.get(`characterNote:${characterId}`), [characterId]);
  if (!note?.standingReminders.length) return null;
  return (
    <ul className={styles.standing} aria-label="Your standing reminders">
      {note.standingReminders.map((line) => <li key={line}>{line}</li>)}
    </ul>
  );
}

export interface StepCardProps {
  state: GameState;
  step: NightStep;
  guide: StepGuide;
  draft: Choice;
  setDraft(choice: Choice): void;
  /** The owner's own "false information" tick; undefined until they change it. */
  falseTick: boolean | undefined;
  setFalseTick(isFalse: boolean): void;
  onDone(): void;
  onSkip(): void;
  onShow(cards: ShowCard[]): void;
  dispatch(events: readonly EngineEvent[]): Promise<void>;
  large?: boolean;
}

function nameOf(state: GameState, seat: number): string {
  return state.players.find((player) => player.seat === seat)?.name ?? '?';
}

/** "Wake Jon. Select the player he poisons." with the name in bold. */
function WakeLine({ text, name }: { text: string; name: string | null }) {
  if (!name || !text.includes(name)) return <>{text}</>;
  const [before, ...after] = text.split(name);
  return <>{before}<strong>{name}</strong>{after.join(name)}</>;
}

export function StepCard({ state, step, guide, draft, setDraft, falseTick, setFalseTick, onDone, onSkip, onShow, dispatch, large }: StepCardProps) {
  const wakeIsGeneric = !step.playerName;
  // A character's step leads with the official reminder; the site's own steps (Dusk, Minion info) with their own text.
  const lead = step.actingAs ? step.reminder || guide.instruction : guide.instruction || step.reminder;
  const situation = step.actingAs && step.reminder ? guide.instruction : '';

  return (
    <article className={[styles.card, large ? styles.cardLarge : ''].join(' ')} aria-labelledby={`step-title-${step.key}`}>
      <h2 className={styles.cardTitle} id={`step-title-${step.key}`}>{step.title}</h2>
      {step.greyedReason && <p className={styles.greyNote}>{step.greyedReason}</p>}
      {(lead || !wakeIsGeneric) && (
        <p className={styles.wake}>
          {!wakeIsGeneric && <><WakeLine text={guide.wakeLine} name={step.playerName} />{lead ? ' ' : ''}</>}
          <ReminderText text={lead} />
        </p>
      )}
      {situation && <p className={styles.situation}>{situation}</p>}
      <StandingReminders characterId={step.entryId} />
      {guide.stateLines.length > 0 && (
        <ul className={styles.stateLines} aria-label="State that matters now">
          {guide.stateLines.map((line) => <li key={line}>{line}</li>)}
        </ul>
      )}
      {guide.findings.map((finding) => (
        <div key={finding.key} className={styles.finding}>
          <p><strong>{finding.headline}</strong>{finding.reasons.length > 0 && ' '}{finding.reasons.length === 1 && <span>{finding.reasons[0]}</span>}</p>
          {finding.reasons.length > 1 && <ul className={styles.reasons}>{finding.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
          {finding.actions.length > 0 && (
            <div className={styles.findingActions}>
              {finding.actions.map((action, index) => (
                <Button key={action.label} tone={action.tone === 'danger' || (finding.tone === 'death' && index === 0) ? 'danger' : action.tone === 'primary' ? 'primary' : 'normal'} onClick={() => void dispatch(action.events)}>
                  {action.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      ))}
      {guide.input && <StepInput state={state} spec={guide.input} draft={draft} setDraft={setDraft} actorSeat={step.seat} />}
      {guide.info && (
        <div className={styles.info}>
          <p><strong>True answer:</strong> {guide.info.trueAnswer}</p>
          {guide.info.reasons.length > 0 && <ul className={styles.reasons}>{guide.info.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>}
          {guide.info.falseRequired && <p className={styles.falseNote}>False information is required: {guide.info.falseReasons.join(' ')}</p>}
          {!guide.info.falseRequired && guide.info.falseAllowed && <p className={styles.falseNote}>False information is allowed: {guide.info.falseReasons.join(' ')}</p>}
          <label className={styles.falseTick}>
            <input type="checkbox" checked={falseTick ?? guide.info.enteredIsFalse ?? false} onChange={(event) => setFalseTick(event.target.checked)} />
            {' '}I showed false information
            {falseTick === undefined && guide.info.enteredIsFalse !== null && guide.info.enteredIsFalse !== undefined && <span className={styles.small}> (worked out from what you entered)</span>}
          </label>
        </div>
      )}
      <div className={styles.buttons}>
        {guide.showCards.length > 0 && <Button onClick={() => onShow(guide.showCards)}>Show to player</Button>}
        <Button tone="quiet" onClick={onSkip}>Skip</Button>
        <Button tone="primary" className={styles.done} onClick={onDone} aria-keyshortcuts="Enter">Done</Button>
      </div>
      {guide.helpLevel === 'generic' && <p className={styles.small}>Basic help only for this character: the site shows the official reminder and records your choices, but does not work out results. Storyteller decides.</p>}
    </article>
  );
}

function StepInput({ state, spec, draft, setDraft, actorSeat }: { state: GameState; spec: InputSpec; draft: Choice; setDraft(choice: Choice): void; actorSeat: number | null }) {
  switch (spec.kind) {
    case 'players':
    case 'players-and-character': {
      const chosen = draft.players ?? [];
      const pickOne = spec.kind === 'players' ? spec.pickOne : undefined;
      return (
        <div className={styles.input}>
          <p className={styles.prompt}>
            {spec.prompt}{' '}
            {chosen.length > 0 && <strong>Chosen: {joinNames(chosen.map((seat) => nameOf(state, seat)))}.</strong>}
            {spec.kind === 'players' && spec.hint ? ` ${spec.hint}` : ''}
            {chosen.length > 0 && <> <button type="button" className={styles.linkButton} onClick={() => setDraft({ ...draft, players: [] })}>Clear</button></>}
          </p>
          {pickOne && chosen.length > 0 && (
            <label className={styles.inline}>
              {pickOne.prompt}{' '}
              <select value={draft.number ?? ''} onChange={(event) => setDraft({ ...draft, number: event.target.value === '' ? undefined : Number(event.target.value) })}>
                <option value="">Choose</option>
                {[...chosen, ...(pickOne.includeSelf && actorSeat !== null ? [actorSeat] : [])].map((seat) => <option key={seat} value={seat}>{nameOf(state, seat)}</option>)}
              </select>
            </label>
          )}
          {spec.kind === 'players' && spec.yesNoPrompt && <YesNo prompt={spec.yesNoPrompt} value={draft.yesNo} onChange={(yesNo) => setDraft({ ...draft, yesNo })} />}
          {spec.kind === 'players' && chosen.length > 0 && spec.shownCharacters?.map((shownSpec, index) => (
            <CharacterSelect key={shownSpec.label} state={state} teams={shownSpec.teams} prompt={shownSpec.label}
              value={draft.characterIds?.[index]} onChange={(characterId) => {
                const characterIds = [...(draft.characterIds ?? [])];
                characterIds[index] = characterId ?? '';
                setDraft({ ...draft, characterIds });
              }} />
          ))}
          {spec.kind === 'players-and-character' && <CharacterSelect state={state} value={draft.characterId} onChange={(characterId) => setDraft({ ...draft, characterId })} goodOnly={spec.goodOnly} notInPlay={spec.notInPlay} prompt="Character" />}
        </div>
      );
    }
    case 'character':
      return <div className={styles.input}><CharacterSelect state={state} value={draft.characterId} onChange={(characterId) => setDraft({ ...draft, characterId })} teams={spec.teams} goodOnly={spec.goodOnly} notInPlay={spec.notInPlay} prompt={spec.prompt} /></div>;
    case 'number':
      return (
        <label className={[styles.input, styles.inline].join(' ')}>
          {spec.prompt}{' '}
          <input type="number" value={draft.number ?? ''} onChange={(event) => setDraft({ ...draft, number: event.target.value === '' ? undefined : Number(event.target.value) })} style={{ width: 100 }} />
        </label>
      );
    case 'yes-no':
      return <div className={styles.input}><YesNo prompt={spec.prompt} value={draft.yesNo} onChange={(yesNo) => setDraft({ ...draft, yesNo })} /></div>;
    case 'statements':
      return null;
    case 'text':
      return (
        <label className={styles.input}>
          {spec.prompt}
          <input type="text" value={draft.text ?? ''} onChange={(event) => setDraft({ ...draft, text: event.target.value })} />
        </label>
      );
  }
}

function YesNo({ prompt, value, onChange }: { prompt: string; value: boolean | undefined; onChange(value: boolean): void }) {
  return (
    <fieldset className={styles.yesNo}>
      <legend>{prompt}</legend>
      <Button size="small" tone={value === true ? 'primary' : 'normal'} aria-pressed={value === true} onClick={() => onChange(true)}>Yes</Button>
      <Button size="small" tone={value === false ? 'primary' : 'normal'} aria-pressed={value === false} onClick={() => onChange(false)}>No</Button>
    </fieldset>
  );
}

interface CharacterSelectProps {
  state: GameState;
  value: string | undefined;
  onChange(characterId: string | undefined): void;
  teams?: string[];
  goodOnly?: boolean;
  notInPlay?: boolean;
  prompt: string;
}

function CharacterSelect({ state, value, onChange, teams, goodOnly, notInPlay, prompt }: CharacterSelectProps) {
  const inPlay = new Set(state.players.map((player) => player.characterId));
  const scriptIds = allRoles().filter((role) => role.edition === state.scriptEdition || state.setupCharacters.some((character) => character.characterId === role.id));
  const pool = (scriptIds.length ? scriptIds : allRoles())
    .filter((role) => !['traveller', 'fabled', 'loric'].includes(role.team))
    .filter((role) => !teams || teams.includes(role.team))
    .filter((role) => !goodOnly || isGoodTeam(role.team))
    .filter((role) => !notInPlay || !inPlay.has(role.id));
  return (
    <label className={styles.inline}>
      {prompt}{' '}
      <select value={value ?? ''} onChange={(event) => onChange(event.target.value || undefined)}>
        <option value="">Choose</option>
        {pool.map((role) => <option key={role.id} value={role.id}>{role.name}{findRole(role.id) && inPlay.has(role.id) ? ' (in play)' : ''}</option>)}
      </select>
      {value && <span className={styles.small}> {roleName(value)}</span>}
    </label>
  );
}
