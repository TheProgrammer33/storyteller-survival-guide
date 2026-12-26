// Lets the open tab supply Enter, Backspace, Space and Undo handlers to the app-wide shortcuts.
import { createContext, useContext, useEffect, useRef, type MutableRefObject, type ReactNode } from 'react';
import type { ShortcutHandlers } from './useShortcuts';

export type PageShortcuts = Pick<ShortcutHandlers, 'onEnter' | 'onBack' | 'onSpace' | 'onUndo'>;

const PageShortcutContext = createContext<MutableRefObject<PageShortcuts> | null>(null);

export function PageShortcutProvider({ value, children }: { value: MutableRefObject<PageShortcuts>; children: ReactNode }) {
  return <PageShortcutContext.Provider value={value}>{children}</PageShortcutContext.Provider>;
}

/** Registers handlers while the calling component is mounted. */
export function usePageShortcuts(handlers: PageShortcuts): void {
  const registry = useContext(PageShortcutContext);
  const latest = useRef(handlers);
  useEffect(() => {
    latest.current = handlers;
  });
  useEffect(() => {
    if (!registry) return;
    // Only the handlers the page supplies are registered, so the app's own fallbacks still work for the rest.
    const proxy: PageShortcuts = {};
    for (const key of ['onEnter', 'onBack', 'onSpace', 'onUndo'] as const) {
      if (latest.current[key]) proxy[key] = () => latest.current[key]?.();
    }
    const previous = registry.current;
    registry.current = proxy;
    return () => {
      registry.current = previous;
    };
  }, [registry]);
}
