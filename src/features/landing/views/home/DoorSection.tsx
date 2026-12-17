import { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import type { DoorContent } from '../../models/landingTypes';
import { MorphSection } from '../motion/Morph';
import { DoorLink } from '../site/SiteBits';

/** A tall gold door that swings open as you scroll, revealing the call to action inside. */
const DoorSection: React.FC<{ door: DoorContent }> = ({ door }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'center center'] });
  const swing = useSpring(useTransform(scrollYProgress, [0.35, 1], [0, -82]), { stiffness: 80, damping: 20 });
  const glow = useTransform(scrollYProgress, [0.5, 1], [0, 1]);

  return (
    <MorphSection shape="house" tone="gold" className="py-20 sm:py-28">
      <div ref={ref} className="mx-auto flex max-w-[1240px] flex-col items-center px-5 text-center sm:px-8">
        <p className="font-display text-[clamp(28px,4vw,44px)] font-bold">{door.lead}</p>
        <div className="relative mt-10 h-[min(560px,70svh)] w-[min(380px,82vw)] [perspective:1400px]">
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-5 rounded-t-[190px] bg-navy px-8 text-parchment">
            <motion.div style={{ opacity: glow }} className="absolute inset-x-10 bottom-0 h-40 rounded-t-full bg-gold/25 blur-2xl" aria-hidden="true" />
            <h2 className="relative font-display text-[clamp(36px,5vw,56px)] font-bold">{door.title}</h2>
            <p className="relative max-w-[26ch] text-[16px] text-parchment/90">{door.body}</p>
            <DoorLink to={door.cta.to} className="relative w-full sm:w-auto">{door.cta.label}</DoorLink>
          </div>
          <motion.div
            style={{ rotateY: swing, transformOrigin: 'left center' }}
            className="absolute inset-0 rounded-t-[190px] border-[10px] border-gold-ink bg-gold shadow-[20px_0_40px_-20px_rgba(0,0,0,0.5)] [backface-visibility:hidden]"
            aria-hidden="true"
          >
            <span className="absolute right-8 top-1/2 h-5 w-5 rounded-full bg-gold-ink" />
            <span className="absolute inset-x-10 top-[30%] h-[22%] rounded-t-[80px] border-4 border-gold-ink/50" />
            <span className="absolute inset-x-10 bottom-10 h-[30%] rounded-md border-4 border-gold-ink/50" />
          </motion.div>
        </div>
      </div>
    </MorphSection>
  );
};

export default DoorSection;
