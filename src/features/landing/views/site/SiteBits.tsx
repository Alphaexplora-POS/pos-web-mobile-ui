import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

/** The gold "door": the one primary call to action on a screen. */
export const DoorLink: React.FC<{ to: string; children: ReactNode; className?: string }> = ({ to, children, className = '' }) => (
  <Link
    to={to}
    className={`group inline-flex min-h-[48px] items-center justify-center gap-2 rounded-b-md rounded-t-2xl bg-gold px-6 py-3 font-semibold text-navy shadow-[0_10px_24px_-12px_rgba(125,95,30,0.8)] transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-mango ${className}`}
  >
    {children}
    <svg viewBox="0 0 16 16" className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true">
      <path d="M3 8h9M8 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  </Link>
);

/** Secondary action, outlined. Accepts an in-page "#id" or a route. */
export const GhostLink: React.FC<{ to: string; children: ReactNode; tone?: 'navy' | 'light' }> = ({ to, children, tone = 'navy' }) => {
  const cls = `inline-flex min-h-[48px] items-center justify-center rounded-2xl border-2 px-5 py-3 font-semibold transition-colors focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-mango ${
    tone === 'navy' ? 'border-navy text-navy hover:bg-navy hover:text-parchment' : 'border-parchment text-parchment hover:bg-parchment hover:text-navy'
  }`;
  return to.startsWith('#') ? <a href={to} className={cls}>{children}</a> : <Link to={to} className={cls}>{children}</Link>;
};

/** A value the owner has not supplied yet, shown as a clearly marked blank. */
export const Blank: React.FC<{ label?: string; dark?: boolean }> = ({ label = 'To be added', dark = false }) => (
  <span
    className={`inline-block rounded-md border border-dashed px-2 py-0.5 text-sm italic ${
      dark ? 'border-parchment/50 text-parchment/80' : 'border-navy-300 text-navy-700'
    }`}
  >
    {label}
  </span>
);

/** Small roof chevron used as an arrow / toggle glyph. */
export const RoofGlyph: React.FC<{ className?: string }> = ({ className = 'h-3 w-4' }) => (
  <svg viewBox="0 0 16 10" className={className} aria-hidden="true">
    <path d="M1 9 L8 2 L15 9" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="miter" />
  </svg>
);
