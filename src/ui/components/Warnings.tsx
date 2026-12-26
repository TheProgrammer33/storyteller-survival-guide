// A list of warnings that never block.
import styles from './Warnings.module.css';

export function Warnings({ items, label = 'Warnings' }: { items: string[]; label?: string }) {
  if (!items.length) return null;
  return (
    <ul className={styles.warnings} aria-label={label}>
      {items.map((item) => <li key={item}><span aria-hidden="true">⚠ </span>{item}</li>)}
    </ul>
  );
}
