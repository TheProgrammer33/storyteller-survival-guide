// What a game page shows when there is no game, or the game is in another phase.
// With `showCircle`, the left page keeps the player circle of the game in progress.
import type { ReactNode } from 'react';
import { BookPages } from '../../ui/components/Book';
import { GameLeftPage } from './GameLeftPage';
import styles from './game.module.css';

export function NoGame({ title, children, showCircle = false }: { title: string; children: ReactNode; showCircle?: boolean }) {
  return (
    <BookPages
      leftLabel={showCircle ? 'Player circle' : title}
      rightLabel={`${title} details`}
      left={showCircle ? <GameLeftPage /> : <div className={styles.noGameLeft}><h1 className={styles.phaseTitle}>{title}</h1></div>}
      right={<div className={styles.noGame}>{children}</div>}
    />
  );
}
