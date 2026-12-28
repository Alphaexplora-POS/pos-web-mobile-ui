import { Link, useLocation } from 'react-router-dom';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ICONS } from './icons';
import type { IconType } from './icons';
import { useRole } from '../hooks/useRole';
import { useAuth } from '../../features/auth/hooks/useAuth';

import Modal from './Modal';
import Spinner from './Spinner';
import type { Role } from '../models/userTypes';
import { prefetchPage } from '../models/prefetch';
import BrandLogo from './BrandLogo';

interface SidebarItem {
  to: string;
  label: string;
  /** Short label for the phone tab bar. */
  short: string;
  icon: IconType;
  roles: Role[];
}

const STAFF: Role[] = ['owner', 'area_manager', 'branch_manager'];

const ITEMS: SidebarItem[] = [
  { to: '/analytics', label: 'Analytics', short: 'Analytics', icon: 'analytics', roles: STAFF },
  { to: '/branches', label: 'Branches & Employees', short: 'Branches', icon: 'branches', roles: STAFF },
  { to: '/products', label: 'Product Management', short: 'Products', icon: 'products', roles: STAFF },
  { to: '/inventory', label: 'Global Inventory', short: 'Inventory', icon: 'inventory', roles: STAFF },
  { to: '/transfers', label: 'Transfers', short: 'Transfers', icon: 'transfers', roles: STAFF },
  { to: '/transactions', label: 'Transaction History', short: 'Sales', icon: 'transactions', roles: STAFF },
  { to: '/terminals', label: 'Terminals', short: 'Terminals', icon: 'config', roles: STAFF },
  { to: '/shifts', label: 'Shift Logs', short: 'Shifts', icon: 'shifts', roles: STAFF },
  { to: '/configuration', label: 'Settings', short: 'Settings', icon: 'config', roles: STAFF },
  { to: '/super-admin/pending', label: 'Pending Approvals', short: 'Approvals', icon: 'branches', roles: ['superadmin'] },
  { to: '/super-admin/businesses', label: 'Businesses', short: 'Businesses', icon: 'businesses', roles: ['superadmin'] },
  { to: '/super-admin/analytics-sync', label: 'Analytics Sync', short: 'Sync', icon: 'analytics', roles: ['superadmin'] },
];

/** The four pages used most on the counter-side of the day get a phone tab; the rest live under More. */
const TAB_PRIORITY = ['/analytics', '/products', '/inventory', '/transactions', '/super-admin/pending', '/super-admin/businesses'];

// The incoming page rises behind a roof-shaped edge (same point count so it can interpolate).
const ROOF_HIDDEN = 'polygon(0% 118%, 50% 100%, 100% 118%, 100% 140%, 0% 140%)';
const ROOF_SHOWN = 'polygon(0% 0%, 50% -18%, 100% 0%, 100% 140%, 0% 140%)';

const roleLabel = (role: Role): string =>
  role === 'owner' ? 'Owner' : role === 'superadmin' ? 'Super Admin' : role === 'area_manager' ? 'Area Manager' : 'Branch Manager';

const SidebarLayout: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { pathname } = useLocation();
  const { role } = useRole();
  const { session, logout } = useAuth();
  const reduce = useReducedMotion();
  const [confirmLogout, setConfirmLogout] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);

  useEffect(() => setMoreOpen(false), [pathname]);

  const visibleItems = ITEMS.filter((item) => item.roles.includes(role));
  const branchesLabel = role === 'owner' || role === 'area_manager' ? 'Branches & Employees' : 'Employees';
  const labelOf = (item: SidebarItem) => (item.to === '/branches' ? branchesLabel : item.label);
  const tabs = visibleItems.filter((i) => TAB_PRIORITY.includes(i.to)).slice(0, 4);
  const moreItems = visibleItems.filter((i) => !tabs.includes(i));
  const fullName = role === 'owner' || role === 'superadmin';
  const initials = session ? `${session.firstName.charAt(0)}${fullName ? session.lastName.charAt(0) : ''}` : '';
  const warm = (to: string) => prefetchPage(to, session?.branchId ?? null);

  const handleLogout = async () => {
    setLoggingOut(true);
    await new Promise((r) => setTimeout(r, 1_500));
    setLoggingOut(false);
    setConfirmLogout(false);
    await logout();
  };

  return (
    <div className="flex h-screen overflow-hidden bg-canvas">
      {/* Sidebar: icon rail on tablets, full sidebar on desktop, hidden on phones. */}
      <aside className="hidden h-full shrink-0 flex-col bg-navy text-white md:flex md:w-20 lg:w-64">
        <div className="space-y-4 border-b border-white/10 px-4 pb-5 pt-5 lg:px-6">
          <h1 className="sr-only">Steward POS</h1>
          <div className="flex items-center justify-center gap-2 lg:justify-between">
            <span className="lg:hidden"><BrandLogo layout="symbol" tone="reversed" height={34} /></span>
            <span className="hidden lg:block"><BrandLogo layout="horizontal" tone="reversed" height={30} /></span>
            <span
              className={`hidden rounded px-2 py-1 text-xs lg:inline ${
                role === 'owner' || role === 'superadmin' ? 'bg-accent font-semibold text-navy' : 'bg-white/10 text-white'
              }`}
            >
              {roleLabel(role)}
            </span>
          </div>
          {session && (
            <div className="flex items-center justify-center gap-3 lg:justify-start" title={`${session.firstName} · ${roleLabel(role)}`}>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-navy">
                {initials}
              </div>
              <div className="hidden min-w-0 flex-1 lg:block">
                <p className="truncate font-medium leading-tight text-white">
                  {session.firstName}
                  {fullName ? ` ${session.lastName}` : ''}
                </p>
                <p className="truncate text-xs text-white/60">{role === 'superadmin' ? 'System Owner' : session.tenantName}</p>
              </div>
            </div>
          )}
        </div>
        <nav className="flex-1 overflow-y-auto py-4" aria-label="Main">
          {visibleItems.map((item) => {
            const isActive = pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                title={labelOf(item)}
                onMouseEnter={() => warm(item.to)}
                onFocus={() => warm(item.to)}
                onTouchStart={() => warm(item.to)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex items-center justify-center gap-3 px-5 py-3 text-sm transition-colors lg:justify-start ${
                  isActive ? 'bg-white/10 font-medium text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                {isActive && (
                  <motion.span layoutId="nav-marker" className="absolute inset-y-1 left-0 w-1 rounded-r bg-accent" transition={{ type: 'spring', stiffness: 500, damping: 40 }} />
                )}
                {ICONS[item.icon]}
                <span className="hidden lg:inline">{labelOf(item)}</span>
              </Link>
            );
          })}
        </nav>
        <div className="space-y-2 border-t border-white/10 px-3 py-4 lg:px-4">
          <button
            className="flex w-full items-center justify-center gap-2 rounded bg-white/10 px-3 py-2 text-xs text-white/80 transition-colors hover:bg-white/20"
            onClick={() => setConfirmLogout(true)}
            title="Sign out"
          >
            <span className="lg:hidden">{ICONS.logout}</span>
            <span className="hidden lg:inline">Sign out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <motion.div
          key={pathname}
          initial={reduce ? false : { clipPath: ROOF_HIDDEN }}
          animate={{ clipPath: ROOF_SHOWN, transitionEnd: { clipPath: 'none' } }}
          transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
          className="min-h-full"
        >
          {children}
        </motion.div>
      </main>

      {/* Phone tab bar. */}
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-navy pb-[env(safe-area-inset-bottom)] text-white md:hidden">
        <ul className="flex">
          {tabs.map((item) => {
            const isActive = pathname === item.to;
            return (
              <li key={item.to} className="flex-1">
                <Link
                  to={item.to}
                  onTouchStart={() => warm(item.to)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex min-h-[60px] flex-col items-center justify-center gap-1 text-[11px] ${isActive ? 'text-white' : 'text-white/65'}`}
                >
                  {isActive && <motion.span layoutId="tab-marker" className="absolute inset-x-5 top-0 h-[3px] rounded-b bg-accent" />}
                  {ICONS[item.icon]}
                  {item.short}
                </Link>
              </li>
            );
          })}
          <li className="flex-1">
            <button
              type="button"
              onClick={() => setMoreOpen(true)}
              aria-expanded={moreOpen}
              className={`flex min-h-[60px] w-full flex-col items-center justify-center gap-1 text-[11px] ${
                moreItems.some((i) => i.to === pathname) ? 'text-white' : 'text-white/65'
              }`}
            >
              <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
                <circle cx="4" cy="10" r="1.8" fill="currentColor" /><circle cx="10" cy="10" r="1.8" fill="currentColor" /><circle cx="16" cy="10" r="1.8" fill="currentColor" />
              </svg>
              More
            </button>
          </li>
        </ul>
      </nav>

      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.button
              type="button"
              aria-label="Close menu"
              className="fixed inset-0 z-40 bg-navy-950/50 md:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMoreOpen(false)}
            />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="More"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 38 }}
              className="fixed inset-x-0 bottom-0 z-50 rounded-t-[28px] bg-navy px-5 pb-[calc(24px+env(safe-area-inset-bottom))] pt-3 text-white md:hidden"
            >
              <span className="mx-auto mb-5 block h-1.5 w-10 rounded-full bg-white/25" aria-hidden="true" />
              {session && (
                <div className="mb-4 flex items-center gap-3 border-b border-white/10 pb-4">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent font-semibold text-navy">{initials}</div>
                  <div className="min-w-0">
                    <p className="truncate font-medium">{session.firstName}{fullName ? ` ${session.lastName}` : ''}</p>
                    <p className="truncate text-xs text-white/60">{roleLabel(role)} · {role === 'superadmin' ? 'System Owner' : session.tenantName}</p>
                  </div>
                </div>
              )}
              <ul className="space-y-1">
                {moreItems.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      aria-current={pathname === item.to ? 'page' : undefined}
                      className={`flex min-h-[52px] items-center gap-3 rounded-xl px-3 ${pathname === item.to ? 'bg-white/10 text-white' : 'text-white/80'}`}
                    >
                      {ICONS[item.icon]}
                      {labelOf(item)}
                    </Link>
                  </li>
                ))}
                <li>
                  <button
                    type="button"
                    onClick={() => { setMoreOpen(false); setConfirmLogout(true); }}
                    className="flex min-h-[52px] w-full items-center gap-3 rounded-xl px-3 text-white/80"
                  >
                    {ICONS.logout}
                    Sign out
                  </button>
                </li>
              </ul>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {confirmLogout && (
        <Modal title="Sign out" onClose={() => setConfirmLogout(false)} animate={false} size="sm">
          <div className="flex flex-col items-center text-center">
            <div className="mb-4 flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-error/10 text-error">{ICONS.logout}</div>
            <p className="text-sm text-ink-secondary">Really want to sign out?</p>
          </div>
          <div className="flex justify-center gap-2 pt-6">
            <button
              type="button"
              className="rounded-md border border-line px-4 py-2 text-sm text-ink-secondary transition-colors hover:bg-canvas"
              onClick={() => setConfirmLogout(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={loggingOut}
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-md bg-error px-4 py-2 text-sm text-white transition-opacity hover:opacity-90 disabled:opacity-50"
            >
              {loggingOut ? (
                <>
                  <Spinner />
                  Signing out…
                </>
              ) : (
                'Sign out'
              )}
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
};

export default SidebarLayout;
