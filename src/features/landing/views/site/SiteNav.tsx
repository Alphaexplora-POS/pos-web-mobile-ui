import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from 'framer-motion';
import BrandLogo from '../../../../shared/components/BrandLogo';
import type { SiteViewData } from '../../viewModels/useSiteViewModel';
import { DoorLink, RoofGlyph } from './SiteBits';

const SHEET_ORIGIN = 'calc(100% - 44px) 40px';

/** Floating nav: full width at the top, a compact glass pill once you scroll. Full-screen sheet on phones. */
const SiteNav: React.FC<{ site: SiteViewData }> = ({ site }) => {
  const { scrollY } = useScroll();
  const [compact, setCompact] = useState(false);
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  // Pages whose first screen starts with a dark panel keep the pill so the nav stays readable.
  const alwaysPill = pathname === '/contact';
  useMotionValueEvent(scrollY, 'change', (y) => setCompact(y > 48));
  const pill = compact || alwaysPill;
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const linkCls = ({ isActive }: { isActive: boolean }) =>
    `relative rounded-full px-3 py-2 text-[15px] font-medium transition-colors hover:text-ember-ink ${
      isActive ? 'text-navy after:absolute after:inset-x-3 after:-bottom-0.5 after:h-[3px] after:rounded-full after:bg-gold' : 'text-navy/75'
    }`;

  return (
    <header className="fixed inset-x-0 top-0 z-40 flex justify-center px-3 pt-0">
      <motion.div
        initial={false}
        animate={{
          maxWidth: pill ? 920 : 1280,
          marginTop: pill ? 12 : 0,
          borderRadius: pill ? 999 : 0,
          backgroundColor: pill ? 'rgba(251,248,242,0.88)' : 'rgba(251,248,242,0)',
          boxShadow: pill ? '0 14px 34px -20px rgba(31,43,68,0.45)' : '0 0 0 rgba(0,0,0,0)',
        }}
        transition={{ type: 'spring', stiffness: 260, damping: 30 }}
        className={`relative flex w-full items-center justify-between gap-4 px-4 py-3 sm:px-6 ${pill ? 'backdrop-blur-md' : ''}`}
      >
        <Link to="/" aria-label="Steward POS home" className="shrink-0">
          <BrandLogo layout="horizontal" height={pill ? 28 : 34} />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {site.links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.to === '/'} className={linkCls}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link to={site.account.to} className="rounded-full px-3 py-2 text-[15px] font-semibold text-navy hover:text-ember-ink">
            {site.account.label}
          </Link>
          <DoorLink to={site.demo.to} className="min-h-[44px] px-5 py-2.5 text-[15px]">
            {site.demo.label}
          </DoorLink>
        </div>

        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="site-menu"
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy text-parchment md:hidden"
        >
          <span className="sr-only">Open menu</span>
          <RoofGlyph className="h-4 w-5" />
        </button>

        {pill && (
          <svg viewBox="0 0 60 10" className="absolute -bottom-[9px] left-1/2 hidden h-[10px] w-[60px] -translate-x-1/2 md:block" aria-hidden="true">
            <path d="M0 0 L30 9 L60 0Z" fill="rgba(251,248,242,0.88)" />
          </svg>
        )}
      </motion.div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="site-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={{ clipPath: `circle(0% at ${SHEET_ORIGIN})` }}
            animate={{ clipPath: `circle(150% at ${SHEET_ORIGIN})` }}
            exit={{ clipPath: `circle(0% at ${SHEET_ORIGIN})` }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-0 z-50 flex flex-col bg-navy px-6 pb-10 pt-4 text-parchment md:hidden"
          >
            <div className="flex items-center justify-between">
              <BrandLogo layout="horizontal" tone="reversed" height={30} />
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-11 w-11 items-center justify-center rounded-2xl bg-parchment text-navy"
              >
                <span className="sr-only">Close menu</span>
                <RoofGlyph className="h-4 w-5 rotate-180" />
              </button>
            </div>
            <nav aria-label="Main" className="mt-14 flex flex-col gap-2">
              {site.links.map((l, i) => (
                <motion.div key={l.to} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.06 }}>
                  <NavLink
                    to={l.to}
                    end={l.to === '/'}
                    className={({ isActive }) => `block py-2 font-display text-[44px] leading-tight ${isActive ? 'text-mango' : 'text-parchment'}`}
                  >
                    {l.label}
                  </NavLink>
                </motion.div>
              ))}
            </nav>
            <div className="mt-auto flex flex-col gap-3">
              <DoorLink to={site.demo.to}>{site.demo.label}</DoorLink>
              <Link to={site.account.to} className="py-3 text-center font-semibold text-parchment underline-offset-4 hover:underline">
                {site.account.label}
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default SiteNav;
