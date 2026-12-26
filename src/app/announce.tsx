// A polite live region and a short-lived message line ("Saved", "Undone").
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import styles from './announce.module.css';

const AnnounceContext = createContext<(message: string) => void>(() => undefined);

export function AnnounceProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('');
  const timer = useRef<number | undefined>(undefined);
  const announce = useCallback((text: string) => {
    setMessage(text);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMessage(''), 3500);
  }, []);
  return (
    <AnnounceContext.Provider value={announce}>
      {children}
      <div className={[styles.toast, message ? styles.visible : ''].join(' ')} role="status" aria-live="polite">{message}</div>
    </AnnounceContext.Provider>
  );
}

export function useAnnounce(): (message: string) => void {
  return useContext(AnnounceContext);
}
