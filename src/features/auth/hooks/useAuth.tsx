import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { AuthSession, LoginInput, RegisterInput } from '../models/authTypes';
import { fetchMe, loginWithEmail, logout as logoutRequest, registerTenantOwner } from '../models/authApi';
import { markSignedIn, clearSignedIn, notifySessionExpired } from '../sessionExpiry';
import { prefetchAppData, resetAppPrefetch } from '../../../shared/models/prefetch';
import { clearApiCache } from '../../../shared/models/apiClient';
import { queryClient } from '../../../shared/models/queryClient';
import { CONNECTION_LOST_EVENT, RECONNECT_MS } from '../../../shared/models/connection';

/** The first check gives up sooner: the page then says that the server is not responding, and keeps trying. */
const FIRST_CHECK_MS = 8_000;

const clearSessionData = (): void => {
  clearApiCache();
  queryClient.clear();
  resetAppPrefetch();
};

interface AuthContextValue {
  session: AuthSession | null;
  isLoading: boolean;
  /** The server did not answer when the app opened. The app keeps trying by itself. */
  serverDown: boolean;
  retrySession: () => Promise<void>;
  login: (input: LoginInput) => Promise<AuthSession>;
  register: (input: RegisterInput) => Promise<{ email: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [serverDown, setServerDown] = useState(false);
  const sessionRef = useRef<AuthSession | null>(null);
  const restoreRequestRef = useRef(0);
  const pendingLogoutRef = useRef<Promise<void> | null>(null);

  useEffect(() => {
    sessionRef.current = session;
  }, [session]);

  /** `quiet` keeps the page as it is, so a half-filled sign-in form stays. */
  const restoreSession = useCallback(async (quiet = false): Promise<void> => {
    const requestId = ++restoreRequestRef.current;
    if (!quiet) {
      setIsLoading(true);
      setServerDown(false);
    }
    try {
      const stored = await fetchMe(quiet ? undefined : FIRST_CHECK_MS);
      if (requestId !== restoreRequestRef.current) return;
      setServerDown(stored === undefined);
      if (stored === undefined) return;
      sessionRef.current = stored;
      setSession(stored);
      if (stored) {
        markSignedIn();
      } else {
        clearSignedIn();
        clearSessionData();
      }
    } finally {
      if (requestId === restoreRequestRef.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void restoreSession();
    return () => { restoreRequestRef.current += 1; };
  }, [restoreSession]);

  useEffect(() => {
    if (!serverDown) return;
    let timer: number;
    let stopped = false;
    const waitAndCheck = () => {
      timer = window.setTimeout(async () => {
        await restoreSession(true);
        if (!stopped) waitAndCheck();
      }, RECONNECT_MS);
    };
    waitAndCheck();
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [serverDown, restoreSession]);

  // The server stopped answering while signed in: when it is back, load again what failed on the open page.
  useEffect(() => {
    if (!session) return;
    let timer: number | undefined;
    let stopped = false;
    const waitForServer = () => {
      timer ??= window.setTimeout(async () => {
        const me = await fetchMe();
        if (stopped) return;
        timer = undefined;
        if (me === undefined) waitForServer();
        else if (me === null) notifySessionExpired();
        else void queryClient.refetchQueries({ type: 'active', predicate: (q) => q.state.status === 'error' });
      }, RECONNECT_MS);
    };
    window.addEventListener(CONNECTION_LOST_EVENT, waitForServer);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
      window.removeEventListener(CONNECTION_LOST_EVENT, waitForServer);
    };
  }, [session]);

  useEffect(() => {
    if (!session) return;
    if (session.role !== 'superadmin') prefetchAppData(session.branchId);
    const check = async () => {
      const me = await fetchMe();
      if (sessionRef.current !== session) return;
      if (me === null) {
        notifySessionExpired();
      }
    };
    const id = setInterval(check, 60_000);
    return () => clearInterval(id);
  }, [session]);

  const handleLogin = async (input: LoginInput): Promise<AuthSession> => {
    await pendingLogoutRef.current;
    const next = await loginWithEmail(input);
    restoreRequestRef.current += 1;
    clearSessionData();
    sessionRef.current = next;
    setSession(next);
    setServerDown(false);
    setIsLoading(false);
    markSignedIn();
    return next;
  };

const handleRegister = async (input: RegisterInput): Promise<{ email: string }> =>
  registerTenantOwner(input);

  const handleLogout = async (): Promise<void> => {
    restoreRequestRef.current += 1;
    clearSignedIn();
    clearSessionData();
    sessionRef.current = null;
    setSession(null);
    setServerDown(false);
    setIsLoading(false);
    const pending = pendingLogoutRef.current ?? logoutRequest().catch(() => {
      /* best-effort revoke, never block sign-out on the backend */
    });
    pendingLogoutRef.current = pending;
    await pending;
    if (pendingLogoutRef.current === pending) pendingLogoutRef.current = null;
  };

  return (
    <AuthContext.Provider
      value={{ session, isLoading, serverDown, retrySession: restoreSession, login: handleLogin, register: handleRegister, logout: handleLogout }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
