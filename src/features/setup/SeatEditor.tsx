// Players and seats: add names, reorder by dragging or arrows, copy from the previous game (spec section 7, step 3).
import { useState } from 'react';
import { repositories } from '../../data/repositories';
import { appendSeat, saveSeats } from '../../data/seatWrites';
import { copySeatsFrom } from '../../data/gameNights';
import { isNameSeated, playerForName, removePlayerFromList, suggestedNames } from '../../data/players';
import type { Game, Player, Seat } from '../../data/schemas/game';
import { useAnnounce } from '../../app/announce';
import { Button } from '../../ui/components/Button';
import { ComboBox } from '../../ui/components/ComboBox';
import styles from './Setup.module.css';

/** The seat list for one game, locked once the game has started. */
export function SeatEditor({ gameId, seats, playerCount, knownPlayers, previousGame, locked }: {
  gameId: string;
  seats: Seat[];
  playerCount: number;
  knownPlayers: Player[];
  previousGame: Game | undefined;
  locked: boolean;
}) {
  const announce = useAnnounce();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [newName, setNewName] = useState('');
  const [nameProblem, setNameProblem] = useState('');
  const seatedNames = seats.map((seat) => seat.name);
  const write = (next: { name: string; playerId: string | null; characterId: string | null; believedId: string | null; isTraveller: boolean; travellerAlignment: 'good' | 'evil' | null }[]) =>
    saveSeats(gameId, next.map((seat, index) => ({ ...seat, index })));
  const current = seats.map((seat) => ({ name: seat.name, playerId: seat.playerId, characterId: seat.characterId, believedId: seat.believedId, isTraveller: seat.isTraveller, travellerAlignment: seat.travellerAlignment }));

  const add = async (name: string, isTraveller = false) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (isNameSeated(trimmed, seatedNames)) {
      setNameProblem(`${trimmed} is already in this game. Add something to tell them apart, such as "${trimmed} B".`);
      return;
    }
    setNameProblem('');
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
  const removeFromList = async (name: string) => {
    await removePlayerFromList(name);
    announce(`Took ${name} off the name list. Type the name again to bring it back.`);
  };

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
            <ComboBox
              value={newName}
              options={suggestedNames(knownPlayers, seatedNames)}
              label="New player name"
              placeholder="Player name"
              onChange={(name) => { setNewName(name); setNameProblem(''); }}
              onSubmit={(name) => void add(name)}
              onRemoveOption={(name) => void removeFromList(name)}
              removeLabel={(name) => `Take ${name} off the name list`}
            />
            <Button size="small" onClick={() => void add(newName)}>Add player</Button>
            <Button size="small" onClick={() => void add(newName, true)}>Add as Traveller</Button>
          </div>
          {nameProblem && <p className={styles.off} role="alert">{nameProblem}</p>}
          <p className={styles.small}>{seats.filter((seat) => !seat.isTraveller).length} of {playerCount} players. Drag rows, or use the arrows, to match the seating clockwise.</p>
          {previousGame && <Button size="small" onClick={() => void copySeatsFrom(previousGame.id, gameId)}>Copy seats from game {previousGame.number}</Button>}
        </>
      )}
    </div>
  );
}
