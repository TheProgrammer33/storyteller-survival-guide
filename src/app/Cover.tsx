// The closed book: hides everything from passers-by. Esc or a click reopens it (spec section 6, Cover).
// Focus moves to the cover while it is shown, and back to where it was when the book opens again.
import { useEffect, useRef, type ReactNode } from 'react';
import { siteInfo } from '../config/site';
import styles from './Cover.module.css';

export function Cover({ onOpen, children }: { onOpen(): void; children?: ReactNode }) {
  const cover = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    cover.current?.focus();
    return () => {
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return (
    <div ref={cover} className={styles.cover} role="button" tabIndex={0} aria-label="Open the book" onClick={onOpen} onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); onOpen(); } }}>
      <div className={styles.book}>
        <div className={styles.frame}>
          <h1 className={styles.title}>{siteInfo.name}</h1>
          {children}
          <p className={styles.hint}>Click or press Esc to open</p>
        </div>
      </div>
    </div>
  );
}
