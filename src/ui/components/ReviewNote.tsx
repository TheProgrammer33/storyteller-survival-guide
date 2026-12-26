// The small "check this" note on imported items that need a second look (spec section 15).
import styles from './ReviewNote.module.css';

export function ReviewNote({ reasons }: { reasons: string[] }) {
  if (!reasons.length) return null;
  return (
    <p className={styles.note}>
      <strong>Check this:</strong> {reasons.join(' ')}
    </p>
  );
}
