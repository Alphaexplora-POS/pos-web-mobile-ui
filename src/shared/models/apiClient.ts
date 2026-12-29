import { toast } from 'sonner';
import { notifySessionExpired } from '../../features/auth/sessionExpiry';
import { API_BASE_URL as API_BASE } from './apiConfig';
import { errorText, unwrapData } from './apiResponse';
import { CONNECTION_LOST_EVENT, NO_CONNECTION_MESSAGE } from './connection';
import { queryClient } from './queryClient';

// One cache for the whole app: GETs made with `cache: true` are stored in the React Query
// client under ['api', 'GET <path>'], next to the useQuery / useResource data, so a single
// invalidation or clear covers both.
let cacheGeneration = 0;

const CACHE_TTL_MS = 60_000;
const apiKey = (key: string) => ['api', key] as const;

/** Cached value if it exists and is younger than its TTL. */
export const getCache = <T>(key: string, ttlMs = CACHE_TTL_MS): T | undefined => {
  const state = queryClient.getQueryState(apiKey(key));
  if (!state || state.data === undefined) return undefined;
  if (Date.now() - state.dataUpdatedAt > ttlMs) return undefined;
  return state.data as T;
};

export const setCache = (key: string, value: unknown): void => {
  queryClient.setQueryData(apiKey(key), value);
};

/**
 * Drop cached GETs whose key starts with `prefix` (e.g. '/catalog/products', with or without 'GET ') and refresh any
 * page data (useResource) built on the same path, so screens update after a save.
 */
export const invalidateCache = (prefix: string): void => {
  const path = prefix.replace(/^GET\s+/, '');
  queryClient.removeQueries({
    predicate: (q) => q.queryKey[0] === 'api' && String(q.queryKey[1]).startsWith(`GET ${path}`),
  });
  void queryClient.invalidateQueries({
    predicate: (q) => q.queryKey[0] === 'res' && String(q.queryKey[1]).startsWith(path),
  });
};

export const clearApiCache = (): void => {
  cacheGeneration += 1;
  queryClient.removeQueries({ queryKey: ['api'] });
};

export interface ApiRequestOptions extends Omit<RequestInit, 'cache'> {
  cache?: boolean;
  cacheTtlMs?: number;
}

const RETRYABLE_503 = 503;
const RETRY_COOLDOWN_MS = 2_000;

class RetryableError extends Error {}

const parseAsJson = async (res: Response): Promise<unknown> => {
  const text = await res.text();
  if (!text.trim()) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
};

/** fetch() throws a TypeError when it cannot reach the server. A save that failed so is told right away. */
const noConnection = (err: unknown, isSave: boolean): never => {
  if (!(err instanceof TypeError)) throw err;
  window.dispatchEvent(new Event(CONNECTION_LOST_EVENT));
  if (isSave) toast.error(NO_CONNECTION_MESSAGE, { id: 'no-connection' });
  throw new TypeError(NO_CONNECTION_MESSAGE);
};

const doFetch = async <T>(path: string, init: RequestInit, generation: number): Promise<T> => {
  const res = await fetch(`${API_BASE}${path}`, {
    credentials: 'include',
    ...init,
    headers:
      init?.body instanceof FormData
        ? init?.headers
        : {
            'Content-Type': 'application/json',
            ...init?.headers,
          },
  }).catch((err: unknown) => noConnection(err, (init?.method ?? 'GET') !== 'GET'));
  const data = await parseAsJson(res);
  if (!res.ok) {
    const message = errorText(data) ?? 'The API request failed (HTTP ' + res.status + '). Please try again.';
    if (res.status === 401) {
      if (generation === cacheGeneration) notifySessionExpired();
      throw new Error(message);
    }
    const method = init?.method ?? 'GET';
    if (res.status === RETRYABLE_503 && method === 'GET') {
      throw new RetryableError(message);
    }
    if (method !== 'GET' && generation === cacheGeneration) {
      toast.error(message);
    }
    throw new Error(message);
  }
  if (res.status !== 204 && res.status !== 205 && (!data || typeof data !== 'object')) {
    throw new Error('The API returned an unexpected response. Please try again.');
  }
  return unwrapData<T>(data ?? {});
};

const fetchWithRetry = async <T>(path: string, init: RequestInit, generation: number): Promise<T> => {
  try {
    return await doFetch<T>(path, init, generation);
  } catch (err) {
    if (!(err instanceof RetryableError) || generation !== cacheGeneration) throw err;
    await new Promise((resolve) => setTimeout(resolve, RETRY_COOLDOWN_MS));
    if (generation !== cacheGeneration) throw new Error('The session changed. Please try again.');
    return doFetch<T>(path, init, generation);
  }
};

export const apiRequest = async <T>(path: string, init?: ApiRequestOptions): Promise<T> => {
  const generation = cacheGeneration;
  const { cache: useCache = false, cacheTtlMs = CACHE_TTL_MS, ...rest } = init ?? {};
  const cacheKey = useCache && (rest.method ?? 'GET') === 'GET' ? `GET ${path}` : null;
  if (cacheKey === null) return fetchWithRetry<T>(path, rest, generation);
  // fetchQuery returns fresh cached data, shares one request between concurrent callers,
  // and otherwise fetches and stores the result.
  return queryClient.fetchQuery({
    queryKey: apiKey(cacheKey),
    queryFn: () => fetchWithRetry<T>(path, rest, generation),
    staleTime: cacheTtlMs,
    retry: false,
  });
};
