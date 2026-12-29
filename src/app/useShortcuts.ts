// Keyboard shortcuts (spec section 16). They are off while typing in a field.
import { useEffect, useRef } from 'react';

export interface ShortcutHandlers {
  onTab?(index: number): void;
  onJot?(): void;
  onEnter?(): void;
  onBack?(): void;
  onSpace?(): void;
  onUndo?(): void;
  onEscape?(): void;
  onHelp?(): void;
}

export const shortcutList: { keys: string; action: string }[] = [
  { keys: '1 to 9, 0', action: 'Switch ribbon' },
  { keys: 'N', action: 'Jot it down' },
  { keys: 'Enter', action: 'Finish the current step' },
  { keys: 'Backspace', action: 'Previous step' },
  { keys: 'Space', action: 'Pause or resume the timer or sound' },
  { keys: 'Ctrl+Z', action: 'Undo' },
  { keys: 'Esc', action: 'Close or open the book' },
  { keys: '?', action: 'Show this list' },
];

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;
  const tag = target.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') {
    const type = (target as HTMLInputElement).type;
    return !['checkbox', 'radio', 'button', 'submit', 'range'].includes(type);
  }
  return false;
}

function isInteractive(target: EventTarget | null): boolean {
  return target instanceof HTMLElement && Boolean(target.closest('button, a, [role="button"], summary, input, [role="option"], [role="switch"]'));
}

/** True when a modal dialog is open (Esc closes it instead of the book). */
export function dialogOpen(): boolean {
  return Boolean(document.querySelector('dialog[open], [role="dialog"][aria-modal="true"]'));
}

export function useShortcuts(handlers: ShortcutHandlers): void {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const current = ref.current;
      if (event.key === 'Escape') {
        if (dialogOpen()) return;
        if (isTyping(event.target)) {
          (event.target as HTMLElement).blur();
          return;
        }
        event.preventDefault();
        current.onEscape?.();
        return;
      }
      if (isTyping(event.target) || event.altKey || event.metaKey) return;
      if (event.ctrlKey) {
        if (event.key.toLowerCase() === 'z' && current.onUndo && !dialogOpen()) {
          event.preventDefault();
          current.onUndo();
        }
        return;
      }
      if (dialogOpen()) return;
      if (/^[0-9]$/.test(event.key) && current.onTab) {
        event.preventDefault();
        current.onTab(event.key === '0' ? 9 : Number(event.key) - 1);
      } else if ((event.key === 'n' || event.key === 'N') && current.onJot) {
        event.preventDefault();
        current.onJot();
      } else if (event.key === '?' && current.onHelp) {
        event.preventDefault();
        current.onHelp();
      } else if (event.key === 'Enter' && !isInteractive(event.target) && current.onEnter) {
        event.preventDefault();
        current.onEnter();
      } else if (event.key === 'Backspace' && current.onBack) {
        event.preventDefault();
        current.onBack();
      } else if (event.key === ' ' && !isInteractive(event.target) && current.onSpace) {
        event.preventDefault();
        current.onSpace();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
