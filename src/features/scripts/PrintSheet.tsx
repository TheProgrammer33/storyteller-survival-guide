// The printable player sheet: icons, abilities, jinxes, house-rule text, script name and the Community Created
// Content logo, on Letter or A4, clean in black and white (spec sections 4 and 12).
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { repositories } from '../../data/repositories';
import type { Script } from '../../data/schemas/content';
import { useLive } from '../../data/useLive';
import { jinxesAmong } from '../../official/jinxes';
import { characterTypes, findRole, roleName, teamLabels } from '../../official/roles';
import { orderForNight } from '../../official/nightOrder';
import type { Team } from '../../official/schemas';
import { siteInfo } from '../../config/site';
import { baseCounts } from '../../rules/setup/counts';
import { Button } from '../../ui/components/Button';
import { CharacterIcon } from '../../ui/components/CharacterIcon';
import { Dialog } from '../../ui/components/Dialog';
import styles from './print.module.css';

type Paper = 'letter' | 'a4';

export function PrintDialog({ script, onClose }: { script: Script; onClose(): void }) {
  const [paper, setPaper] = useState<Paper>('letter');
  const [showCounts, setShowCounts] = useState(true);
  const [showNightOrder, setShowNightOrder] = useState(false);
  const house = useLive(() => repositories.houseCharacters.list(), []) ?? [];
  const available = house.filter((item) => script.characterIds.includes(item.baseId));
  const [houseIds, setHouseIds] = useState<string[]>(script.houseRuleIds);
  const [printing, setPrinting] = useState(false);

  useEffect(() => {
    if (!printing) return undefined;
    const style = document.createElement('style');
    style.textContent = `@page { size: ${paper === 'a4' ? 'A4' : 'letter'}; margin: 12mm; }`;
    document.head.append(style);
    document.body.classList.add('printing-sheet');
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    const timer = window.setTimeout(() => window.print(), 50);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('afterprint', done);
      document.body.classList.remove('printing-sheet');
      style.remove();
    };
  }, [printing, paper]);

  const print = () => {
    if (script.source !== 'official') void repositories.scripts.update(script.id, { houseRuleIds: houseIds });
    setPrinting(true);
  };

  return (
    <>
      <Dialog open title="Print player sheet" onClose={onClose} actions={<><Button onClick={onClose}>Close</Button><Button tone="primary" onClick={print}>Print</Button></>}>
        <fieldset className={styles.options}>
          <legend>Paper</legend>
          <label><input type="radio" name="paper" checked={paper === 'letter'} onChange={() => setPaper('letter')} /> Letter</label>
          <label><input type="radio" name="paper" checked={paper === 'a4'} onChange={() => setPaper('a4')} /> A4</label>
        </fieldset>
        <label className={styles.option}><input type="checkbox" checked={showCounts} onChange={(event) => setShowCounts(event.target.checked)} /> Show player counts</label>
        <label className={styles.option}><input type="checkbox" checked={showNightOrder} onChange={(event) => setShowNightOrder(event.target.checked)} /> Show night order</label>
        {available.length > 0 && (
          <fieldset className={styles.options}>
            <legend>House rules to print</legend>
            {available.map((item) => (
              <label key={item.id}><input type="checkbox" checked={houseIds.includes(item.id)} onChange={(event) => setHouseIds(event.target.checked ? [...houseIds.filter((id) => house.find((other) => other.id === id)?.baseId !== item.baseId), item.id] : houseIds.filter((id) => id !== item.id))} /> {item.title || item.name}</label>
            ))}
          </fieldset>
        )}
        <p>Prints in black and white. Choose "Save as PDF" in the print window to keep a copy.</p>
      </Dialog>
      {createPortal(<PlayerSheet script={script} houseIds={houseIds} showCounts={showCounts} showNightOrder={showNightOrder} />, document.body)}
    </>
  );
}

export function PlayerSheet({ script, houseIds, showCounts, showNightOrder }: { script: Script; houseIds: string[]; showCounts: boolean; showNightOrder: boolean }) {
  const house = useLive(() => repositories.houseCharacters.list(), []) ?? [];
  const chosenHouse = house.filter((item) => houseIds.includes(item.id));
  const officialIds = script.characterIds.filter((id) => findRole(id));
  const jinxes = jinxesAmong(officialIds);
  const teams: Team[] = [...characterTypes, 'traveller', 'fabled'];
  const counts = Array.from({ length: 11 }, (_, index) => index + 5).map((players) => ({ players, ...baseCounts(players) }));
  return (
    <div className={styles.sheet} aria-hidden="true">
      <header className={styles.header}>
        <h1>{script.name}</h1>
        {script.author && <p>by {script.author}</p>}
      </header>
      {teams.map((team) => {
        const ids = script.characterIds.filter((id) => findRole(id)?.team === team);
        const custom = script.customCharacters.filter((character) => character.team === team);
        if (!ids.length && !custom.length) return null;
        return (
          <section key={team} className={styles.team}>
            <h2>{teamLabels[team]}</h2>
            <ul>
              {ids.map((id) => {
                const houseVersion = chosenHouse.find((item) => item.baseId === id);
                return (
                  <li key={id}>
                    <CharacterIcon characterId={id} size={34} />
                    <span><strong>{houseVersion?.title || roleName(id)}</strong>{houseVersion ? ' (house rule)' : ''}: {houseVersion?.ability ?? findRole(id)?.ability}</span>
                  </li>
                );
              })}
              {custom.map((character) => <li key={String(character.id)}><span><strong>{String(character.name ?? character.id)}</strong>: {String(character.ability ?? '')}</span></li>)}
            </ul>
          </section>
        );
      })}
      {jinxes.length > 0 && (
        <section className={styles.team}>
          <h2>Jinxes</h2>
          <ul>{jinxes.map((jinx) => <li key={`${jinx.firstId}${jinx.secondId}`}><span><strong>{roleName(jinx.firstId)} and {roleName(jinx.secondId)}:</strong> {jinx.reason}</span></li>)}</ul>
        </section>
      )}
      {showNightOrder && (
        <section className={styles.nightOrder}>
          <div><h2>First night</h2><p>{orderForNight(officialIds, true).filter((id) => findRole(id)?.firstNightReminder).map(roleName).join(', ')}</p></div>
          <div><h2>Other nights</h2><p>{orderForNight(officialIds, false).filter((id) => findRole(id)?.otherNightReminder).map(roleName).join(', ')}</p></div>
        </section>
      )}
      {showCounts && (
        <table className={styles.counts}>
          <tbody>
            <tr><th>Players</th>{counts.map((row) => <td key={row.players}>{row.players}</td>)}</tr>
            <tr><th>Townsfolk</th>{counts.map((row) => <td key={row.players}>{row.townsfolk}</td>)}</tr>
            <tr><th>Outsiders</th>{counts.map((row) => <td key={row.players}>{row.outsider}</td>)}</tr>
            <tr><th>Minions</th>{counts.map((row) => <td key={row.players}>{row.minion}</td>)}</tr>
            <tr><th>Demons</th>{counts.map((row) => <td key={row.players}>{row.demon}</td>)}</tr>
          </tbody>
        </table>
      )}
      <footer className={styles.footer}>
        <img src="./community/ccc-parchment.png" alt="Community Created Content" className={styles.ccc} />
        <p>{siteInfo.disclaimer}</p>
      </footer>
    </div>
  );
}
