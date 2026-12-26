// Ending a game: the winner, how it ended, and an optional reflection (spec section 14).
import { useState } from 'react';
import { updateGame } from '../../data/gameNights';
import { writeBackupToFolder } from '../../data/backup';
import type { Game } from '../../data/schemas/game';
import type { EngineEvent } from '../../rules/events';
import type { GameState } from '../../rules/types';
import { Button } from '../../ui/components/Button';
import { Dialog } from '../../ui/components/Dialog';
import { Field } from '../../ui/components/Field';

export function EndGameButton({ state, game, dispatch }: { state: GameState; game: Game; dispatch(events: readonly EngineEvent[]): Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [winner, setWinner] = useState<'good' | 'evil' | ''>(state.ended?.winner ?? '');
  const [howEnded, setHowEnded] = useState(state.ended?.reason ?? '');
  const [wentWell, setWentWell] = useState('');
  const [toChange, setToChange] = useState('');
  const needsResult = Boolean(state.ended) && !game.result;
  const save = async () => {
    if (!state.ended) await dispatch([{ type: 'game-end', winner: winner || null, reason: howEnded }]);
    await updateGame(game.id, { status: 'finished', result: { winner: winner || null, howEnded, wentWell, toChange } });
    await writeBackupToFolder(undefined, 'end-of-game').catch(() => undefined);
    setOpen(false);
  };
  return (
    <>
      <Button size="small" tone={needsResult ? 'primary' : 'quiet'} onClick={() => setOpen(true)}>{needsResult ? 'Record the result' : game.result ? 'Edit the result' : 'End the game'}</Button>
      <Dialog open={open || (needsResult && open)} title="End of the game" onClose={() => setOpen(false)} actions={<><Button onClick={() => setOpen(false)}>Cancel</Button><Button tone="primary" onClick={() => void save()}>Save</Button></>}>
        <fieldset style={{ border: 'none', padding: 0, display: 'flex', gap: 16 }}>
          <legend>Who won?</legend>
          {(['good', 'evil', ''] as const).map((value) => (
            <label key={value || 'none'} style={{ display: 'flex', gap: 6, alignItems: 'center', minHeight: 44 }}>
              <input type="radio" name="winner" checked={winner === value} onChange={() => setWinner(value)} /> {value === '' ? 'Not recorded' : value === 'good' ? 'Good' : 'Evil'}
            </label>
          ))}
        </fieldset>
        <Field label="How it ended"><input type="text" value={howEnded} onChange={(event) => setHowEnded(event.target.value)} /></Field>
        <Field label="What went well (optional)"><textarea rows={2} value={wentWell} onChange={(event) => setWentWell(event.target.value)} /></Field>
        <Field label="What to change (optional)"><textarea rows={2} value={toChange} onChange={(event) => setToChange(event.target.value)} /></Field>
      </Dialog>
    </>
  );
}
