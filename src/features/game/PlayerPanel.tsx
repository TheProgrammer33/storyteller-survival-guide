// A player's panel: character, status, effects and tags, with manual corrections (spec section 6 and 11).
import { useState } from 'react';
import { allRoles, findRole, roleName } from '../../official/roles';
import { activeEffects, effectPauseReason } from '../../rules/status/effects';
import { impairmentOf } from '../../rules/status/impairment';
import { seatTags } from '../../rules/status/seatTags';
import { Button } from '../../ui/components/Button';
import { CharacterIcon } from '../../ui/components/CharacterIcon';
import { Dialog } from '../../ui/components/Dialog';
import { useGame } from './GameContext';
import styles from './PlayerPanel.module.css';

export function PlayerPanel({ seat, onClose }: { seat: number | null; onClose(): void }) {
  const { state, dispatch } = useGame();
  const [tag, setTag] = useState('');
  const [newCharacter, setNewCharacter] = useState('');
  const player = state?.players.find((candidate) => candidate.seat === seat);
  if (!state || !player || seat === null) return <Dialog open={false} title="" onClose={onClose}>{null}</Dialog>;
  const impairment = impairmentOf(state, seat);
  const working = activeEffects(state).filter((effect) => effect.target === seat);
  const paused = state.effects.filter((effect) => effect.target === seat && !working.some((active) => active.id === effect.id));
  const deaths = state.deaths.filter((death) => death.seat === seat);
  return (
    <Dialog open title={player.name} onClose={onClose}>
      <div className={styles.header}>
        {player.characterId && <CharacterIcon characterId={player.characterId} size={64} alignment={player.alignment} />}
        <div>
          <p className={styles.character}>{player.characterId ? roleName(player.characterId) : 'No character recorded'}{player.believedId && player.believedId !== player.characterId ? `, thinks they are the ${roleName(player.believedId)}` : ''}</p>
          <p>{player.alignment === 'evil' ? 'Evil' : 'Good'} · {player.alive ? 'Alive' : 'Dead'}{!player.alive ? (player.ghostVoteUsed ? ', ghost vote used' : ', ghost vote unused') : ''}{player.isTraveller ? ' · Traveller' : ''}</p>
          {player.characterId && <p className={styles.ability}>{findRole(player.characterId)?.ability}</p>}
        </div>
      </div>
      {seatTags(state, player).length > 0 && <p><strong>Now:</strong> {seatTags(state, player).join(', ')}</p>}
      {[...impairment.poisoned.map((reason) => `Poisoned: ${reason}`), ...impairment.drunk.map((reason) => `Drunk: ${reason}`)].map((line) => <p key={line} className={styles.small}>{line}</p>)}
      {working.length > 0 && (
        <>
          <h3>Effects</h3>
          <ul className={styles.list}>
            {working.map((effect) => (
              <li key={effect.id}>
                {effect.label}{effect.endsAt ? ` (ends at ${effect.endsAt.at} ${effect.endsAt.number})` : ''}
                {state.effects.some((stored) => stored.id === effect.id) && <Button size="small" tone="quiet" onClick={() => void dispatch([{ type: 'effect-end', effectId: effect.id }])}>Remove</Button>}
              </li>
            ))}
          </ul>
        </>
      )}
      {paused.length > 0 && (
        <ul className={styles.list}>
          {paused.map((effect) => <li key={effect.id} className={styles.small}>{effect.label}: paused, {effectPauseReason(state, effect) ?? 'not active'}</li>)}
        </ul>
      )}
      {deaths.length > 0 && <p className={styles.small}>{deaths.map((death) => `Died ${death.phase.kind} ${death.phase.number} (${death.cause}${death.sourceCharacterId ? `, ${roleName(death.sourceCharacterId)}` : ''}).`).join(' ')}</p>}
      <h3>Corrections</h3>
      <div className={styles.row}>
        {player.alive
          ? <Button size="small" tone="danger" onClick={() => void dispatch([{ type: 'death', seat, cause: 'storyteller' }])}>Mark dead</Button>
          : <Button size="small" onClick={() => void dispatch([{ type: 'revive', seat, reason: 'Storyteller' }])}>Bring back to life</Button>}
        {!player.alive && <Button size="small" onClick={() => void dispatch([{ type: 'ghost-vote', seat, used: !player.ghostVoteUsed }])}>{player.ghostVoteUsed ? 'Give back ghost vote' : 'Use ghost vote'}</Button>}
        <Button size="small" onClick={() => void dispatch([{ type: 'alignment', seat, alignment: player.alignment === 'good' ? 'evil' : 'good' }])}>Make {player.alignment === 'good' ? 'evil' : 'good'}</Button>
        <Button size="small" onClick={() => void dispatch([{ type: 'ability-used', seat, used: !player.abilityUsed }])}>{player.abilityUsed ? 'Ability not used' : 'Ability used'}</Button>
      </div>
      <div className={styles.row}>
        <select value={newCharacter} onChange={(event) => setNewCharacter(event.target.value)} aria-label="New character">
          <option value="">Change character to…</option>
          {allRoles().filter((role) => !['fabled', 'loric'].includes(role.team)).map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
        </select>
        <Button size="small" disabled={!newCharacter} onClick={() => void dispatch([{ type: 'character', seat, characterId: newCharacter, believedId: null }]).then(() => setNewCharacter(''))}>Change</Button>
      </div>
      <div className={styles.row}>
        <input type="text" value={tag} placeholder="Add a tag, such as Mad or Safe" aria-label="New tag" onChange={(event) => setTag(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter' && tag.trim()) { void dispatch([{ type: 'tag', seat, tag: tag.trim(), on: true }]); setTag(''); } }} />
        <Button size="small" disabled={!tag.trim()} onClick={() => { void dispatch([{ type: 'tag', seat, tag: tag.trim(), on: true }]); setTag(''); }}>Add tag</Button>
      </div>
      {player.tags.length > 0 && (
        <div className={styles.row}>
          {player.tags.map((existing) => <Button key={existing} size="small" onClick={() => void dispatch([{ type: 'tag', seat, tag: existing, on: false }])}>Remove "{existing}"</Button>)}
        </div>
      )}
    </Dialog>
  );
}
