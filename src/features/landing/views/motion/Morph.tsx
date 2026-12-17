import { createContext, useContext, useEffect, useRef, useState } from 'react';
import type { ElementType, ReactNode } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';
import { MORPH_PATHS } from '../../models/morphShapes';
import type { MorphShapeName, Tone } from '../../models/landingTypes';
import { useMediaQuery } from '../../../../shared/hooks/useMediaQuery';
import { TONE_HEX } from './tones';

interface MorphTarget {
  shape: MorphShapeName;
  tone: Tone;
  /** Full strength only where the right side of the section is empty; soft behind content. */
  bold?: boolean;
}

const MorphContext = createContext<(t: MorphTarget) => void>(() => {});

/**
 * The signature effect: one large shape fixed behind the site. Each <MorphSection> that crosses
 * the middle of the screen tells it which shape and colour to become; scroll also turns it slowly.
 */
export const MorphProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [target, setTarget] = useState<MorphTarget>({ shape: 'blob', tone: 'ember', bold: true });
  const reduce = useReducedMotion();
  const wide = useMediaQuery('(min-width: 1024px)');
  const opacity = wide && target.bold ? 0.92 : 0.2;
  const { scrollYProgress } = useScroll();
  const turn = useSpring(useTransform(scrollYProgress, [0, 1], [0, 140]), { stiffness: 40, damping: 20 });
  const drift = useTransform(scrollYProgress, [0, 0.5, 1], ['0%', '-6%', '4%']);

  return (
    <MorphContext.Provider value={setTarget}>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <motion.svg
          viewBox="0 0 200 200"
          className="absolute -right-[22vw] top-[6vh] w-[88vw] sm:-right-[12vw] sm:w-[62vw] lg:-right-[6vw] lg:top-[10vh] lg:w-[50vw] lg:max-w-[760px]"
          style={reduce ? undefined : { rotate: turn, y: drift }}
          initial={false}
          animate={{ opacity }}
          transition={{ duration: reduce ? 0 : 0.6 }}
        >
          <motion.path
            initial={false}
            animate={{ d: MORPH_PATHS[target.shape], fill: TONE_HEX[target.tone] }}
            transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 55, damping: 14, mass: 1.1 }}
          />
        </motion.svg>
      </div>
      {children}
    </MorphContext.Provider>
  );
};

interface MorphSectionProps {
  shape: MorphShapeName;
  bold?: boolean;
  tone: Tone;
  as?: ElementType;
  id?: string;
  className?: string;
  children: ReactNode;
}

/** A page section that sets the background shape while it sits in the middle of the screen. */
export const MorphSection: React.FC<MorphSectionProps> = ({ shape, tone, bold = false, as: Tag = 'section', id, className, children }) => {
  const ref = useRef<HTMLElement>(null);
  const setTarget = useContext(MorphContext);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setTarget({ shape, tone, bold })),
      { rootMargin: '-45% 0px -45% 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shape, tone, bold, setTarget]);

  return (
    <Tag ref={ref} id={id} className={`relative ${className ?? ''}`}>
      {children}
    </Tag>
  );
};

/** Inline shape that morphs from a circle into its own shape when scrolled into view. */
export const MorphGlyph: React.FC<{ shape: MorphShapeName; tone: Tone; className?: string }> = ({ shape, tone, className }) => (
  <svg viewBox="0 0 200 200" className={className} aria-hidden="true">
    <motion.path
      initial={{ d: MORPH_PATHS.circle, fill: '#DCCFB6' }}
      whileInView={{ d: MORPH_PATHS[shape], fill: TONE_HEX[tone] }}
      viewport={{ once: true, amount: 0.6 }}
      transition={{ type: 'spring', stiffness: 60, damping: 13, delay: 0.1 }}
    />
  </svg>
);
