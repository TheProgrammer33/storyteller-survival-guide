// The app frame: desk, book, ribbons, cover, theme, shortcuts and the open tab.
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSettings } from '../data/settingsStore';
import { ensureOfficialScripts } from '../data/officialScripts';
import { ensureBundledContent } from '../data/bundledContent';
import { ErrorBoundary } from './ErrorBoundary';
import { dailyBackupIfDue, requestPersistentStorage } from '../data/backup';
import { Ribbons } from '../ui/components/Ribbons';
import { Dialog } from '../ui/components/Dialog';
import { GameProvider, useGame } from '../features/game/GameContext';
import { JotDialog } from '../features/notes/JotDialog';
import { SoundProvider } from '../features/sound/SoundContext';
import { TimerProvider, useTimer } from '../features/day/TimerContext';
import { formatClock } from '../utils/time';
import { AnnounceProvider, useAnnounce } from './announce';
import { Cover } from './Cover';
import { PageShortcutProvider, type PageShortcuts } from './pageShortcuts';
import { tabs, type TabId } from './tabs';
import { useHashRoute } from './useHashRoute';
import { shortcutList, useShortcuts } from './useShortcuts';
import styles from './App.module.css';

const SetupTab = lazy(() => import('../features/setup/SetupTab'));
const NightTab = lazy(() => import('../features/night/NightTab'));
const DayTab = lazy(() => import('../features/day/DayTab'));
const NotesTab = lazy(() => import('../features/notes/NotesTab'));
const CharactersTab = lazy(() => import('../features/characters/CharactersTab'));
const ScriptsTab = lazy(() => import('../features/scripts/ScriptsTab'));
const SetsTab = lazy(() => import('../features/sets/SetsTab'));
const ReadAloudTab = lazy(() => import('../features/readAloud/ReadAloudTab'));
const QuizTab = lazy(() => import('../features/quiz/QuizTab'));
const PastGamesTab = lazy(() => import('../features/past/PastGamesTab'));
const SettingsTab = lazy(() => import('../features/settings/SettingsTab'));

const tabComponents: Record<TabId, React.ComponentType<{ detail: string[] }>> = {
  setup: SetupTab,
  night: NightTab,
  day: DayTab,
  notes: NotesTab,
  characters: CharactersTab,
  scripts: ScriptsTab,
  sets: SetsTab,
  read: ReadAloudTab,
  quiz: QuizTab,
  past: PastGamesTab,
  settings: SettingsTab,
};

export function App() {
  return (
    <ErrorBoundary>
      <AnnounceProvider>
        <GameProvider>
          <SoundProvider>
            <TimerProvider>
              <Frame />
            </TimerProvider>
          </SoundProvider>
        </GameProvider>
      </AnnounceProvider>
    </ErrorBoundary>
  );
}

function useTheme(): void {
  const settings = useSettings();
  const { state } = useGame();
  const dark = settings.theme === 'dark' || (settings.theme === 'follow-game' && state?.phase.kind === 'night');
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  }, [dark]);
}

function Frame() {
  useTheme();
  const [route, navigate] = useHashRoute();
  const game = useGame();
  const announce = useAnnounce();
  const timer = useTimer();
  const [closed, setClosed] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [jotOpen, setJotOpen] = useState(false);
  const pageShortcuts = useRef<PageShortcuts>({});
  const coverChecked = useRef(false);

  useEffect(() => {
    void ensureOfficialScripts();
    void ensureBundledContent();
    void requestPersistentStorage().catch(() => undefined);
    void dailyBackupIfDue().then((result) => {
      if (result === 'needs-permission') announce('Backups need folder permission again. See Settings.');
    }).catch(() => undefined);
  }, [announce]);

  // The cover appears whenever the app is opened with a game in progress.
  useEffect(() => {
    if (coverChecked.current || game.loading) return;
    coverChecked.current = true;
    if (game.bundle?.game.status === 'playing') setClosed(true);
  }, [game.loading, game.bundle]);

  const undo = useCallback(async () => {
    if (pageShortcuts.current.onUndo) {
      pageShortcuts.current.onUndo();
      return;
    }
    const count = await game.undo();
    announce(count ? 'Undone.' : 'Nothing to undo.');
  }, [game, announce]);

  useShortcuts({
    onEscape: () => {
      // Escape pressed before the game has loaded counts as opening the book, so the cover doesn't appear late.
      if (!coverChecked.current) {
        coverChecked.current = true;
        return;
      }
      setClosed((value) => !value);
    },
    onTab: (index) => {
      const tab = tabs[index];
      if (tab && !closed) navigate(tab.id);
    },
    onJot: () => {
      if (closed) return;
      const field = document.getElementById('jot-input');
      if (field) field.focus();
      else setJotOpen(true);
    },
    onHelp: () => !closed && setHelpOpen(true),
    onEnter: () => !closed && pageShortcuts.current.onEnter?.(),
    onBack: () => !closed && pageShortcuts.current.onBack?.(),
    onSpace: () => {
      if (pageShortcuts.current.onSpace) pageShortcuts.current.onSpace();
      else if (timer.running || timer.remaining < timer.total) timer.toggle();
    },
    onUndo: () => !closed && void undo(),
  });

  const Tab = tabComponents[route.tab];
  return (
    <PageShortcutProvider value={pageShortcuts}>
      <div className={styles.desk} inert={closed ? true : undefined} aria-hidden={closed || undefined}>
        <div className={styles.book}>
          <Ribbons current={route.tab} />
          <main className={styles.page} id="main">
            <Suspense fallback={<p className={styles.loading}>Opening…</p>}>
              <Tab key={route.tab} detail={route.detail} />
            </Suspense>
          </main>
          <div className={styles.corner}>
            <a href="#/settings" className={styles.gear} aria-label="Settings" aria-current={route.tab === 'settings' ? 'page' : undefined} title="Settings">⚙</a>
            <button type="button" className={styles.closeBook} onClick={() => setClosed(true)} aria-keyshortcuts="Escape" title="Close the book (Esc)">Close the book</button>
          </div>
        </div>
      </div>
      {closed && (
        <Cover onOpen={() => setClosed(false)}>
          {(timer.running || timer.remaining < timer.total) && <p className={styles.coverTimer} aria-live="off">{formatClock(timer.remaining)}</p>}
        </Cover>
      )}
      <Dialog open={helpOpen} title="Keyboard shortcuts" onClose={() => setHelpOpen(false)}>
        <table className={styles.shortcuts}>
          <tbody>
            {shortcutList.map((shortcut) => (
              <tr key={shortcut.keys}><th scope="row"><kbd>{shortcut.keys}</kbd></th><td>{shortcut.action}</td></tr>
            ))}
          </tbody>
        </table>
        <p>Shortcuts are off while you type in a box.</p>
      </Dialog>
      <JotDialog open={jotOpen} onClose={() => setJotOpen(false)} />
    </PageShortcutProvider>
  );
}
