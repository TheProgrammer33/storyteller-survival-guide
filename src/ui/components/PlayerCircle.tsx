// The player circle: seats clockwise from the top, sized to fit 5 to 20 (spec section 6, Player circle).
// Selecting a seat answers the current question; with no question it opens that player's panel.
import type { ReactNode } from 'react';
import { roleName } from '../../official/roles';
import { CharacterIcon } from './CharacterIcon';
import type { SeatView } from '../../rules/status/seatTags';
import styles from './PlayerCircle.module.css';

export interface PlayerCircleProps {
  seats: SeatView[];
  center?: ReactNode;
  /** Seats that are highlighted (the player acting now). */
  activeSeats?: number[];
  /** Text shown when the pointer rests on a seat, such as the character's ability. */
  seatHint?: (seat: SeatView) => string | undefined;
  selectedSeats?: number[];
  /** When set, seats are buttons. The label says what selecting does, for screen readers. */
  onSelect?(seat: number): void;
  selectLabel?: string;
  disabledSeats?: number[];
  showCharacters?: boolean;
  /** Draw each character's icon in its seat, like a token in the grimoire (used by the quiz). */
  showIcons?: boolean;
  /** Show each tag as its own reminder token under the seat instead of one combined line. */
  tagsAsTokens?: boolean;
}

function characterLine(seat: SeatView): { main: string; extra: string | null } {
  if (!seat.characterId) return { main: seat.isTraveller ? 'Traveller' : '', extra: null };
  if (seat.believedId && seat.believedId !== seat.characterId) {
    return { main: roleName(seat.believedId), extra: `really ${roleName(seat.characterId)}` };
  }
  return { main: roleName(seat.characterId), extra: null };
}

export function PlayerCircle({ seats, center, activeSeats = [], selectedSeats = [], onSelect, selectLabel, disabledSeats = [], showCharacters = true, showIcons = false, tagsAsTokens = false, seatHint }: PlayerCircleProps) {
  const count = Math.max(seats.length, 1);
  const size = Math.min(22, (2 * Math.PI * 38) / count * 0.82);
  const radius = 50 - size / 2 - 3;
  return (
    <div className={styles.frame}>
      <div className={[styles.circle, showIcons ? styles.withIcons : ''].join(' ')} style={{ ['--seat-size' as string]: `${size}%` }}>
        <svg className={styles.ring} viewBox="0 0 100 100" aria-hidden="true">
          <circle cx="50" cy="50" r={radius} />
        </svg>
        <div className={styles.center}>{center}</div>
        <ol className={styles.seats} aria-label="Seats, clockwise">
          {seats.map((seat, index) => {
            const angle = (index / count) * 2 * Math.PI;
            const left = 50 + radius * Math.sin(angle);
            const top = 50 - radius * Math.cos(angle);
            const line = characterLine(seat);
            const evil = seat.alignment === 'evil';
            const classes = [
              styles.seat,
              evil ? styles.evil : styles.good,
              seat.dead ? styles.dead : '',
              activeSeats.includes(seat.seat) ? styles.active : '',
              selectedSeats.includes(seat.seat) ? styles.selected : '',
            ].join(' ');
            const description = [
              seat.name,
              showCharacters && line.main ? line.main : '',
              showCharacters && line.extra ? line.extra : '',
              showCharacters ? (evil ? 'evil' : 'good') : '',
              seat.dead ? (seat.ghostVoteAvailable ? 'dead, ghost vote unused' : 'dead, ghost vote used') : '',
              seat.tagLine,
              activeSeats.includes(seat.seat) && !selectedSeats.includes(seat.seat) ? 'highlighted' : '',
              selectedSeats.includes(seat.seat) ? 'selected' : '',
            ].filter(Boolean).join(', ');
            const content = (
              <>
                {showIcons && showCharacters && seat.characterId && <span className={styles.icon}><CharacterIcon characterId={seat.characterId} size={64} alignment={evil ? 'evil' : 'good'} /></span>}
                <span className={styles.name}>{seat.name}</span>
                {showCharacters && line.main && <span className={styles.character}>{line.main}</span>}
                {showCharacters && line.extra && <span className={styles.extra}>{line.extra}</span>}
                {showCharacters && evil && <span className={styles.evilMark} aria-hidden="true">◆</span>}
                {seat.dead && <span className={styles.ghost} aria-hidden="true">{seat.ghostVoteAvailable ? '✝ vote' : '✝'}</span>}
              </>
            );
            return (
              <li key={seat.seat} className={styles.slot} style={{ left: `${left}%`, top: `${top}%` }}>
                {onSelect ? (
                  <button
                    type="button"
                    className={classes}
                    onClick={() => onSelect(seat.seat)}
                    disabled={disabledSeats.includes(seat.seat)}
                    aria-pressed={selectedSeats.includes(seat.seat)}
                    aria-label={selectLabel ? `${selectLabel}: ${description}` : description}
                    data-seat={seat.seat}
                  >
                    {content}
                  </button>
                ) : (
                  <div className={classes} aria-label={description} role="img" data-seat={seat.seat} title={seatHint?.(seat)}>{content}</div>
                )}
                {seat.tagLine && !tagsAsTokens && <span className={styles.tag} aria-hidden="true">{seat.tagLine}</span>}
                {tagsAsTokens && seat.tags.length > 0 && (
                  <span className={styles.tokens} aria-hidden="true">{seat.tags.map((tag) => <span key={tag} className={styles.token}>{tag}</span>)}</span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
