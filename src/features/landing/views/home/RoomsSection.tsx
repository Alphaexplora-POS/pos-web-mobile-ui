import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';
import type { Room, RoomShape } from '../../models/landingTypes';
import { MorphSection } from '../motion/Morph';
import { TONE_PANEL } from '../motion/tones';
import { RoofGlyph } from '../site/SiteBits';

const SHAPE: Record<RoomShape, string> = {
  pill: 'rounded-[48px]',
  box: 'rounded-xl',
  roof: 'rounded-b-3xl [clip-path:polygon(0_9%,50%_0,100%_9%,100%_100%,0_100%)] pt-24',
  arch: 'rounded-b-3xl rounded-t-[220px] pt-28 sm:px-12',
};

/** A small, honest sketch of each part of the product. */
const RoomScreen: React.FC<{ id: Room['id'] }> = ({ id }) => (
  <div className="rounded-2xl bg-parchment-50 p-4 text-navy shadow-inner">
    {id === 'counter' && (
      <div className="grid grid-cols-3 gap-2">
        {['Coffee', 'Water', 'Bread', 'Juice', 'Rice', 'Tea'].map((n) => (
          <span key={n} className="rounded-lg bg-white px-2 py-3 text-center text-[11px] font-medium shadow-sm">{n}</span>
        ))}
        <span className="col-span-3 rounded-lg bg-ember-ink py-2 text-center text-xs font-semibold text-white">Charge</span>
      </div>
    )}
    {id === 'stockroom' && (
      <div className="space-y-2 text-[12px]">
        {[['Bottled water', '85', 'bg-pandan-light text-pandan-ink', 'In stock'], ['Ensaymada', '4', 'bg-mango-light text-navy', 'Low'], ['Iced coffee', '0', 'bg-ember-light text-ember-ink', 'Out']].map(([n, q, c, s]) => (
          <div key={n} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2">
            <span className="truncate">{n}</span>
            <span className="flex items-center gap-2"><span className="tabular-nums">{q}</span><span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${c}`}>{s}</span></span>
          </div>
        ))}
      </div>
    )}
    {id === 'office' && (
      <div className="flex h-28 items-end gap-2">
        {[['h-[90%]', 'bg-navy'], ['h-[70%]', 'bg-lagoon'], ['h-[55%]', 'bg-ember'], ['h-[40%]', 'bg-pandan'], ['h-[28%]', 'bg-mango']].map(([h, c]) => (
          <span key={c} className={`flex-1 rounded-t-md ${h} ${c}`} />
        ))}
      </div>
    )}
    {id === 'frontdoor' && (
      <div className="space-y-2 text-[12px]">
        {[['Owner', 'All branches'], ['Branch manager', 'Makati only'], ['Cashier', 'PIN sign-in']].map(([r, s]) => (
          <div key={r} className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2">
            <span className="font-semibold">{r}</span>
            <span className="text-navy-700">{s}</span>
          </div>
        ))}
      </div>
    )}
  </div>
);

const RoomCard: React.FC<{ room: Room; className?: string }> = ({ room, className = '' }) => (
  <article className={`flex flex-col gap-5 p-7 sm:p-9 ${TONE_PANEL[room.tone]} ${SHAPE[room.shape]} ${className}`}>
    <p className="text-sm font-semibold opacity-85">{room.name} · {room.product}</p>
    <h3 className="font-display text-[clamp(28px,3.2vw,40px)] font-bold leading-[1.05]">{room.title}</h3>
    <p className="text-[16px] leading-relaxed opacity-95">{room.body}</p>
    <ul className="space-y-1.5 text-[15px]">
      {room.points.map((p) => (
        <li key={p} className="flex gap-2"><span aria-hidden="true">—</span>{p}</li>
      ))}
    </ul>
    <div className="mt-auto"><RoomScreen id={room.id} /></div>
  </article>
);

/** Desktop: the section pins and vertical scroll walks sideways through the rooms. */
const PinnedRooms: React.FC<{ rooms: Room[] }> = ({ rooms }) => {
  const ref = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const x = useSpring(useTransform(scrollYProgress, [0.05, 0.95], [0, -distance]), { stiffness: 120, damping: 28 });

  useLayoutEffect(() => {
    const measure = () => track.current && setDistance(Math.max(0, track.current.scrollWidth - window.innerWidth + 64));
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);

  return (
    <div ref={ref} className="relative hidden h-[360vh] lg:block">
      <div className="sticky top-0 flex h-screen items-center overflow-hidden">
        <motion.div ref={track} style={{ x }} className="flex items-stretch gap-8 pl-[max(32px,calc((100vw-1240px)/2+32px))] pr-8">
          {rooms.map((r) => (
            <RoomCard key={r.id} room={r} className="h-[78vh] w-[min(560px,42vw)] shrink-0" />
          ))}
        </motion.div>
      </div>
    </div>
  );
};

/** Phones and tablets: a native swipe carousel with snap, arrows and dots. */
const SwipeRooms: React.FC<{ rooms: Room[] }> = ({ rooms }) => {
  const scroller = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const el = scroller.current;
    if (!el) return;
    const onScroll = () => {
      const card = el.firstElementChild as HTMLElement | null;
      if (card) setIndex(Math.round(el.scrollLeft / (card.offsetWidth + 16)));
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  const go = (i: number) => {
    const el = scroller.current;
    const target = el?.children[Math.max(0, Math.min(rooms.length - 1, i))] as HTMLElement | undefined;
    target?.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
  };

  return (
    <div className="lg:hidden" onKeyDown={(e) => { if (e.key === 'ArrowRight') go(index + 1); if (e.key === 'ArrowLeft') go(index - 1); }}>
      <div
        ref={scroller}
        tabIndex={0}
        aria-label="Rooms of the house"
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-4 [scrollbar-width:none] sm:scroll-px-8 sm:px-8 [&::-webkit-scrollbar]:hidden"
      >
        {rooms.map((r) => (
          <RoomCard key={r.id} room={r} className="w-[84vw] max-w-[440px] shrink-0 snap-start" />
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between px-5 sm:px-8">
        <div className="flex gap-2" aria-hidden="true">
          {rooms.map((r, i) => (
            <span key={r.id} className={`h-2.5 rounded-full transition-all ${i === index ? 'w-7 bg-navy' : 'w-2.5 bg-navy-300'}`} />
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => go(index - 1)} disabled={index === 0} className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy text-parchment disabled:opacity-30">
            <span className="sr-only">Previous room</span><RoofGlyph className="h-3 w-4 -rotate-90" />
          </button>
          <button type="button" onClick={() => go(index + 1)} disabled={index === rooms.length - 1} className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy text-parchment disabled:opacity-30">
            <span className="sr-only">Next room</span><RoofGlyph className="h-3 w-4 rotate-90" />
          </button>
        </div>
      </div>
    </div>
  );
};

const RoomsSection: React.FC<{ title: string; body: string; rooms: Room[] }> = ({ title, body, rooms }) => (
  <MorphSection id="rooms" shape="house" tone="pandan" bold className="py-20 lg:py-0 lg:pt-28">
    <div className="mx-auto mb-10 max-w-[1240px] px-5 sm:px-8 lg:mb-0">
      <h2 className="font-display text-[clamp(36px,5.5vw,64px)] font-bold leading-[1.02]">{title}</h2>
      <p className="mt-4 max-w-[52ch] text-[17px] text-navy-700">{body}</p>
    </div>
    <PinnedRooms rooms={rooms} />
    <SwipeRooms rooms={rooms} />
  </MorphSection>
);

export default RoomsSection;
