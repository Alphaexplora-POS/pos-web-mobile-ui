import { motion } from 'framer-motion';
import type { IslandsContent } from '../../models/landingTypes';
import { MorphSection } from '../motion/Morph';
import Reveal from '../motion/Reveal';

/** The archipelago in dots; branch dots light up and connect back to the owner's home branch. */
const IslandsSection: React.FC<{ islands: IslandsContent }> = ({ islands }) => {
  const home = islands.branches.find((b) => b.isHome) ?? islands.branches[0];
  return (
    <MorphSection shape="circle" tone="mango" className="bg-lagoon-ink py-20 text-white sm:py-28">
      <div className="mx-auto grid max-w-[1240px] items-center gap-10 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
        <svg viewBox="0 0 200 280" className="mx-auto w-full max-w-[360px]" role="img" aria-label="Map of the Philippines with sample branches in Baguio, Manila, Iloilo, Cebu and Davao">
          {islands.dots.map(([x, y], i) => (
            <motion.circle
              key={`${x}-${y}`}
              cx={x} cy={y} r={3.2} fill="#F6F1E7"
              initial={{ opacity: 0, scale: 0 }}
              whileInView={{ opacity: 0.55, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.012 }}
            />
          ))}
          {islands.branches.filter((b) => b !== home).map((b, i) => (
            <motion.path
              key={b.id}
              d={`M${home.x} ${home.y} Q${(home.x + b.x) / 2 + 18} ${(home.y + b.y) / 2 - 10} ${b.x} ${b.y}`}
              fill="none" stroke="#F5B83D" strokeWidth={1.6} strokeDasharray="1 0"
              initial={{ pathLength: 0 }}
              whileInView={{ pathLength: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.8 + i * 0.25, duration: 0.8 }}
            />
          ))}
          {islands.branches.map((b, i) => (
            <motion.g key={b.id} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ delay: 0.6 + i * 0.25 }}>
              <circle cx={b.x} cy={b.y} r={b.isHome ? 7 : 5} fill={b.isHome ? '#B8913A' : '#F5B83D'} stroke="#1E5FA8" strokeWidth={2} />
              <text x={b.x + 10} y={b.y + 4} fontSize="11" fontWeight="600" fill="#FFFFFF">{b.label}</text>
            </motion.g>
          ))}
        </svg>

        <div>
          <Reveal as="h2" className="font-display text-[clamp(36px,5.5vw,64px)] font-bold leading-[1.02]">{islands.title}</Reveal>
          <Reveal as="p" delay={0.1} className="mt-4 max-w-[48ch] text-[17px] text-white/90">{islands.body}</Reveal>
          <dl className="mt-10 grid gap-6 sm:grid-cols-3">
            {islands.facts.map((f, i) => (
              <Reveal key={f.title} delay={0.2 + i * 0.1} className="border-t-2 border-mango pt-4">
                <dt className="font-display text-2xl font-bold">{f.title}</dt>
                <dd className="mt-2 text-[15px] text-white/90">{f.body}</dd>
              </Reveal>
            ))}
          </dl>
          <p className="mt-8 text-xs text-white/75">Branch names are examples.</p>
        </div>
      </div>
    </MorphSection>
  );
};

export default IslandsSection;
