import { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll } from 'framer-motion';
import type { CounterStep } from '../../models/landingTypes';
import { MorphSection } from '../motion/Morph';

// Where each item sits on the stage: scattered on the counter, then filed neatly inside the Box.
const MESSY = [
  { top: '8%', left: '6%', rotate: -12 },
  { top: '38%', left: '46%', rotate: 9 },
  { top: '60%', left: '4%', rotate: -5 },
];
const TIDY = [
  { top: '14%', left: '12%', rotate: 0 },
  { top: '40%', left: '12%', rotate: 0 },
  { top: '66%', left: '12%', rotate: 0 },
];

const TidyFace: React.FC<{ id: CounterStep['id'] }> = ({ id }) => {
  if (id === 'stock')
    return (
      <div className="space-y-1.5">
        {[['Bottled water', 'In stock', 'bg-pandan-light text-pandan-ink'], ['Ensaymada', 'Low', 'bg-mango-light text-navy']].map(([n, s, c]) => (
          <div key={n} className="flex items-center justify-between gap-2 text-[12px]">
            <span>{n}</span>
            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${c}`}>{s}</span>
          </div>
        ))}
      </div>
    );
  if (id === 'sales')
    return (
      <div className="flex items-end justify-between gap-2">
        <span className="font-display text-2xl font-bold">₱48,250</span>
        <svg viewBox="0 0 60 24" className="h-6 w-16" aria-hidden="true">
          <path d="M0 20 L12 14 L24 16 L36 8 L48 10 L60 2" fill="none" stroke="#2F9E6A" strokeWidth="3" />
        </svg>
      </div>
    );
  return (
    <div className="flex items-end gap-1.5">
      {[90, 70, 52, 36].map((h, i) => (
        <span key={h} className={`w-4 rounded-t ${['bg-navy', 'bg-lagoon', 'bg-ember', 'bg-pandan'][i]}`} style={{ height: h * 0.32 }} />
      ))}
    </div>
  );
};

/** Sticky stage: the clutter on a shop counter files itself into Steward screens as the story scrolls. */
const CounterSection: React.FC<{ title: string; steps: CounterStep[] }> = ({ title, steps }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start center', 'end center'] });
  const [active, setActive] = useState(-1);
  const [boxed, setBoxed] = useState(false);

  useMotionValueEvent(scrollYProgress, 'change', (p) => {
    setActive(Math.min(steps.length - 1, Math.floor((p - 0.08) / 0.27)));
    setBoxed(p > 0.85);
  });

  return (
    <MorphSection shape="box" tone="lagoon" className="py-20 sm:py-28">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <h2 className="max-w-[16ch] font-display text-[clamp(36px,5.5vw,64px)] font-bold leading-[1.02]">{title}</h2>
      </div>
      <div ref={ref} className="mx-auto mt-10 grid max-w-[1240px] gap-6 px-5 sm:px-8 lg:grid-cols-2 lg:gap-16">
        <div className="sticky top-20 z-10 h-[42svh] overflow-hidden rounded-[28px] bg-parchment-200 lg:top-28 lg:order-2 lg:h-[68svh]">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-[6%] h-[88%] w-[88%]" aria-hidden="true">
            <motion.rect
              x="1.5" y="1.5" width="97" height="97" rx="10"
              fill="none" stroke="#1F2B44" strokeWidth="1.2" vectorEffect="non-scaling-stroke"
              initial={false}
              animate={{ pathLength: boxed ? 1 : 0, opacity: boxed ? 1 : 0 }}
              transition={{ duration: 0.9 }}
              style={{ strokeWidth: 3 }}
            />
          </svg>
          {steps.map((s, i) => {
            const tidy = active >= i;
            return (
              <motion.div
                key={s.id}
                initial={false}
                animate={tidy ? TIDY[i] : MESSY[i]}
                transition={{ type: 'spring', stiffness: 90, damping: 15 }}
                className={`absolute w-[76%] rounded-2xl p-3 shadow-[0_12px_28px_-16px_rgba(31,43,68,0.55)] sm:p-4 lg:w-[72%] ${
                  tidy ? 'bg-white' : 'bg-[#FFFDF6] bg-[repeating-linear-gradient(transparent_0,transparent_19px,#E3DBCB_20px)]'
                }`}
              >
                {tidy ? (
                  <TidyFace id={s.id} />
                ) : (
                  <p className="font-display text-[15px] italic text-navy-700 sm:text-lg">{s.messyLabel}</p>
                )}
              </motion.div>
            );
          })}
        </div>

        <ol className="relative z-0 lg:order-1">
          {steps.map((s, i) => (
            <li key={s.id} className="flex min-h-[48svh] items-center lg:min-h-[68svh]">
              <motion.div
                animate={{ opacity: active === i || (i === 0 && active < 0) ? 1 : 0.35 }}
                className="rounded-[24px] bg-parchment-50/95 p-6 sm:p-8"
              >
                <h3 className="font-display text-[clamp(26px,3vw,36px)] font-bold leading-tight">{s.problem}</h3>
                <p className="mt-3 text-[17px] text-navy-700">{s.detail}</p>
                <p className="mt-5 flex gap-3 text-[17px] font-medium">
                  <span className="mt-2 h-2.5 w-2.5 shrink-0 rotate-45 bg-gold" aria-hidden="true" />
                  {s.fix}
                </p>
              </motion.div>
            </li>
          ))}
        </ol>
      </div>
    </MorphSection>
  );
};

export default CounterSection;
