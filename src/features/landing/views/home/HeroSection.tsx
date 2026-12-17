import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import type { HeroContent, SampleSale } from '../../models/landingTypes';
import { formatPeso } from '../../viewModels/usePageContentViewModels';
import HouseDraw from '../motion/HouseDraw';
import { MorphSection } from '../motion/Morph';
import { DoorLink, GhostLink } from '../site/SiteBits';

const PhoneSale: React.FC<{ sale: SampleSale }> = ({ sale }) => {
  const total = sale.lines.reduce((sum, l) => sum + l.qty * l.price, 0);
  return (
    <div className="w-[190px] rounded-[30px] bg-navy p-2.5 shadow-[0_30px_60px_-24px_rgba(20,28,46,0.7)] sm:w-[220px]">
      <div className="space-y-2.5 rounded-[22px] bg-parchment-50 p-4 text-navy">
        <p className="text-[11px] font-medium text-navy-700">{sale.branch}</p>
        {sale.lines.map((l) => (
          <div key={l.name} className="flex justify-between gap-2 border-b border-dashed border-parchment-300 pb-1.5 text-[12px]">
            <span>{l.name} ×{l.qty}</span>
            <span className="tabular-nums">{formatPeso(l.qty * l.price)}</span>
          </div>
        ))}
        <p className="pt-1 font-display text-[28px] font-bold leading-none tabular-nums">{formatPeso(total)}</p>
        <p className="rounded-xl bg-ember-ink py-2.5 text-center text-[13px] font-semibold text-white">{sale.payLabel} {formatPeso(total)}</p>
      </div>
    </div>
  );
};

const HeroSection: React.FC<{ hero: HeroContent; sale: SampleSale }> = ({ hero, sale }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const houseY = useTransform(scrollYProgress, [0, 1], ['0%', '-22%']);
  const houseScale = useTransform(scrollYProgress, [0, 1], [1, 0.86]);
  const phoneRotate = useTransform(scrollYProgress, [0, 1], [-8, 4]);

  return (
    <MorphSection shape="blob" tone="ember" bold className="min-h-[100svh] pt-24 sm:pt-28">
      <div ref={ref} className="mx-auto grid max-w-[1240px] items-center gap-8 px-5 pb-16 sm:px-8 lg:min-h-[calc(100svh-7rem)] lg:grid-cols-[1.1fr_1fr]">
        <div>
          <h1 className="font-display text-[clamp(48px,9vw,112px)] font-bold leading-[0.95] tracking-[-0.02em]">
            <motion.span className="block" initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
              {hero.lineOne}
            </motion.span>
            <motion.span
              className="block pl-[0.9em]"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, delay: 0.15 }}
            >
              {hero.lineTwoLead} <em className="font-semibold text-ember-ink">{hero.lineTwoAccent}</em>
            </motion.span>
          </h1>
          <motion.p
            className="mt-7 max-w-[46ch] text-[17px] leading-relaxed text-navy-700 sm:text-lg"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.45 }}
          >
            {hero.body}
          </motion.p>
          <motion.div className="mt-8 flex flex-col gap-3 sm:flex-row" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
            <DoorLink to={hero.primary.to}>{hero.primary.label}</DoorLink>
            <GhostLink to={hero.secondary.to}>{hero.secondary.label}</GhostLink>
          </motion.div>
        </div>

        <motion.div style={{ y: houseY, scale: houseScale }} className="relative mx-auto aspect-square w-full max-w-[300px] sm:max-w-[420px] lg:max-w-[520px]">
          <HouseDraw className="h-full w-full drop-shadow-[0_20px_30px_rgba(31,43,68,0.18)]" />
          <motion.div
            style={{ rotate: phoneRotate }}
            initial={{ opacity: 0, y: 60 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 1.6, type: 'spring', stiffness: 120, damping: 16 }}
            className="absolute bottom-[-12%] right-[-4%] sm:right-[-8%]"
          >
            <PhoneSale sale={sale} />
          </motion.div>
        </motion.div>
      </div>
      <p className="mx-auto max-w-[1240px] px-5 pb-6 text-xs text-navy-700 sm:px-8">Sample sale shown for illustration.</p>
    </MorphSection>
  );
};

export default HeroSection;
