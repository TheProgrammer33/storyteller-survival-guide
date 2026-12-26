// A labelled form field.
import type { ReactNode } from 'react';
import styles from './Field.module.css';

export function Field({ label, children, hint, inline }: { label: string; children: ReactNode; hint?: string; inline?: boolean }) {
  return (
    <label className={[styles.field, inline ? styles.inline : ''].join(' ')}>
      <span className={styles.label}>{label}</span>
      {children}
      {hint && <span className={styles.hint}>{hint}</span>}
    </label>
  );
}
