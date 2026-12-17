import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import BrandLogo from '../../../../shared/components/BrandLogo';
import type { SiteViewData } from '../../viewModels/useSiteViewModel';
import { Blank } from './SiteBits';

const WORD = 'STEWARD'.split('');

/** Navy footer: the roof edge rises as it arrives, then the giant wordmark slides up letter by letter. */
const SiteFooter: React.FC<{ site: SiteViewData }> = ({ site }) => (
  <footer className="relative z-10 mt-[-1px] text-parchment">
    <svg viewBox="0 0 1200 90" preserveAspectRatio="none" className="block h-[50px] w-full sm:h-[90px]" aria-hidden="true">
      <motion.path
        fill="#1F2B44"
        initial={{ d: 'M0 90 L600 90 L1200 90 Z' }}
        whileInView={{ d: 'M0 90 L600 0 L1200 90 Z' }}
        viewport={{ once: true, amount: 1 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
    <div className="bg-navy">
      <div className="mx-auto grid max-w-[1240px] gap-10 px-5 pb-6 pt-4 sm:px-8 md:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
        <div className="space-y-4">
          <BrandLogo layout="horizontal" tone="reversed" height={32} />
          <p className="max-w-xs text-[15px] text-navy-300">{site.footerNote}</p>
          <p className="font-display text-xl italic text-mango">{site.tagline}</p>
        </div>
        <nav aria-label="Website" className="flex flex-col gap-2 text-[15px]">
          <h2 className="mb-1 text-sm font-semibold text-navy-300">Website</h2>
          {site.links.map((l) => (
            <Link key={l.to} to={l.to} className="py-1 hover:text-mango">{l.label}</Link>
          ))}
        </nav>
        <nav aria-label="Account" className="flex flex-col gap-2 text-[15px]">
          <h2 className="mb-1 text-sm font-semibold text-navy-300">For your team</h2>
          <Link to={site.account.to} className="py-1 hover:text-mango">{site.account.label}</Link>
          <Link to="/register" className="py-1 hover:text-mango">Create an account</Link>
          <Link to={site.demo.to} className="py-1 hover:text-mango">{site.demo.label}</Link>
        </nav>
        <div className="flex flex-col gap-2 text-[15px]">
          <h2 className="mb-1 text-sm font-semibold text-navy-300">Contact</h2>
          {site.contact.map((c) => (
            <p key={c.label} className="flex flex-wrap items-baseline gap-2">
              <span className="w-16 text-navy-300">{c.label}</span>
              {c.value ?? <Blank dark />}
            </p>
          ))}
        </div>
      </div>

      <div className="mx-auto max-w-[1240px] overflow-hidden px-5 sm:px-8" aria-hidden="true">
        <div className="flex justify-between font-display text-[19vw] font-bold leading-[0.8] text-parchment lg:text-[230px]">
          {WORD.map((ch, i) => (
            <motion.span
              key={i}
              initial={{ y: '100%' }}
              whileInView={{ y: '0%' }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
            >
              {ch}
            </motion.span>
          ))}
        </div>
      </div>
      <p className="mx-auto max-w-[1240px] px-5 pb-6 pt-4 text-sm text-navy-300 sm:px-8">© {site.year} Steward POS</p>
    </div>
  </footer>
);

export default SiteFooter;
