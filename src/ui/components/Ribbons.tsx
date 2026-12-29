// Navigation: cloth ribbons hanging over the top of the pages, each with a notched end (spec section 6).
import { tabs, type TabId } from '../../app/tabs';
import { routeHash } from '../../app/useHashRoute';
import styles from './Ribbons.module.css';

export function Ribbons({ current }: { current: TabId }) {
  return (
    <nav className={styles.ribbons} aria-label="Sections">
      {tabs.map((tab, index) => (
        <a
          key={tab.id}
          href={routeHash(tab.id)}
          className={[styles.ribbon, tab.id === current ? styles.current : ''].join(' ')}
          aria-current={tab.id === current ? 'page' : undefined}
          aria-keyshortcuts={String((index + 1) % 10)}
        >
          <span>{tab.label}</span>
        </a>
      ))}
    </nav>
  );
}
