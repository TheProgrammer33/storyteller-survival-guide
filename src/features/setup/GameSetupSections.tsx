// The setup steps for one game (spec section 7, New game steps), then "Start the first night".
import { useMemo, useState } from 'react';
import { repositories } from '../../data/repositories';
import type { GameBundle } from '../../data/gameSession';
import { appendEvents } from '../../data/gameSession';
import { previousGame, recentlyUsedCharacters, updateGame } from '../../data/gameNights';
import type { Game, SetupCharacter } from '../../data/schemas/game';
import { useLive } from '../../data/useLive';
import { editionLabels } from '../../official/editions';
import { findRole, roleName } from '../../official/roles';
import { analyseSetup } from '../../rules/setup/analysis';
import { marionetteSeatingWarning, missingDetails } from '../../rules/setup/details';
import { holderTokenList, planHolders } from '../../rules/setup/holders';
import { withDetail } from '../../rules/setup/setCharacters';
import { tuning } from '../../config/tuning';
import { routeHash } from '../../app/useHashRoute';
import { CharacterIcon } from '../../ui/components/CharacterIcon';
import { Button } from '../../ui/components/Button';
import { ReviewNote } from '../../ui/components/ReviewNote';
import { Section } from '../../ui/components/Section';
import { Warnings } from '../../ui/components/Warnings';
import { DetailInputs } from '../game/SetupDetails';
import { useScriptCharacters } from '../game/useScriptCharacters';
import { DrawPanel } from './DrawPanel';
import { SeatEditor } from './SeatEditor';
import { SetChoice } from './SetChoice';
import { ZenomancerGoals } from './ZenomancerGoals';
import { noRecord } from '../../utils/empty';
import styles from './Setup.module.css';

type SectionId = 'set' | 'holders' | 'players' | 'draw' | 'after';

export interface GameSetupSectionsProps {
  bundle: GameBundle;
  gamesTonight: Game[];
  drawSeat: number | null;
  setDrawSeat(seat: number | null): void;
}

export function GameSetupSections({ bundle, gamesTonight, drawSeat, setDrawSeat }: GameSetupSectionsProps) {
  const { game, seats } = bundle;
  const started = bundle.events.length > 0;
  const [open, setOpen] = useState<SectionId | null>(started ? null : game.characters.length ? 'players' : 'set');
  const { script, scriptCharacterIds } = useScriptCharacters(game.scriptId);
  const recent = useLive(() => recentlyUsedCharacters(game.id, tuning.recentGamesForWarnings), [game.id]) ?? noRecord;
  const players = useLive(() => repositories.players.list(), []) ?? [];

  const characterIds = game.characters.map((character) => character.characterId);
  const playerCount = game.playerCount ?? seats.filter((seat) => !seat.isTraveller).length;
  const analysis = useMemo(() => analyseSetup(characterIds, playerCount, { numbers: game.setupNumbers, recentlyUsed: recent, fabled: game.fabled }), [characterIds, playerCount, game.setupNumbers, recent, game.fabled]);
  const holders = useMemo(() => planHolders(game.characters, game.setupNumbers), [game.characters, game.setupNumbers]);
  const tokenList = useMemo(() => holderTokenList(holders), [holders]);
  const beforeMissing = missingDetails(game.characters, (id) => findRole(id)?.team, playerCount, 'before');
  const afterMissing = missingDetails(game.characters, (id) => findRole(id)?.team, playerCount, 'after');
  const marionetteWarning = marionetteSeatingWarning(seats.map((seat) => seat.characterId ?? undefined));
  const unseated = seats.filter((seat) => !seat.isTraveller && !seat.characterId).length;
  const scriptName = script?.name ?? editionLabels[game.scriptId] ?? game.scriptId;

  const toggle = (id: SectionId) => setOpen((current) => (current === id ? null : id));
  const setDetail = (characterId: string, changes: Partial<SetupCharacter>) => void updateGame(game.id, withDetail(game.characters, characterId, changes, game.demonBluffs));
  const startNight = async () => {
    await appendEvents(game.id, [{ type: 'phase', phase: { kind: 'night', number: 1 } }]);
    window.location.hash = routeHash('night');
  };
  const unanswered = beforeMissing.length + afterMissing.length;

  return (
    <div>
      <ReviewNote reasons={game.needsReview} />
      <Section title="1. Character set" summary={characterIds.length ? `${scriptName}, ${playerCount} players` : 'Not chosen'} open={open === 'set'} onToggle={() => toggle('set')} done={characterIds.length > 0 && analysis.tallies.every((tally) => tally.ok) && beforeMissing.length === 0}>
        <SetChoice game={game} started={started} playerCount={playerCount} scriptName={scriptName} analysis={analysis} />
      </Section>

      <Section title="2. Fill the holders" summary={`${tokenList.length} tokens`} open={open === 'holders'} onToggle={() => toggle('holders')}>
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

      <Section title="3. Players and seats" summary={`${seats.length} seated`} open={open === 'players'} onToggle={() => toggle('players')} done={seats.length > 0 && seats.filter((seat) => !seat.isTraveller).length === playerCount}>
        <SeatEditor gameId={game.id} seats={seats} playerCount={playerCount} knownPlayers={players} previousGame={previousGame(game, gamesTonight)} locked={started} />
      </Section>

      <Section title="4. Who drew what" summary={unseated ? `${unseated} not recorded` : seats.length ? 'All recorded' : ''} open={open === 'draw'} onToggle={() => toggle('draw')} done={seats.length > 0 && unseated === 0}>
        <DrawPanel seats={seats} tokenList={tokenList} drawSeat={drawSeat} setDrawSeat={setDrawSeat} />
      </Section>

      <Section title="5. After seating" summary={afterMissing.length ? `${afterMissing.length} to answer` : 'Nothing missing'} open={open === 'after'} onToggle={() => toggle('after')} done={seats.length > 0 && unseated === 0 && afterMissing.length === 0 && !marionetteWarning}>
        <DetailInputs when="after" characters={game.characters} seats={seats} scriptCharacterIds={scriptCharacterIds} playerCount={playerCount} setDetail={setDetail} />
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
            {(unseated > 0 || unanswered > 0) && seats.length > 0 && (
              <span className={styles.small}>{[unseated ? `${unseated} seats have no character yet` : '', unanswered ? `${unanswered} details unanswered` : ''].filter(Boolean).join('; ')}. You can still start.</span>
            )}
          </>
        )}
      </div>
    </div>
  );
}
