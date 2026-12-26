// Official reminder text with *INFO* tokens and :reminder: marks rendered properly (spec section 5).
import { parseReminderText } from '../../official/reminderText';
import styles from './game.module.css';

export function ReminderText({ text }: { text: string }) {
  return (
    <>
      {parseReminderText(text).map((part, index) =>
        part.kind === 'text' ? <span key={index}>{part.text}</span>
          : part.kind === 'info' ? <strong key={index} className={styles.infoToken}>{part.text}</strong>
            : <span key={index} className={styles.reminderMark} title="Place a reminder token">◉ reminder</span>,
      )}
    </>
  );
}
