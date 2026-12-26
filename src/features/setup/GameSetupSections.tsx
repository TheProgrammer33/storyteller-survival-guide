// The seven setup steps for one game (spec section 7, New game steps), then "Start the first night".
import { useMemo, useState } from 'react';
import { repositories } from '../../data/repositories';
import type { GameBundle } from '../../data/gameSession';
import { appendEvents, appendSeat, saveSeats } from '../../data/gameSession';
import { copySeatsFrom, loadSetIntoGame, playerForName, recentlyUsedCharacters, saveGameAsSet, updateGame } from '../../data/gameNights';
import type { Game, Seat, SetupCharacter } from '../../data/schemas/game';
import { useLive } from '../../data/useLive';
import { baseScriptCharacters, isBaseEdition } from '../../official/editions';
import { findRole, isEvilTeam, isGoodTeam, roleName, teamLabels } from '../../official/roles';
import { analyseSetup } from '../../rules/setup/analysis';
import { bluffOptions, suggestBluffs } from '../../rules/setup/bluffs';
import { detailsFor, marionetteSeatingWarning, missingDetails, type DetailRequest } from '../../rules/setup/details';
import { holderTokenList, planHolders } from '../../rules/setup/holders';
import { tuning } from '../../config/tuning';
import { routeHash } from '../../app/useHashRoute';
import { useAnnounce } from '../../app/announce';
import { Button } from '../../ui/components/Button';
import { CharacterIcon } from '../../ui/components/CharacterIcon';
import { Field } from '../../ui/components/Field';
import { ReviewNote } from '../../ui/components/ReviewNote';
import { Section } from '../../ui/components/Section';
import { Warnings } from '../../ui/components/Warnings';
import { CharacterPicker } from './CharacterPicker';
import { SetsDialog } from './SetsDialog';
import { ZenomancerGoals } from './ZenomancerGoals';
import { noRecord } from '../../utils/empty';
import styles from './Setup.module.css';

type SectionId = 'script' | 'characters' | 'details' | 'holders' | 'players' | 'draw' | 'after';

export interface GameSetupSectionsProps {
  bundle: GameBundle;
  otherGames: Game[];
  drawSeat: number | null;
  setDrawSeat(seat: number | null): void;
}

export function GameSetupSections({ bundle, otherGames, drawSeat, setDrawSeat }: GameSetupSectionsProps) {
  const { game, seats } = bundle;
  const announce = useAnnounce();
  const started = bundle.events.length > 0;
  const [open, setOpen] = useState<SectionId | null>(started ? null : game.characters.length ? 'details' : 'script');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [setsOpen, setSetsOpen] = useState(false);
  const scripts = useLive(() => repositories.scripts.list(), []) ?? [];
  const recent = useLive(() => recentlyUsedCharacters(game.id, tuning.recentGamesForWarnings), [game.id]) ?? noRecord;
  const players = useLive(() => repositories.players.list(), []) ?? [];

  const script = scripts.find((candidate) => candidate.id === game.scriptId);
  const scriptCharacterIds = useMemo(() => {
    if (script) return script.characterIds;
    return isBaseEdition(game.scriptId) ? baseScriptCharacters(game.scriptId) : [];
  }, [script, game.scriptId]);
  const characterIds = game.characters.map((character) => character.characterId);
  const playerCount = game.playerCount ?? seats.filter((seat) => !seat.isTraveller).length;
  const analysis = useMemo(() => analyseSetup(characterIds, playerCount, { numbers: game.setupNumbers, recentlyUsed: recent, fabled: game.fabled }), [characterIds, playerCount, game.setupNumbers, recent, game.fabled]);
  const holders = useMemo(() => planHolders(game.characters, game.setupNumbers), [game.characters, game.setupNumbers]);
  const tokenList = useMemo(() => holderTokenList(holders), [holders]);
  const beforeMissing = missingDetails(game.characters, (id) => findRole(id)?.team, playerCount, 'before');
  const afterMissing = missingDetails(game.characters, (id) => findRole(id)?.team, playerCount, 'after');
  const seatedCharacters = seats.map((seat) => seat.characterId ?? undefined);
  const marionetteWarning = marionetteSeatingWarning(seatedCharacters);
  const unseated = seats.filter((seat) => !seat.isTraveller && !seat.characterId).length;

  const toggle = (id: SectionId) => setOpen((current) => (current === id ? null : id));
  const save = (changes: Partial<Game>) => void updateGame(game.id, changes);

  const setCharacters = (ids: string[]) => {
    const kept = game.characters.filter((character) => ids.includes(character.characterId));
    const added = ids.filter((id) => !kept.some((character) => character.characterId === id)).map((id): SetupCharacter => ({ characterId: id }));
    save({ characters: [...kept, ...added] });
  };

  const setDetail = (characterId: string, changes: Partial<SetupCharacter>) => {
    const characters = game.characters.map((character) => (character.characterId === characterId ? { ...character, ...changes } : character));
    const demon = characters.find((character) => findRole(character.characterId)?.team === 'demon');
    save({ characters, demonBluffs: demon?.bluffs ?? game.demonBluffs });
  };

  const startNight = async () => {
    await appendEvents(game.id, [{ type: 'phase', phase: { kind: 'night', number: 1 } }]);
    window.location.hash = routeHash('night');
  };

  return (
    <div>
      <ReviewNote reasons={game.needsReview} />
      <Section title="1. Script and player count" summary={`${script?.name ?? game.scriptId}, ${playerCount} players`} open={open === 'script'} onToggle={() => toggle('script')} done={Boolean(script) && playerCount >= 5}>
        <Field label="Script">
          <select value={game.scriptId} onChange={(event) => save({ scriptId: event.target.value })}>
            {scripts.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name}</option>)}
          </select>
        </Field>
        <Field label="Players (not counting Travellers)">
          <input type="number" min={tuning.minSeats} max={tuning.maxSeats} value={game.playerCount ?? ''} onChange={(event) => save({ playerCount: event.target.value ? Number(event.target.value) : null })} />
        </Field>
        {playerCount > 0 && playerCount < 7 && <p className={styles.small}>With 5 or 6 players, the Demon and Minions do not get their usual first-night information.</p>}
      </Section>

      <Section
        title="2. Choose characters"
        summary={analysis.tallies.map((tally) => `${teamLabels[tally.team]} ${tally.picked}/${tally.target}`).join(' · ')}
        open={open === 'characters'}
        onToggle={() => toggle('characters')}
        done={characterIds.length > 0 && analysis.tallies.every((tally) => tally.ok)}
      >
        <div className={styles.counts}>
          {analysis.tallies.map((tally) => (
            <span key={tally.team} className={tally.ok ? styles.ok : styles.off}>{teamLabels[tally.team]} {tally.picked} of {tally.target}</span>
          ))}
        </div>
        <div className={styles.chips}>
          {game.characters.map((character) => {
            const team = findRole(character.characterId)?.team;
            return (
              <span key={character.characterId} className={[styles.chip, team && isEvilTeam(team) ? styles.evilChip : ''].join(' ')}>
                <CharacterIcon characterId={character.characterId} size={28} />
                {roleName(character.characterId)}
              </span>
            );
          })}
          {game.fabled.map((id) => <span key={id} className={styles.chip}><CharacterIcon characterId={id} size={28} />{roleName(id)}</span>)}
        </div>
        <Warnings items={analysis.warnings.map((warning) => warning.text)} />
        {analysis.targets.notes.length === 0 && null}
        {characterIds.includes('villageidiot') && (
          <Field label="Extra Village Idiots (0 to 2)" inline>
            <input type="number" min={0} max={2} value={game.setupNumbers.villageidiot ?? 0} onChange={(event) => save({ setupNumbers: { ...game.setupNumbers, villageidiot: Number(event.target.value) } })} />
          </Field>
        )}
        {characterIds.includes('xaan') && (
          <Field label="Xaan: X" inline>
            <input type="number" min={1} max={5} value={game.setupNumbers.xaan ?? ''} onChange={(event) => save({ setupNumbers: { ...game.setupNumbers, xaan: Number(event.target.value) } })} />
          </Field>
        )}
        {characterIds.includes('legion') && (
          <Field label="How many Legion players" inline>
            <input type="number" min={1} max={20} value={game.setupNumbers.legion ?? ''} onChange={(event) => save({ setupNumbers: { ...game.setupNumbers, legion: Number(event.target.value) } })} />
          </Field>
        )}
        <div className={styles.row}>
          <Button tone="primary" onClick={() => setPickerOpen(true)}>Choose characters</Button>
          <Button onClick={() => setSetsOpen(true)}>Load a character set</Button>
          <Button onClick={() => void (async () => {
            const title = window.prompt('Name for this set', `${script?.name ?? ''} ${playerCount} players`.trim());
            if (title) {
              await saveGameAsSet(game, title);
              announce('Saved as a character set.');
            }
          })()} disabled={!characterIds.length}>Save as a set</Button>
        </div>
      </Section>

      <Section title="3. Settle the details" summary={beforeMissing.length ? `${beforeMissing.length} to answer` : 'Nothing missing'} open={open === 'details'} onToggle={() => toggle('details')} done={characterIds.length > 0 && beforeMissing.length === 0}>
        <DetailInputs when="before" game={game} seats={seats} scriptCharacterIds={scriptCharacterIds} playerCount={playerCount} setDetail={setDetail} />
      </Section>

      <Section title="4. Fill the holders" summary={`${tokenList.length} tokens`} open={open === 'holders'} onToggle={() => toggle('holders')}>
        <table className={styles.table}>
          <thead><tr><th>Token</th><th>How many</th><th>Note</th></tr></thead>
          <tbody>
            {holders.tokens.map((token) => (
              <tr key={`${token.standsInFor ?? ''}${token.characterId}`}>
                <td><span className={styles.row}><CharacterIcon characterId={token.characterId} size={28} />{roleName(token.characterId)}</span></td>
                <td>{token.count}</td>
                <td className={styles.small}>{token.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Warnings items={holders.warnings} />
      </Section>

      <Section title="5. Players and seats" summary={`${seats.length} seated`} open={open === 'players'} onToggle={() => toggle('players')} done={seats.length > 0 && seats.filter((seat) => !seat.isTraveller).length === playerCount}>
        <SeatEditor gameId={game.id} seats={seats} playerCount={playerCount} playerNames={players.map((player) => player.name)} otherGames={otherGames} locked={started} />
      </Section>

      <Section title="6. Who drew what" summary={unseated ? `${unseated} not recorded` : seats.length ? 'All recorded' : ''} open={open === 'draw'} onToggle={() => toggle('draw')} done={seats.length > 0 && unseated === 0}>
        <DrawPanel seats={seats} tokenList={tokenList} drawSeat={drawSeat} setDrawSeat={setDrawSeat} />
      </Section>

      <Section title="7. After seating" summary={afterMissing.length ? `${afterMissing.length} to answer` : 'Nothing missing'} open={open === 'after'} onToggle={() => toggle('after')} done={seats.length > 0 && unseated === 0 && afterMissing.length === 0 && !marionetteWarning}>
        <DetailInputs when="after" game={game} seats={seats} scriptCharacterIds={scriptCharacterIds} playerCount={playerCount} setDetail={setDetail} />
        {marionetteWarning && <Warnings items={[marionetteWarning]} />}
        {game.fabled.includes('zenomancer') && seats.length > 0 && <ZenomancerGoals game={game} seats={seats} />}
      </Section>

      <div className={styles.startBar}>
        {started ? (
          <>
            <p>This game has started.</p>
            <Button tone="primary" onClick={() => { window.location.hash = routeHash(bundle.events.length && game.status === 'playing' ? 'night' : 'past'); }}>Go to the game</Button>
          </>
        ) : (
          <>
            <Button tone="primary" size="large" disabled={seats.length < 1} onClick={() => void startNight()}>Start the first night</Button>
            {(unseated > 0 || beforeMissing.length + afterMissing.length > 0) && seats.length > 0 && (
              <span className={styles.small}>{[unseated ? `${unseated} seats have no character yet` : '', beforeMissing.length + afterMissing.length ? `${beforeMissing.length + afterMissing.length} details unanswered` : ''].filter(Boolean).join('; ')}. You can still start.</span>
            )}
          </>
        )}
      </div>

      <CharacterPicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        scriptCharacterIds={scriptCharacterIds}
        chosen={characterIds}
        fabled={game.fabled}
        analysis={analysis}
        onChange={setCharacters}
        onFabledChange={(fabled) => save({ fabled })}
      />
      <SetsDialog open={setsOpen} onClose={() => setSetsOpen(false)} onLoad={(set) => void loadSetIntoGame(set, game.id).then(() => { setSetsOpen(false); announce(`Loaded "${set.title}".`); })} />
    </div>
  );
}

// ---- Step 3 and 7: details ---------------------------------------------------------------------------

function DetailInputs({ when, game, seats, scriptCharacterIds, playerCount, setDetail }: {
  when: 'before' | 'after';
  game: Game;
  seats: Seat[];
  scriptCharacterIds: string[];
  playerCount: number;
  setDetail(characterId: string, changes: Partial<SetupCharacter>): void;
}) {
  const rows = game.characters.flatMap((character) => detailsFor(character.characterId, findRole(character.characterId)?.team, playerCount)
    .filter((request) => request.when === when)
    .map((request) => ({ character, request })));
  if (when === 'after' && seats.length === 0) return <p className={styles.small}>These questions need real players. Add seats first.</p>;
  if (!rows.length) return <p className={styles.small}>The chosen characters need nothing {when === 'before' ? 'before dealing' : 'after seating'}.</p>;
  const notInPlayGood = bluffOptions(scriptCharacterIds, game.characters);
  return (
    <div className={styles.column}>
      {rows.map(({ character, request }) => (
        <DetailInput
          key={`${character.characterId}-${request.field}`}
          character={character}
          request={request}
          seats={seats}
          scriptCharacterIds={scriptCharacterIds}
          bluffChoices={notInPlayGood.map((option) => option.characterId)}
          easyClaims={notInPlayGood.filter((option) => option.easyToClaim).map((option) => option.characterId)}
          onChange={(changes) => setDetail(character.characterId, changes)}
        />
      ))}
    </div>
  );
}

function candidatesFor(request: DetailRequest, scriptCharacterIds: string[], bluffChoices: string[], inPlay: string[]): string[] {
  if (request.field === 'bluffs' || request.field === 'minionBluffs') return bluffChoices;
  return scriptCharacterIds.filter((id) => {
    const team = findRole(id)?.team;
    if (!team) return false;
    if (request.team === 'good') return isGoodTeam(team);
    if (request.team) return team === request.team;
    return true;
  }).filter((id) => request.field !== 'believes' || request.team !== 'townsfolk' || !inPlay.includes(id));
}

function DetailInput({ character, request, seats, scriptCharacterIds, bluffChoices, easyClaims, onChange }: {
  character: SetupCharacter;
  request: DetailRequest;
  seats: Seat[];
  scriptCharacterIds: string[];
  bluffChoices: string[];
  easyClaims: string[];
  onChange(changes: Partial<SetupCharacter>): void;
}) {
  const label = `${roleName(character.characterId)}: ${request.question}`;
  const options = candidatesFor(request, scriptCharacterIds, bluffChoices, []);
  const characterOption = (id: string) => <option key={id} value={id}>{roleName(id)}{easyClaims.includes(id) ? ' (easy to claim)' : ''}</option>;
  const seatOption = (seat: Seat) => <option key={seat.index} value={seat.index}>{seat.name}{seat.characterId ? ` (${roleName(seat.characterId)})` : ''}</option>;

  switch (request.answer) {
    case 'character':
      return (
        <Field label={label}>
          <select value={(character[request.field] as string | undefined) ?? ''} onChange={(event) => onChange({ [request.field]: event.target.value || undefined })}>
            <option value="">Not chosen</option>
            {options.map(characterOption)}
          </select>
        </Field>
      );
    case 'characters': {
      if (request.field === 'minionBluffs') return <Field label={label}><input type="text" value={(character.minionBluffs ?? []).map((list) => list.join(', ')).join(' / ')} readOnly aria-readonly="true" placeholder="Set these on the night, as you show them" /></Field>;
      const current = (character[request.field] as string[] | undefined) ?? [];
      const values = [current[0] ?? '', current[1] ?? '', current[2] ?? ''];
      const setAt = (index: number, value: string) => {
        const next = [...values];
        next[index] = value;
        onChange({ [request.field]: next.filter(Boolean) });
      };
      return (
        <fieldset className={styles.column} style={{ border: 'none', padding: 0, margin: 0 }}>
          <legend className={styles.small}>{label}</legend>
          <div className={styles.row}>
            {values.map((value, index) => (
              <select key={index} value={value} onChange={(event) => setAt(index, event.target.value)} aria-label={`${label}, bluff ${index + 1}`}>
                <option value="">Not chosen</option>
                {options.filter((id) => id === value || !values.includes(id)).map(characterOption)}
              </select>
            ))}
            <Button size="small" onClick={() => onChange({ [request.field]: suggestBluffs(bluffChoices.map((id) => ({ characterId: id, easyToClaim: easyClaims.includes(id) })), Math.floor(Math.random() * 100)) })}>Suggest</Button>
          </div>
        </fieldset>
      );
    }
    case 'seat':
      return (
        <Field label={label}>
          <select value={(character[request.field] as number | undefined) ?? ''} onChange={(event) => {
            const seat = event.target.value === '' ? undefined : Number(event.target.value);
            const name = seats.find((candidate) => candidate.index === seat)?.name;
            const nameField = request.field === 'redHerringSeat' ? { redHerring: name } : request.field === 'grandchildSeat' ? { grandchild: name } : {};
            onChange({ [request.field]: seat, ...nameField });
          }}>
            <option value="">Not chosen</option>
            {seats.map(seatOption)}
          </select>
        </Field>
      );
    case 'seats': {
      const current = (character[request.field] as number[] | undefined) ?? [];
      const values = [current[0], current[1]];
      return (
        <fieldset className={styles.column} style={{ border: 'none', padding: 0, margin: 0 }}>
          <legend className={styles.small}>{label}{character.between?.length ? ` (planned: ${character.between.map(roleName).join(' and ')})` : ''}</legend>
          <div className={styles.row}>
            {values.map((value, index) => (
              <select key={index} value={value ?? ''} aria-label={`${label}, player ${index + 1}`} onChange={(event) => {
                const next = [...values];
                next[index] = event.target.value === '' ? undefined : Number(event.target.value);
                onChange({ [request.field]: next.filter((seat): seat is number => seat !== undefined) });
              }}>
                <option value="">Not chosen</option>
                {seats.map(seatOption)}
              </select>
            ))}
          </div>
        </fieldset>
      );
    }
    case 'number':
    case 'text':
      return (
        <Field label={label}>
          <input type={request.answer === 'number' ? 'number' : 'text'} value={(character[request.field] as string | undefined) ?? ''} onChange={(event) => onChange({ [request.field]: event.target.value })} />
        </Field>
      );
  }
}

// ---- Step 5: players and seats -------------------------------------------------------------------------

function SeatEditor({ gameId, seats, playerCount, playerNames, otherGames, locked }: {
  gameId: string;
  seats: Seat[];
  playerCount: number;
  playerNames: string[];
  otherGames: Game[];
  locked: boolean;
}) {
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [newName, setNewName] = useState('');
  const write = (next: { name: string; playerId: string | null; characterId: string | null; believedId: string | null; isTraveller: boolean; travellerAlignment: 'good' | 'evil' | null }[]) =>
    saveSeats(gameId, next.map((seat, index) => ({ ...seat, index })));
  const current = seats.map((seat) => ({ name: seat.name, playerId: seat.playerId, characterId: seat.characterId, believedId: seat.believedId, isTraveller: seat.isTraveller, travellerAlignment: seat.travellerAlignment }));

  const add = async (name: string, isTraveller = false) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setNewName('');
    const player = await playerForName(trimmed);
    await appendSeat(gameId, { name: player.name, playerId: player.id, characterId: null, believedId: null, isTraveller, travellerAlignment: isTraveller ? 'good' : null });
  };
  const move = (from: number, to: number) => {
    if (to < 0 || to >= current.length) return;
    const next = [...current];
    const [moved] = next.splice(from, 1);
    if (moved) next.splice(to, 0, moved);
    void write(next);
  };
  const firstGame = otherGames.find((other) => other.number === 1) ?? otherGames[0];

  return (
    <div className={styles.column}>
      {locked && <p className={styles.small}>The game has started, so seats are fixed. Changes here would not match the night's history.</p>}
      <ol className={styles.seatList} aria-label="Seats in clockwise order">
        {seats.map((seat, index) => (
          <li
            key={seat.id}
            className={[styles.seatRow, dragIndex === index ? styles.dragging : ''].join(' ')}
            draggable={!locked}
            onDragStart={() => setDragIndex(index)}
            onDragOver={(event) => event.preventDefault()}
            onDrop={() => { if (dragIndex !== null) move(dragIndex, index); setDragIndex(null); }}
            onDragEnd={() => setDragIndex(null)}
          >
            <span className={styles.seatNumber}>{index + 1}</span>
            <input type="text" value={seat.name} disabled={locked} aria-label={`Seat ${index + 1} name`} onChange={(event) => void repositories.seats.update(seat.id, { name: event.target.value })} />
            {seat.isTraveller && <span className={styles.small}>Traveller</span>}
            <button type="button" className={styles.iconButton} disabled={locked || index === 0} onClick={() => move(index, index - 1)} aria-label={`Move ${seat.name} up`}>↑</button>
            <button type="button" className={styles.iconButton} disabled={locked || index === seats.length - 1} onClick={() => move(index, index + 1)} aria-label={`Move ${seat.name} down`}>↓</button>
            <button type="button" className={styles.iconButton} disabled={locked} onClick={() => void write(current.filter((_, other) => other !== index))} aria-label={`Remove ${seat.name}`}>×</button>
          </li>
        ))}
      </ol>
      {!locked && (
        <>
          <div className={styles.row}>
            <input type="text" list="known-players" value={newName} placeholder="Player name" aria-label="New player name" onChange={(event) => setNewName(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); void add(newName); } }} />
            <datalist id="known-players">{playerNames.map((name) => <option key={name} value={name} />)}</datalist>
            <Button size="small" onClick={() => void add(newName)}>Add player</Button>
            <Button size="small" onClick={() => void add(newName, true)}>Add as Traveller</Button>
          </div>
          <p className={styles.small}>{seats.filter((seat) => !seat.isTraveller).length} of {playerCount} players. Drag rows, or use the arrows, to match the seating clockwise.</p>
          {firstGame && <Button size="small" onClick={() => void copySeatsFrom(firstGame.id, gameId)}>Copy seats from game {firstGame.number}</Button>}
        </>
      )}
    </div>
  );
}

// ---- Step 6: who drew what -----------------------------------------------------------------------------

function DrawPanel({ seats, tokenList, drawSeat, setDrawSeat }: {
  seats: Seat[];
  tokenList: { key: string; characterId: string; standsInFor?: string }[];
  drawSeat: number | null;
  setDrawSeat(seat: number | null): void;
}) {
  if (!seats.length) return <p className={styles.small}>Add players first.</p>;
  const claimed = new Map<string, number>();
  for (const seat of seats) {
    if (!seat.characterId) continue;
    const key = seat.believedId && seat.believedId !== seat.characterId ? `${seat.characterId}>${seat.believedId}` : seat.characterId;
    claimed.set(key, (claimed.get(key) ?? 0) + 1);
  }
  const used = new Map<string, number>();
  const available = tokenList.filter((token) => {
    const key = token.standsInFor ? `${token.standsInFor}>${token.characterId}` : token.characterId;
    const count = (used.get(key) ?? 0) + 1;
    used.set(key, count);
    return count > (claimed.get(key) ?? 0);
  });
  const selected = seats.find((seat) => seat.index === drawSeat);
  const assign = async (token: { characterId: string; standsInFor?: string } | null) => {
    if (!selected) return;
    await repositories.seats.update(selected.id, token ? { characterId: token.standsInFor ?? token.characterId, believedId: token.standsInFor ? token.characterId : null } : { characterId: null, believedId: null });
    const next = seats.find((seat) => seat.index > selected.index && !seat.characterId && !seat.isTraveller);
    setDrawSeat(next?.index ?? null);
  };
  return (
    <div className={styles.column}>
      <p className={styles.small}>Select a seat in the circle or below, then the token that player drew. Only unclaimed tokens are offered.</p>
      <div className={styles.chips} role="group" aria-label="Seats">
        {seats.map((seat) => (
          <button key={seat.id} type="button" className={styles.chip} aria-pressed={seat.index === drawSeat} onClick={() => setDrawSeat(seat.index === drawSeat ? null : seat.index)} style={seat.index === drawSeat ? { borderColor: 'var(--ink)', borderWidth: 3 } : undefined}>
            {seat.name}: {seat.characterId ? (seat.believedId && seat.believedId !== seat.characterId ? `${roleName(seat.believedId)} (really ${roleName(seat.characterId)})` : roleName(seat.characterId)) : '—'}
          </button>
        ))}
      </div>
      {selected ? (
        <>
          <h4>{selected.name} drew…</h4>
          <div className={styles.tokens}>
            {available.map((token) => (
              <button key={token.key} type="button" className={styles.token} onClick={() => void assign(token)}>
                <CharacterIcon characterId={token.characterId} size={32} />
                <span>{roleName(token.characterId)}{token.standsInFor ? <span className={styles.small}> (is the {roleName(token.standsInFor)})</span> : null}</span>
              </button>
            ))}
            {selected.characterId && <button type="button" className={styles.token} onClick={() => void assign(null)}>Clear</button>}
          </div>
          {!available.length && <p className={styles.small}>Every token is claimed.</p>}
        </>
      ) : null}
    </div>
  );
}
