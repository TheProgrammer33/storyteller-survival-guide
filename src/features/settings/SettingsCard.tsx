// One titled card on the Settings page.
import { type ReactNode } from 'react';
import styles from './settings.module.css';

export function Card({ title, children }: { title: string; children: ReactNode }) {
  return <section className={styles.card} aria-labelledby={`settings-${title}`}><h2 id={`settings-${title}`}>{title}</h2>{children}</section>;
}
