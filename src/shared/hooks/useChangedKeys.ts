import { useEffect, useRef, useState } from 'react';

/**
 * Keys of list items whose contents changed since the previous render of the same list
 * (e.g. after a save refetches it). Not set on first load or for newly appearing items.
 * Each key clears itself after `holdMs`, so a "flash" class can be applied while it is set.
 */
export const useChangedKeys = <T,>(items: T[], getKey: (item: T) => string, holdMs = 1600): Set<string> => {
  const previous = useRef<Map<string, string> | null>(null);
  const [changed, setChanged] = useState<Set<string>>(() => new Set());
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  useEffect(() => {
    const next = new Map(items.map((item) => [getKey(item), JSON.stringify(item)]));
    const prev = previous.current;
    previous.current = next;
    if (!prev) return;
    const diff = new Set<string>();
    next.forEach((sig, key) => {
      const before = prev.get(key);
      if (before !== undefined && before !== sig) diff.add(key);
    });
    if (diff.size === 0) return;
    setChanged(diff);
    // Kept in a ref: a re-render with a new (equal) array must not cancel the clear.
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setChanged(new Set()), holdMs);
    // getKey is expected to be stable in meaning; only the items drive this.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, holdMs]);

  return changed;
};
