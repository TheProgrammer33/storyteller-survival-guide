// The open book: two pages with a double line down the middle (spec section 6).
import type { ReactNode } from 'react';
import styles from './Book.module.css';

/**
 * `listOnLeft`: the left page is a scrolling list, not the player circle. It then ends with space for the settings
 * and close-the-book buttons in the corner, so the last items can scroll clear of them.
 */
export function BookPages({ left, right, leftLabel, rightLabel, listOnLeft = false }: { left: ReactNode; right: ReactNode; leftLabel: string; rightLabel: string; listOnLeft?: boolean }) {
  return (
    <div className={styles.pages}>
      <section className={[styles.left, listOnLeft ? styles.listOnLeft : ''].join(' ')} aria-label={leftLabel}>{left}</section>
      <div className={styles.gutter} aria-hidden="true" />
      <section className={styles.right} aria-label={rightLabel}>{right}</section>
    </div>
  );
}
