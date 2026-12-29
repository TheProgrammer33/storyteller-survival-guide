// The setup questions each chosen character needs, for a character set or a game (spec section 7, Details to ask for).
import type { Seat, SetupCharacter } from '../../data/schemas/game';
import { findRole, isGoodTeam, roleName } from '../../official/roles';
import { bluffOptions, suggestBluffs } from '../../rules/setup/bluffs';
import { detailsFor, type DetailRequest } from '../../rules/setup/details';
import { Button } from '../../ui/components/Button';
import { Field } from '../../ui/components/Field';
import styles from './SetupDetails.module.css';

/** The setup questions for chosen characters, asked before dealing or after seating (spec section 7). */
export function DetailInputs({ when, characters, seats, scriptCharacterIds, playerCount, setDetail }: {
  when: 'before' | 'after';
  characters: SetupCharacter[];
  seats: Seat[];
  scriptCharacterIds: string[];
  playerCount: number;
  setDetail(characterId: string, changes: Partial<SetupCharacter>): void;
}) {
  const rows = characters.flatMap((character) => detailsFor(character.characterId, findRole(character.characterId)?.team, playerCount)
    .filter((request) => request.when === when)
    .map((request) => ({ character, request })));
  if (when === 'after' && seats.length === 0) return <p className={styles.small}>These questions need real players. Add seats first.</p>;
  if (!characters.length) return <p className={styles.small}>Choose characters first.</p>;
  if (!rows.length) return <p className={styles.small}>The chosen characters need nothing {when === 'before' ? 'before dealing' : 'after seating'}.</p>;
  const notInPlayGood = bluffOptions(scriptCharacterIds, characters);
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
        <fieldset className={styles.group}>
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
        <fieldset className={styles.group}>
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
