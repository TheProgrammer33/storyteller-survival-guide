// A character's official icon, decorative next to its name.
import { iconPath } from '../../official/icons';
import styles from './CharacterIcon.module.css';

export function CharacterIcon({ characterId, size = 40, alignment }: { characterId: string; size?: number; alignment?: 'good' | 'evil' }) {
  const path = iconPath(characterId, alignment);
  if (!path) return <span className={styles.blank} style={{ width: size, height: size }} aria-hidden="true" />;
  return <img className={styles.icon} src={`./${path}`} width={size} height={size} alt="" loading="lazy" decoding="async" />;
}
