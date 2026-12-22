/**
 * The API answers `{ data, message, meta }`, or `{ error: { code, message, details } }` on failure
 * (pos-backend-v1/docs/api-responses.md). Its older fields are still understood here.
 */
export const unwrapData = <T>(body: unknown): T => {
  if (!body || typeof body !== 'object' || !('data' in body)) return body as T;
  const { data, meta } = body as { data: unknown; meta?: { pagination?: unknown } };
  if (typeof data !== 'object') return body as T;
  // Lists look for their page numbers next to the rows.
  if (data && !Array.isArray(data) && meta?.pagination && !('pagination' in data)) {
    return { ...data, pagination: meta.pagination } as T;
  }
  return data as T;
};

/** The server's own words for what went wrong, if it sent any. */
export const errorText = (body: unknown): string | null => {
  const { error, message } = (body ?? {}) as { error?: { message?: unknown }; message?: unknown };
  const text = error?.message ?? message;
  return typeof text === 'string' && text ? text : null;
};
