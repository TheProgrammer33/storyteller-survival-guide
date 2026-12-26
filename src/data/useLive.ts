// A React hook that re-runs a repository query whenever the stored data changes.
import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';

/** Runs `query` now and again after every relevant database change. Returns undefined until the first result. */
export function useLive<T>(query: () => Promise<T>, dependencies: readonly unknown[]): T | undefined {
  const [result, setResult] = useState<T | undefined>(undefined);
  useEffect(() => {
    const subscription = liveQuery(query).subscribe({
      next: (value) => setResult(() => value),
      error: (error: unknown) => console.warn('Live query failed', error),
    });
    return () => subscription.unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, dependencies);
  return result;
}
