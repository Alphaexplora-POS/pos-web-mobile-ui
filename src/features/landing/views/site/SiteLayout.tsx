import { Suspense, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { useSiteViewModel } from '../../viewModels/useSiteViewModel';
import { MorphProvider } from '../motion/Morph';
import SiteNav from './SiteNav';
import SiteFooter from './SiteFooter';

/** Shell of the public website: nav, the morphing background, the page, the footer. */
const SiteLayout: React.FC = () => {
  const { data: site } = useSiteViewModel();
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative min-h-screen overflow-x-clip bg-parchment font-sans text-navy antialiased">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[60] focus:rounded-lg focus:bg-navy focus:px-4 focus:py-2 focus:text-parchment">
          Skip to content
        </a>
        <MorphProvider>
          <SiteNav site={site} />
          <main id="main" className="relative z-10">
            <Suspense fallback={<div className="min-h-screen" />}>
              <Outlet />
            </Suspense>
          </main>
          <SiteFooter site={site} />
        </MorphProvider>
      </div>
    </MotionConfig>
  );
};

export default SiteLayout;
