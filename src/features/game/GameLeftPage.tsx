// The left page on Setup, Night, Day and Notes: the player circle with the phase in the middle.
import { useMemo, type ReactNode } from 'react';
import { editionLabels } from '../../official/editions';
import { phaseTitle } from '../../rules/phase';
import { livingPlayers } from '../../rules/status/players';
import { seatViews } from '../../rules/status/seatTags';
import { PlayerCircle, type PlayerCircleProps } from '../../ui/components/PlayerCircle';
import { useGame } from './GameContext';
import styles from './game.module.css';

export function GameLeftPage({ footer, ...circle }: Omit<PlayerCircleProps, 'seats' | 'center'> & { footer?: ReactNode }) {
  const { state, bundle } = useGame();
  const seats = useMemo(() => (state ? seatViews(state) : []), [state]);
  if (!state || !bundle) return null;
  const title = phaseTitle(state.phase);
  const [first, ...rest] = title.split(' ');
  const scriptName = bundle.script?.name ?? editionLabels[bundle.game.scriptId] ?? bundle.game.scriptId;
  return (
    <>
      <PlayerCircle
        seats={seats}
        {...circle}
        center={
          <>
            <h1 className={styles.phaseTitle}>{first} {rest.slice(0, 1).join(' ')}<br />{rest.slice(1).join(' ')}</h1>
            <p className={styles.alive}>{livingPlayers(state).length} of {state.players.length} alive</p>
            {state.ended && <p className={styles.alive}>Game over: {state.ended.winner ?? 'no'} win</p>}
          </>
        }
      />
      <div className={styles.leftFooter}>
        <span>{scriptName}, game {bundle.game.number}</span>
        {footer}
      </div>
    </>
  );
}
