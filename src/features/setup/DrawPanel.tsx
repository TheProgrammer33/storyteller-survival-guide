// Who drew what: pick a seat, then the token that player drew (spec section 7, step 4).
import { repositories } from '../../data/repositories';
import type { Seat } from '../../data/schemas/game';
import { roleName } from '../../official/roles';
import { CharacterIcon } from '../../ui/components/CharacterIcon';
import styles from './Setup.module.css';

/** Records each seat's character from the unclaimed holder tokens. */
export function DrawPanel({ seats, tokenList, drawSeat, setDrawSeat }: {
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
