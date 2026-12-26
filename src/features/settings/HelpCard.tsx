// The Settings help card: a short overview, the user guide and the shortcut list (spec sections 16 and 6).
import { useState } from 'react';
import { shortcutList } from '../../app/useShortcuts';
import { Button } from '../../ui/components/Button';
import { Dialog } from '../../ui/components/Dialog';
import { SimpleMarkdown } from '../../ui/components/SimpleMarkdown';
import userGuide from '../../../docs/USER_GUIDE.md?raw';
import styles from './settings.module.css';
import { Card } from './SettingsCard';

export function HelpCard() {
  const [guideOpen, setGuideOpen] = useState(false);
  return (
    <Card title="Help">
      <Button tone="primary" onClick={() => setGuideOpen(true)}>Read the user guide</Button>
      <Dialog open={guideOpen} title="User guide" wide onClose={() => setGuideOpen(false)} actions={<Button onClick={() => setGuideOpen(false)}>Close</Button>}>
        <div className={styles.guide}><SimpleMarkdown text={userGuide} skipTitle /></div>
      </Dialog>
      <ul className={styles.help}>
        <li><strong>Setup:</strong> start tonight's game night, pick characters, settle the details, seat players and record who drew what.</li>
        <li><strong>Night:</strong> work down the list, or one step at a time. Enter finishes a step. The site suggests, and never kills anyone without your click.</li>
        <li><strong>Day:</strong> start the timer, record nominations and votes, then end the day.</li>
        <li><strong>Jot it down:</strong> press N anywhere to write a note.</li>
        <li>When the rules leave something open, the site says "Storyteller decides".</li>
      </ul>
      <h3>Keyboard shortcuts</h3>
      <table className={styles.table}>
        <tbody>{shortcutList.map((shortcut) => <tr key={shortcut.keys}><td><kbd>{shortcut.keys}</kbd></td><td>{shortcut.action}</td></tr>)}</tbody>
      </table>
      <p className={styles.small}>Shortcuts are off while you type in a box.</p>
    </Card>
  );
}
