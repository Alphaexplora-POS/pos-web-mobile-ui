import { useRef, useState } from 'react';
import { AnimatePresence, motion, useMotionValueEvent, useScroll, useTransform } from 'framer-motion';
import { useServicesViewModel } from '../viewModels/usePageContentViewModels';
import type { Service, ServicesContent } from '../models/landingTypes';
import { MORPH_PATHS } from '../models/morphShapes';
import { MorphSection } from './motion/Morph';
import { TONE_HEX, TONE_PANEL, TONE_SOFT } from './motion/tones';
import { DoorLink, RoofGlyph } from './site/SiteBits';
import HouseDraw from './motion/HouseDraw';

const INDEX_SHAPES = ['blob', 'box', 'circle', 'house', 'door', 'box'] as const;

/** Big typographic index; the line you hover (or that sits mid-screen on touch) swells and gets its shape. */
const ServiceIndex: React.FC<{ intro: ServicesContent['intro']; items: Service[] }> = ({ intro, items }) => {
  const [active, setActive] = useState(0);
  const current = items[active];
  return (
    <MorphSection shape="blob" tone="lagoon" className="pb-16 pt-28 sm:pb-24 sm:pt-36">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <h1 className="max-w-[14ch] font-display text-[clamp(44px,7vw,92px)] font-bold leading-[0.98]">{intro.title}</h1>
        <p className="mt-5 max-w-[48ch] text-[17px] text-navy-700 sm:text-lg">{intro.body}</p>
        <div className="relative mt-14">
          <svg viewBox="0 0 200 200" className="pointer-events-none absolute -top-10 right-0 hidden w-[34%] max-w-[380px] lg:block" aria-hidden="true">
            <motion.path
              initial={false}
              animate={{ d: MORPH_PATHS[INDEX_SHAPES[active % INDEX_SHAPES.length]], fill: TONE_HEX[current.tone] }}
              transition={{ type: 'spring', stiffness: 70, damping: 14 }}
            />
          </svg>
          <ol className="relative border-t border-parchment-300">
            {items.map((s, i) => (
              <motion.li
                key={s.id}
                onViewportEnter={() => window.matchMedia('(hover: none)').matches && setActive(i)}
                viewport={{ margin: '-48% 0px -48% 0px' }}
                className="border-b border-parchment-300"
              >
                <a
                  href={`#${s.id}`}
                  onMouseEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className="group flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 py-5 lg:pr-[38%]"
                >
                  <motion.span
                    animate={{ x: active === i ? 12 : 0 }}
                    className={`font-display text-[clamp(30px,5vw,60px)] font-bold leading-none transition-colors ${active === i ? 'text-navy' : 'text-navy/40'}`}
                  >
                    {s.name}
                  </motion.span>
                  <span className="flex flex-wrap gap-2">
                    {s.facts.map((f) => (
                      <span key={f} className={`rounded-full px-3 py-1 text-xs font-semibold ${TONE_SOFT[s.tone]}`}>{f}</span>
                    ))}
                  </span>
                </a>
              </motion.li>
            ))}
          </ol>
        </div>
      </div>
    </MorphSection>
  );
};

/** A sketch of each service on a sheet of paper. */
const ServiceSheet: React.FC<{ service: Service }> = ({ service }) => (
  <div className="space-y-3 rounded-2xl bg-parchment-50 p-5">
    <div className="flex items-center justify-between">
      <span className="h-3 w-24 rounded-full bg-navy/80" />
      <span className="h-6 w-16 rounded-lg" style={{ background: TONE_HEX[service.tone] }} />
    </div>
    {service.points.slice(0, 3).map((p) => (
      <div key={p} className="flex items-center gap-3 rounded-xl bg-white px-3 py-3 text-[13px] shadow-sm">
        <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: TONE_HEX[service.tone] }} />
        <span className="truncate">{p}</span>
      </div>
    ))}
  </div>
);

const ServiceDetail: React.FC<{ service: Service; flip: boolean }> = ({ service, flip }) => (
  <MorphSection id={service.id} shape={flip ? 'box' : 'circle'} tone={service.tone} className="scroll-mt-24 py-12 sm:py-16">
    <div className="mx-auto grid max-w-[1140px] items-center gap-6 px-5 sm:px-8 md:grid-cols-2 md:gap-10">
      <motion.div
        initial={{ rotate: flip ? 6 : -6, x: flip ? 40 : -40, opacity: 0 }}
        whileInView={{ rotate: flip ? 2 : -2, x: 0, opacity: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ type: 'spring', stiffness: 70, damping: 16 }}
        className={`rounded-[28px] bg-white p-4 shadow-[0_24px_50px_-30px_rgba(31,43,68,0.6)] ${flip ? 'md:order-2' : ''}`}
      >
        <ServiceSheet service={service} />
      </motion.div>
      <motion.div
        initial={{ rotate: flip ? -5 : 5, y: 40, opacity: 0 }}
        whileInView={{ rotate: flip ? -1 : 1, y: 0, opacity: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ type: 'spring', stiffness: 70, damping: 16, delay: 0.1 }}
        className={`rounded-[28px] p-7 sm:p-9 ${TONE_PANEL[service.tone]}`}
      >
        <h2 className="font-display text-[clamp(30px,3.6vw,44px)] font-bold leading-tight">{service.name}</h2>
        <p className="mt-3 text-[17px] opacity-95">{service.summary}</p>
        <ul className="mt-5 space-y-2 text-[16px]">
          {service.points.map((p) => (
            <li key={p} className="flex gap-3"><span className="mt-2 h-2 w-2 shrink-0 rotate-45 bg-current opacity-70" aria-hidden="true" />{p}</li>
          ))}
        </ul>
      </motion.div>
    </div>
  </MorphSection>
);

const ROOF_POINTS: [number, number][] = [[60, 250], [190, 130], [410, 130], [540, 250]];

/** Setup steps climbing a roof; a gold door marker walks the steps as you scroll. */
const SetupSection: React.FC<{ setup: ServicesContent['setup'] }> = ({ setup }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 55%'] });
  const [reached, setReached] = useState(0);
  useMotionValueEvent(scrollYProgress, 'change', (p) => setReached(Math.min(3, Math.floor(p * 4))));
  const markerX = useTransform(scrollYProgress, [0, 0.33, 0.66, 1], ROOF_POINTS.map((p) => p[0] - 9));
  const markerY = useTransform(scrollYProgress, [0, 0.33, 0.66, 1], ROOF_POINTS.map((p) => p[1] - 34));
  const fill = useTransform(scrollYProgress, [0, 1], ['0%', '100%']);

  return (
    <MorphSection shape="house" tone="mango" className="bg-navy py-20 text-parchment sm:py-28">
      <div ref={ref} className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <h2 className="max-w-[18ch] font-display text-[clamp(34px,5vw,60px)] font-bold leading-[1.03]">{setup.title}</h2>

        <div className="relative mt-12 hidden lg:block">
          <svg viewBox="0 0 600 290" className="w-full" aria-hidden="true">
            <path d="M20 280 L300 30 L580 280" fill="none" stroke="#33456B" strokeWidth="6" strokeLinejoin="round" />
            <motion.path d="M20 280 L300 30 L580 280" fill="none" stroke="#F5B83D" strokeWidth="6" strokeLinejoin="round" style={{ pathLength: scrollYProgress }} />
            {ROOF_POINTS.map(([x, y], i) => (
              <circle key={x} cx={x} cy={y} r="11" fill={reached >= i ? '#F5B83D' : '#1F2B44'} stroke="#F5B83D" strokeWidth="3" />
            ))}
            <motion.rect width="18" height="26" rx="2" fill="#B8913A" stroke="#F6F1E7" strokeWidth="2" style={{ x: markerX, y: markerY }} />
          </svg>
          {setup.steps.map((s, i) => (
            <div
              key={s.title}
              className={`absolute w-[22%] transition-opacity duration-500 ${reached >= i ? 'opacity-100' : 'opacity-30'}`}
              style={{ left: `${(ROOF_POINTS[i][0] / 600) * 100 - 11}%`, top: `${(ROOF_POINTS[i][1] / 290) * 100 + 8}%`, textAlign: 'center' }}
            >
              <h3 className="font-display text-2xl font-bold">{s.title}</h3>
              <p className="mt-1 text-[15px] text-parchment/85">{s.body}</p>
            </div>
          ))}
          <div className="h-28" />
        </div>

        <ol className="relative mt-10 space-y-8 pl-10 lg:hidden">
          <span className="absolute bottom-2 left-[11px] top-2 w-1 rounded-full bg-navy-700" aria-hidden="true" />
          <motion.span style={{ height: fill }} className="absolute left-[11px] top-2 w-1 rounded-full bg-mango" aria-hidden="true" />
          {setup.steps.map((s, i) => (
            <li key={s.title} className={`relative transition-opacity duration-500 ${reached >= i ? 'opacity-100' : 'opacity-40'}`}>
              <span className={`absolute -left-10 top-1 h-6 w-6 rounded-full border-[3px] border-mango ${reached >= i ? 'bg-mango' : 'bg-navy'}`} aria-hidden="true" />
              <h3 className="font-display text-2xl font-bold">{s.title}</h3>
              <p className="mt-1 text-[16px] text-parchment/85">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </MorphSection>
  );
};

const PricingSection: React.FC<{ pricing: ServicesContent['pricing'] }> = ({ pricing }) => (
  <MorphSection shape="box" tone="ember" className="py-20 sm:py-28">
    <div className="mx-auto grid max-w-[1240px] items-end gap-10 px-5 sm:px-8 lg:grid-cols-2">
      <div className="flex items-end justify-center gap-4 sm:gap-8">
        {pricing.sizes.map((size, i) => (
          <motion.figure
            key={size}
            initial={{ scaleY: 0, opacity: 0 }}
            whileInView={{ scaleY: 1, opacity: 1 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.2, type: 'spring', stiffness: 80, damping: 14 }}
            style={{ originY: 1 }}
            className="flex flex-col items-center gap-3"
          >
            <div style={{ width: [72, 108, 150][i] }}>
              <HouseDraw trigger="view" stroke={['#1F2B44', '#1E5FA8', '#B53A20'][i]} className="w-full" />
            </div>
            <figcaption className="text-center text-sm font-semibold">{size}</figcaption>
          </motion.figure>
        ))}
      </div>
      <div>
        <h2 className="font-display text-[clamp(34px,5vw,58px)] font-bold leading-[1.03]">{pricing.title}</h2>
        <p className="mt-4 max-w-[46ch] text-[17px] text-navy-700">{pricing.body}</p>
        <DoorLink to={pricing.cta.to} className="mt-8">{pricing.cta.label}</DoorLink>
      </div>
    </div>
  </MorphSection>
);

const FaqSection: React.FC<{ faq: ServicesContent['faq'] }> = ({ faq }) => {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <MorphSection shape="door" tone="pandan" className="bg-parchment-50 py-20 sm:py-28">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <h2 className="font-display text-[clamp(34px,5vw,58px)] font-bold">{faq.title}</h2>
        <div className="mt-10 grid gap-3 md:grid-cols-2 md:items-start">
          {faq.items.map((f, i) => (
            <div key={f.q} className="rounded-[20px] bg-white shadow-[0_10px_30px_-24px_rgba(31,43,68,0.6)]">
              <h3>
                <button
                  type="button"
                  aria-expanded={open === i}
                  onClick={() => setOpen(open === i ? null : i)}
                  className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-[17px] font-semibold"
                >
                  {f.q}
                  <motion.span animate={{ rotate: open === i ? 0 : 180 }} className="shrink-0 text-ember-ink"><RoofGlyph /></motion.span>
                </button>
              </h3>
              <AnimatePresence initial={false}>
                {open === i && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                    <p className="px-5 pb-5 text-[16px] text-navy-700">{f.a}</p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>
      </div>
    </MorphSection>
  );
};

const ServicesPage: React.FC = () => {
  const { data } = useServicesViewModel();
  return (
    <>
      <ServiceIndex intro={data.intro} items={data.items} />
      {data.items.map((s, i) => (
        <ServiceDetail key={s.id} service={s} flip={i % 2 === 1} />
      ))}
      <SetupSection setup={data.setup} />
      <PricingSection pricing={data.pricing} />
      <FaqSection faq={data.faq} />
    </>
  );
};

export default ServicesPage;
