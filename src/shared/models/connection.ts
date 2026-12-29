/** Sent when a request could not reach the server. AuthProvider then waits for the server and reloads what failed. */
export const CONNECTION_LOST_EVENT = 'api:connection-lost';

export const NO_CONNECTION_MESSAGE = 'No connection to the server. Please try again.';

/** How long to wait between two checks if the server is back. */
export const RECONNECT_MS = 5_000;
