// A numbered, collapsible section on a page. Sections can be done in any order and reopened.
import type { ReactNode } from 'react';
import styles from './Section.module.css';

export function Section({ title, summary, open, onToggle, children, done, id }: {
  title: string;
  summary?: ReactNode;
  open: boolean;
  onToggle(): void;
  children: ReactNode;
  done?: boolean;
  id?: string;
}) {
  return (
    <section className={[styles.section, open ? styles.open : ''].join(' ')} id={id}>
      <h3 className={styles.heading}>
        <button type="button" className={styles.toggle} aria-expanded={open} onClick={onToggle}>
          <span className={styles.tick} aria-hidden="true">{done ? '✓' : open ? '▾' : '▸'}</span>
          <span className={styles.title}>{title}</span>
          {summary && <span className={styles.summary}>{summary}</span>}
          {done && <span className="visually-hidden">(done)</span>}
        </button>
      </h3>
      {open && <div className={styles.body}>{children}</div>}
    </section>
  );
}
