import { motion } from 'framer-motion';

interface HouseDrawProps {
  className?: string;
  stroke?: string;
  door?: string;
  /** 'mount' draws on load; 'view' draws when scrolled into view. */
  trigger?: 'mount' | 'view';
}

const BOX = 'M60 8 H94 A18 18 0 0 1 112 26 V94 A18 18 0 0 1 94 112 H26 A18 18 0 0 1 8 94 V26 A18 18 0 0 1 26 8 H60';
const ROOF = 'M30 87 L60 33 L90 87';

/** The Steward symbol drawing itself: the Box outlines, the Roof rises, the Door lights up. */
const HouseDraw: React.FC<HouseDrawProps> = ({ className, stroke = '#1F2B44', door = '#B8913A', trigger = 'mount' }) => {
  const play = trigger === 'mount' ? { animate: 'drawn' } : { whileInView: 'drawn', viewport: { once: true, amount: 0.5 } };
  return (
    <motion.svg viewBox="0 0 120 120" className={className} initial="hidden" {...play} role="img" aria-label="Steward POS symbol">
      <motion.path
        d={BOX}
        fill="none"
        stroke={stroke}
        strokeWidth={7}
        strokeLinecap="round"
        variants={{ hidden: { pathLength: 0 }, drawn: { pathLength: 1, transition: { duration: 1.1, ease: 'easeInOut' } } }}
      />
      <motion.path
        d={ROOF}
        fill="none"
        stroke={stroke}
        strokeWidth={9}
        strokeLinejoin="miter"
        variants={{
          hidden: { pathLength: 0, y: 14 },
          drawn: { pathLength: 1, y: 0, transition: { delay: 0.8, duration: 0.7, ease: 'easeOut' } },
        }}
      />
      <motion.rect
        x={54}
        y={65}
        width={12}
        height={22}
        fill={door}
        style={{ originY: 1 }}
        variants={{
          hidden: { scaleY: 0, opacity: 0 },
          drawn: { scaleY: 1, opacity: 1, transition: { delay: 1.4, duration: 0.45, ease: 'backOut' } },
        }}
      />
    </motion.svg>
  );
};

export default HouseDraw;
