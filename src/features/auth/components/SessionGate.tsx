import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import ErrorState from '../../../shared/components/ErrorState';
import Spinner from '../../../shared/components/Spinner';
import BrandLogo from '../../../shared/components/BrandLogo';

/** Pages that do not need to know who is signed in. AuthLayout shows there that the server is down. */
const PUBLIC_PATHS = ['/login', '/register'];

const SessionGate: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { isLoading, serverDown, retrySession } = useAuth();
  const { pathname } = useLocation();
  if (isLoading) {
    return (
      <div role="status" className="flex min-h-screen flex-col items-center justify-center gap-5 bg-canvas p-6 text-sm text-ink-secondary">
        <BrandLogo layout="symbol" height={64} className="motion-safe:animate-pulse" />
        <span className="flex items-center gap-3">
          <span className="text-brand"><Spinner /></span>
          Checking your session…
        </span>
      </div>
    );
  }
  if (serverDown && !PUBLIC_PATHS.includes(pathname.replace(/\/+$/, ''))) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-canvas p-6">
        <div className="w-full max-w-md space-y-4">
          <BrandLogo layout="horizontal" height={36} />
          <h1 className="text-xl font-semibold text-ink-primary">Cannot reach the Steward server</h1>
          <ErrorState message="The server is not responding. This page opens by itself when it is back." onRetry={() => { void retrySession(); }} />
        </div>
      </div>
    );
  }
  return <>{children}</>;
};

export default SessionGate;
