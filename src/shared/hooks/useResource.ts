import { useQuery } from '@tanstack/react-query';

/** Lists that rarely change (branches, categories, reason codes, employees…). */
export const REFERENCE_STALE_MS = 5 * 60_000;

/** Query key for a resource. `path` is the API path it is loaded from, so invalidateCache(path) refreshes it. */
export const resourceKey = (path: string) => ['res', path] as const;

interface UseResourceOptions {
  enabled?: boolean;
  staleTime?: number;
  refetchInterval?: number;
}

/**
 * Cached data for a page. A revisit renders the saved data immediately and refreshes it in the
 * background once it is older than `staleTime`; a save that calls invalidateCache(path) refreshes it.
 */
export const useResource = <T,>(path: string, fetcher: () => Promise<T>, options: UseResourceOptions = {}) =>
  useQuery<T>({
    queryKey: resourceKey(path),
    queryFn: fetcher,
    staleTime: options.staleTime ?? REFERENCE_STALE_MS,
    enabled: options.enabled ?? true,
    refetchInterval: options.refetchInterval ?? false,
  });

export const errorMessage = (err: unknown): string | null =>
  err ? (err instanceof Error ? err.message : 'Unknown error') : null;
