import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import BrandLogo from '../../../shared/components/BrandLogo';
import { useAuth } from '../hooks/useAuth';

/** Public website (steward-pos-website, a separate app). Unset = no back link, e.g. offline installs. */
const WEBSITE_URL = (import.meta.env.VITE_WEBSITE_URL ?? '').trim();

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  footer: ReactNode;
  children: ReactNode;
}

/** Sign in / register frame: a Navy panel where the logo rises once, then the form. Calm while typing. */
const AuthLayout: React.FC<AuthLayoutProps> = ({ title, subtitle, footer, children }) => {
  const { serverDown } = useAuth();
  return (
    <div className="flex min-h-screen justify-center bg-canvas px-4 py-10 sm:px-6 sm:py-12">
      <div className="my-auto w-full max-w-6xl">
        <div className="mb-8 flex justify-center lg:hidden">
          <h1 className="sr-only">Steward POS</h1>
          <BrandLogo layout="stacked" tone="color" height={104} />
        </div>
        <div className="flex flex-col overflow-hidden rounded-[28px] bg-white shadow-[0_30px_70px_-40px_rgba(31,43,68,0.55)] lg:min-h-[42rem] lg:flex-row">
          <div className="relative hidden shrink-0 flex-col items-center justify-center gap-8 overflow-hidden bg-navy p-12 lg:flex lg:w-2/5">
            <svg viewBox="0 0 200 120" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-40 w-full" aria-hidden="true">
              <motion.path
                fill="#141C2E"
                initial={{ d: 'M0 120 L100 120 L200 120 Z' }}
                animate={{ d: 'M0 120 L100 40 L200 120 Z' }}
                transition={{ duration: 1, delay: 0.3, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <motion.div
              initial={{ clipPath: 'inset(100% 0 0 0)', y: 24 }}
              animate={{ clipPath: 'inset(0% 0 0 0)', y: 0 }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="relative"
            >
              <BrandLogo layout="stacked" tone="reversed" height={180} />
            </motion.div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 1 }}
              className="relative font-display text-xl italic text-mango"
            >
              Every sale, in good hands.
            </motion.p>
          </div>
          <div className="flex flex-1 flex-col justify-center p-6 sm:p-10">
            <h2 className="mb-2 font-display text-[30px] font-bold leading-tight text-ink-primary">{title}</h2>
            <p className="mb-8 text-sm text-ink-muted">{subtitle}</p>
            {serverDown && (
              <p role="status" className="mb-6 rounded border border-warning bg-warning/10 px-3 py-2 text-sm text-ink-primary">
                The server is not responding. You can continue when it is back.
              </p>
            )}
            {children}
            <div className="mt-8 border-t border-line pt-6 text-sm text-ink-muted">{footer}</div>
          </div>
        </div>
        {WEBSITE_URL && (
          <p className="mt-6 text-center text-sm">
            <a href={WEBSITE_URL} className="font-medium text-ink-secondary underline-offset-4 hover:text-navy hover:underline">
              ← Back to the Steward POS website
            </a>
          </p>
        )}
      </div>
    </div>
  );
};

export default AuthLayout;
