import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import type { OfflineContent } from '../../models/landingTypes';
import { MorphSection } from '../motion/Morph';

const SIGNAL = [6, 10, 14, 18];

/** Diagonal split at the roof angle; the phone loses signal and its queued sales sync back in. */
const OfflineSection: React.FC<{ offline: OfflineContent }> = ({ offline }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const tilt = useTransform(scrollYProgress, [0, 1], [8, 22]);
  const clip = useTransform(tilt, (t) => `polygon(0 0, ${50 + t}% 0, ${50 - t}% 100%, 0 100%)`);
  const mobileClip = useTransform(tilt, (t) => `polygon(0 0, 100% 0, 100% ${42 - t / 3}%, 50% ${48 + t / 4}%, 0 ${42 - t / 3}%)`);
  const signal = useTransform(scrollYProgress, [0.3, 0.45, 0.6, 0.72], [1, 0.15, 0.15, 1]);
  const syncY = useTransform(scrollYProgress, [0.55, 0.75], [40, 0]);
  const syncOpacity = useTransform(scrollYProgress, [0.55, 0.7], [0, 1]);

  return (
    <MorphSection shape="door" tone="ember" className="overflow-hidden bg-ember-ink text-white">
      <div ref={ref} className="relative min-h-[640px] lg:min-h-[560px]">
        <motion.div style={{ clipPath: clip }} className="absolute inset-0 hidden bg-navy lg:block" />
        <motion.div style={{ clipPath: mobileClip }} className="absolute inset-0 bg-navy lg:hidden" />
        <div className="relative mx-auto grid max-w-[1240px] items-center gap-10 px-5 py-16 sm:px-8 lg:grid-cols-2 lg:py-24">
          <div className="mx-auto w-[210px] rounded-[30px] bg-navy-950 p-2.5 shadow-2xl">
            <div className="rounded-[22px] bg-parchment-50 p-4 text-navy">
              <div className="mb-4 flex items-end justify-between">
                <span className="text-[11px] font-semibold">Steward POS</span>
                <motion.span style={{ opacity: signal }} className="flex items-end gap-0.5" aria-hidden="true">
                  {SIGNAL.map((h) => <span key={h} className="w-1 rounded-sm bg-navy" style={{ height: h }} />)}
                </motion.span>
              </div>
              {['Sale #1041', 'Sale #1042', 'Sale #1043'].map((s, i) => (
                <motion.div key={s} style={{ y: syncY, opacity: syncOpacity }} transition={{ delay: i * 0.1 }} className="mb-2 flex justify-between rounded-lg bg-white px-3 py-2 text-[12px]">
                  <span>{s}</span>
                  <span className="font-semibold text-pandan-ink">Synced</span>
                </motion.div>
              ))}
              <p className="mt-3 rounded-lg bg-mango-light px-3 py-2 text-center text-[11px] font-medium">Saved on device while offline</p>
            </div>
          </div>
          <div className="lg:pl-12">
            <h2 className="font-display text-[clamp(34px,5vw,58px)] font-bold leading-[1.03]">{offline.title}</h2>
            <p className="mt-5 max-w-[44ch] text-[17px] text-white/95">{offline.body}</p>
          </div>
        </div>
      </div>
    </MorphSection>
  );
};

export default OfflineSection;
