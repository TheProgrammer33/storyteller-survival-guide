// Full-screen cards the owner can turn the laptop around to show (spec section 8, Show to player).
import { useEffect, useRef, useState } from 'react';
import { roleName } from '../../official/roles';
import type { ShowCard } from '../../rules/characters/types';
import type { GameState } from '../../rules/types';
import { joinNames } from '../../utils/text';
import { CharacterIcon } from '../../ui/components/CharacterIcon';
import { Button } from '../../ui/components/Button';
import styles from './ShowCardOverlay.module.css';

function cardContent(card: ShowCard, state: GameState) {
  const names = (seats: number[]) => joinNames(seats.map((seat) => state.players.find((player) => player.seat === seat)?.name ?? '?'));
  switch (card.kind) {
    case 'you-are':
      return { heading: 'You are', body: <><CharacterIcon characterId={card.characterId} size={160} /><p className={styles.big}>{roleName(card.characterId)}</p></> };
    case 'this-player-is':
      return { heading: 'This player is', body: <><CharacterIcon characterId={card.characterId} size={160} /><p className={styles.big}>{roleName(card.characterId)}</p></> };
    case 'one-of':
      return { heading: 'This player is one of these', body: <div className={styles.row}>{card.characterIds.map((id) => <div key={id} className={styles.bluff}><CharacterIcon characterId={id} size={150} /><p>{roleName(id)}</p></div>)}</div> };
    case 'selected-you':
      return { heading: 'This character selected you', body: <><CharacterIcon characterId={card.characterId} size={160} /><p className={styles.big}>{roleName(card.characterId)}</p></> };
    case 'minions':
      return { heading: 'These are your Minions', body: <p className={styles.big}>{card.seats.length ? names(card.seats) : 'None'}</p> };
    case 'demon':
      return { heading: 'This is the Demon', body: <p className={styles.big}>{card.seats.length ? names(card.seats) : 'None'}</p> };
    case 'bluffs':
      return { heading: 'These characters are not in play', body: <div className={styles.row}>{card.characterIds.map((id) => <div key={id} className={styles.bluff}><CharacterIcon characterId={id} size={130} /><p>{roleName(id)}</p></div>)}</div> };
    case 'number':
      return { heading: 'Your number', body: <p className={styles.huge}>{card.value}</p> };
    case 'yes-no':
      return { heading: 'Your answer', body: <p className={styles.huge}>{card.value ? 'Yes' : 'No'}</p> };
    case 'text':
      return { heading: '', body: <p className={styles.big}>{card.text}</p> };
  }
}

export function ShowCardOverlay({ cards, state, onClose }: { cards: ShowCard[]; state: GameState; onClose(): void }) {
  const [index, setIndex] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [onClose]);
  const card = cards[index];
  if (!card) return null;
  const content = cardContent(card, state);
  return (
    <div className={styles.overlay} role="dialog" aria-modal="true" aria-label="Show to player" ref={ref} tabIndex={-1}>
      {content.heading && <h2 className={styles.heading}>{content.heading}</h2>}
      <div className={styles.body}>{content.body}</div>
      <div className={styles.nav}>
        {index > 0 && <Button onClick={() => setIndex(index - 1)}>Previous card</Button>}
        {index < cards.length - 1 ? <Button tone="primary" onClick={() => setIndex(index + 1)}>Next card</Button> : <Button tone="primary" onClick={onClose}>Close</Button>}
      </div>
    </div>
  );
}
