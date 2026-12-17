import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';

interface PageLayoutProps {
  title: string;
  actions?: ReactNode;
  children: ReactNode;
}

/**
 * Admin page frame. The big serif title morphs into a compact sticky header once the page
 * scrolls, so the title and actions stay in reach without taking space.
 */
const PageLayout: React.FC<PageLayoutProps> = ({ title, actions, children }) => {
  const sentinel = useRef<HTMLDivElement>(null);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const el = sentinel.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => setCompact(!entry.isIntersecting));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="pb-28 md:pb-10">
      <div ref={sentinel} aria-hidden="true" className="h-px" />
      <motion.header
        initial={false}
        animate={{ paddingTop: compact ? 10 : 28, paddingBottom: compact ? 10 : 20 }}
        transition={{ type: 'spring', stiffness: 300, damping: 32 }}
        className={`sticky top-0 z-20 transition-[background-color,box-shadow] duration-300 ${
          compact ? 'bg-parchment/90 shadow-[0_10px_24px_-22px_rgba(31,43,68,0.6)] backdrop-blur-md' : 'bg-transparent'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 md:px-6">
          <motion.h1
            initial={false}
            animate={{ scale: compact ? 0.62 : 1 }}
            transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            style={{ originX: 0, originY: 0.5 }}
            className="font-display text-[30px] font-bold leading-tight text-ink-primary md:text-[38px]"
          >
            {title}
          </motion.h1>
          {actions}
        </div>
      </motion.header>
      <div className="mx-auto max-w-7xl px-4 pt-2 md:px-6">{children}</div>
    </div>
  );
};

export default PageLayout;
