import { useRef } from 'react';
import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from 'framer-motion';
import { useAboutViewModel } from '../viewModels/usePageContentViewModels';
import type { AboutContent } from '../models/landingTypes';
import HouseDraw from './motion/HouseDraw';
import { MorphGlyph, MorphSection } from './motion/Morph';
import Reveal from './motion/Reveal';
import { TONE_TEXT } from './motion/tones';
import { Blank, DoorLink } from './site/SiteBits';

const Word: React.FC<{ word: string; progress: MotionValue<number>; range: [number, number] }> = ({ word, progress, range }) => {
  const opacity = useTransform(progress, range, [0.18, 1]);
  return <motion.span style={{ opacity }}>{word} </motion.span>;
};

/** Hebrews 3:6, read aloud by the scroll: each word darkens in turn. */
const VerseSection: React.FC<{ about: AboutContent }> = ({ about }) => {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const words = about.verse.text.split(' ');

  return (
    <MorphSection shape="door" tone="gold" className="pt-24">
      <div ref={ref} className="relative h-[220svh]">
        <div className="sticky top-0 flex min-h-[100svh] items-center">
          <div className="mx-auto grid max-w-[1240px] gap-8 px-5 sm:px-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="mb-6 text-[15px] font-semibold text-gold-ink">Why Steward</p>
              <blockquote className="font-display text-[clamp(30px,4.6vw,62px)] font-semibold italic leading-[1.12]">
                {words.map((w, i) =>
                  reduce ? (
                    <span key={i}>{w} </span>
                  ) : (
                    <Word key={i} word={w} progress={scrollYProgress} range={[i / words.length * 0.8, (i + 1) / words.length * 0.8]} />
                  ),
                )}
              </blockquote>
              <p className="mt-6 text-[15px] font-semibold tracking-wide text-navy-700">{about.verse.reference}</p>
            </div>
            <HouseDraw trigger="view" className="hidden w-[220px] lg:block" />
          </div>
        </div>
      </div>
      <div className="mx-auto grid max-w-[1240px] gap-6 px-5 pb-24 sm:px-8 lg:grid-cols-[0.8fr_1.2fr]">
        <Reveal as="h2" className="font-display text-[clamp(34px,4.6vw,56px)] font-bold leading-[1.03]">{about.meaning.title}</Reveal>
        <Reveal as="p" delay={0.1} className="text-[18px] leading-relaxed text-navy-700 lg:pt-3">{about.meaning.body}</Reveal>
      </div>
    </MorphSection>
  );
};

/** The road so far: a gold path that draws itself, with milestones alternating along it. */
const StorySection: React.FC<{ story: AboutContent['story'] }> = ({ story }) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 70%', 'end 60%'] });
  return (
    <MorphSection shape="blob" tone="pandan" className="bg-parchment-50 py-20 sm:py-28">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
        <h2 className="font-display text-[clamp(34px,5vw,60px)] font-bold">{story.title}</h2>
        <p className="mt-3 text-[17px] text-navy-700">{story.body}</p>
      </div>
      <div ref={ref} className="relative mx-auto mt-12 max-w-[1000px] px-5 sm:px-8">
        <svg viewBox="0 0 100 400" preserveAspectRatio="none" className="absolute inset-y-0 left-5 h-full w-10 sm:left-8 md:left-1/2 md:w-24 md:-translate-x-1/2" aria-hidden="true">
          <path d="M50 0 C0 60 100 120 50 200 S0 340 50 400" fill="none" stroke="#DCCFB6" strokeWidth="3" vectorEffect="non-scaling-stroke" />
          <motion.path d="M50 0 C0 60 100 120 50 200 S0 340 50 400" fill="none" stroke="#B8913A" strokeWidth="4" vectorEffect="non-scaling-stroke" style={{ pathLength: scrollYProgress }} />
        </svg>
        <ol className="relative space-y-10 md:space-y-16">
          {story.milestones.map((m, i) => (
            <Reveal as="li" key={i} className={`pl-14 md:w-1/2 md:pl-0 ${i % 2 ? 'md:ml-auto md:pl-16' : 'md:pr-16 md:text-right'}`}>
              <div className="rounded-[24px] bg-white p-6 shadow-[0_16px_40px_-28px_rgba(31,43,68,0.6)]">
                <p className="text-sm font-semibold text-gold-ink">{m.when ?? <Blank label="Date to add" />}</p>
                <h3 className="mt-2 font-display text-2xl font-bold">{m.title ?? <Blank label="Milestone to add" />}</h3>
                <p className="mt-2 text-[16px] text-navy-700">{m.body ?? <Blank label="A sentence or two to add" />}</p>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </MorphSection>
  );
};

const AboutPage: React.FC = () => {
  const { data: about } = useAboutViewModel();
  return (
    <>
      <VerseSection about={about} />
      <StorySection story={about.story} />

      <MorphSection shape="box" tone="navy" className="py-20 sm:py-28">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <h2 className="font-display text-[clamp(34px,5vw,60px)] font-bold">{about.values.title}</h2>
          <div className="mt-12 grid gap-12 md:grid-cols-3 md:gap-8">
            {about.values.items.map((v, i) => (
              <Reveal key={v.name} delay={i * 0.12} className={`flex items-start gap-5 md:flex-col ${['md:mt-0', 'md:mt-20', 'md:mt-8'][i]}`}>
                <MorphGlyph shape={v.shape} tone={v.tone} className="w-[38%] max-w-[170px] shrink-0 md:w-[70%] md:max-w-[220px]" />
                <div>
                  <p className={`text-sm font-semibold ${TONE_TEXT[v.tone]}`}>{v.part}</p>
                  <h3 className="mt-1 font-display text-[32px] font-bold leading-tight">{v.name}</h3>
                  <p className="mt-2 max-w-[32ch] text-[16px] text-navy-700">{v.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </MorphSection>

      <MorphSection shape="circle" tone="lagoon" className="bg-pandan-ink py-20 text-white sm:py-24">
        <div className="mx-auto grid max-w-[1240px] items-center gap-8 px-5 sm:px-8 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="font-display text-[clamp(32px,4.6vw,54px)] font-bold">{about.maker.title}</h2>
            <p className="mt-4 max-w-[48ch] text-[17px] text-white/90">{about.maker.body}</p>
          </div>
          <div className="flex flex-col items-start gap-4 md:items-end">
            <p className="font-display text-2xl">{about.cta.title}</p>
            <DoorLink to={about.cta.to}>{about.cta.label}</DoorLink>
          </div>
        </div>
      </MorphSection>
    </>
  );
};

export default AboutPage;
