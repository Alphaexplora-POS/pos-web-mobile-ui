import { useState } from 'react';
import { motion } from 'framer-motion';
import { useContactViewModel } from '../viewModels/useContactViewModel';
import type { ContactValues } from '../models/contactModel';
import { MORPH_PATHS } from '../models/morphShapes';
import { MorphSection } from './motion/Morph';
import Reveal from './motion/Reveal';
import { Blank } from './site/SiteBits';

const fieldCls =
  'mt-1.5 block min-h-[48px] w-full rounded-xl border border-parchment-300 bg-white px-4 py-3 text-[16px] text-navy placeholder:text-navy-300 focus:border-navy focus:outline-none focus:ring-[3px] focus:ring-mango/60 aria-[invalid=true]:border-error';

const Field: React.FC<{ id: keyof ContactValues; label: string; error?: string; optional?: boolean; children: React.ReactNode }> = ({ id, label, error, optional, children }) => (
  <div>
    <label htmlFor={id} className="text-[15px] font-semibold">
      {label} {optional && <span className="font-normal text-navy-700">(optional)</span>}
    </label>
    {children}
    {error && <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-error">{error}</p>}
  </div>
);

/** A shop-door sign: question on the front, answer on the back. */
const FlipSign: React.FC<{ q: string; a: string; index: number }> = ({ q, a, index }) => {
  const [flipped, setFlipped] = useState(false);
  return (
    <Reveal delay={index * 0.1} className="[perspective:1000px]">
      <button
        type="button"
        onClick={() => setFlipped((f) => !f)}
        aria-pressed={flipped}
        className="relative block h-48 w-full text-left [transform-style:preserve-3d]"
      >
        <motion.span
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={{ type: 'spring', stiffness: 90, damping: 14 }}
          className="absolute inset-0 block [transform-style:preserve-3d]"
        >
          <span className="absolute inset-0 flex flex-col justify-between rounded-t-[80px] rounded-b-2xl bg-white p-6 pt-10 shadow-[0_14px_34px_-24px_rgba(31,43,68,0.6)] [backface-visibility:hidden]">
            <span className="font-display text-[22px] font-bold leading-tight">{q}</span>
            <span className="text-sm font-semibold text-ember-ink">Tap to flip</span>
          </span>
          <span className="absolute inset-0 flex items-center rounded-t-[80px] rounded-b-2xl bg-navy p-6 pt-10 text-[17px] text-parchment [backface-visibility:hidden] [transform:rotateY(180deg)]">
            {a}
          </span>
        </motion.span>
      </button>
    </Reveal>
  );
};

const ContactPage: React.FC = () => {
  const { data, form, onSubmit, status, isTyping, isLoading, error } = useContactViewModel();
  const { register, formState } = form;
  const errors = formState.errors;
  const shape = status === 'held' || status === 'sent' ? 'house' : isTyping ? 'box' : 'blob';
  const aria = (id: keyof ContactValues) => ({
    'aria-invalid': errors[id] ? true : undefined,
    'aria-describedby': errors[id] ? `${id}-error` : undefined,
  });

  return (
    <>
      <MorphSection shape="circle" tone="ember" className="pt-20 lg:pt-0">
        <div className="grid lg:min-h-[100svh] lg:grid-cols-[0.9fr_1.1fr]">
          <div className="relative overflow-hidden bg-navy px-5 pb-12 pt-12 text-parchment sm:px-8 lg:pb-16 lg:pt-36">
            <svg viewBox="0 0 200 200" className="absolute -bottom-16 -right-16 hidden w-[70%] max-w-[420px] opacity-90 lg:block" aria-hidden="true">
              <motion.path
                initial={false}
                animate={{ d: MORPH_PATHS[shape], fill: shape === 'house' ? '#2F9E6A' : '#E2553A' }}
                transition={{ type: 'spring', stiffness: 60, damping: 13 }}
              />
            </svg>
            <div className="relative ml-auto max-w-[520px]">
              <h1 className="font-display text-[clamp(40px,6vw,72px)] font-bold leading-[1]">{data.title}</h1>
              <p className="mt-5 max-w-[40ch] text-[17px] text-parchment/90">{data.body}</p>
              <dl className="mt-10 hidden space-y-4 lg:block">
                {data.details.map((d) => (
                  <div key={d.label} className="flex flex-wrap items-baseline gap-3">
                    <dt className="w-20 text-sm font-semibold text-mango">{d.label}</dt>
                    <dd className="text-[17px]">{d.value ?? <Blank dark />}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="px-5 py-12 sm:px-8 lg:pb-16 lg:pt-36">
            <form onSubmit={onSubmit} noValidate className="mx-auto max-w-[560px] space-y-5 rounded-[28px] bg-parchment-50/95 p-6 sm:p-8 lg:mx-0">
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="name" label="Your name" error={errors.name?.message}>
                  <input id="name" autoComplete="name" className={fieldCls} {...register('name')} {...aria('name')} />
                </Field>
                <Field id="business" label="Business name" error={errors.business?.message}>
                  <input id="business" autoComplete="organization" className={fieldCls} {...register('business')} {...aria('business')} />
                </Field>
              </div>
              <Field id="branches" label="How many branches?" error={errors.branches?.message}>
                <select id="branches" className={fieldCls} {...register('branches')} {...aria('branches')}>
                  <option value="">Choose one</option>
                  {data.branchOptions.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </Field>
              <Field id="reply" label="Email or mobile number" error={errors.reply?.message}>
                <input id="reply" autoComplete="email" placeholder="you@shop.ph or 0917 123 4567" className={fieldCls} {...register('reply')} {...aria('reply')} />
              </Field>
              <Field id="message" label="Anything we should know?" optional error={errors.message?.message}>
                <textarea id="message" rows={4} className={`${fieldCls} resize-y`} {...register('message')} {...aria('message')} />
              </Field>

              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex min-h-[52px] w-full items-center justify-center rounded-b-md rounded-t-2xl bg-gold px-6 font-semibold text-navy transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-offset-[3px] focus-visible:outline-mango disabled:opacity-60"
              >
                {isLoading ? 'Sending…' : 'Send message'}
              </button>

              <div aria-live="polite">
                {status === 'held' && (
                  <p className="rounded-xl bg-mango-light px-4 py-3 text-[15px]">
                    Thanks! Online sending isn&apos;t switched on yet, so this message wasn&apos;t sent. Please reach us using the contact details on this page.
                  </p>
                )}
                {status === 'sent' && <p className="rounded-xl bg-pandan-light px-4 py-3 text-[15px] text-pandan-ink">Thanks! We&apos;ll be in touch soon.</p>}
                {error && <p className="rounded-xl bg-ember-light px-4 py-3 text-[15px] text-ember-ink">{error}</p>}
              </div>
            </form>

            <dl className="mx-auto mt-8 max-w-[560px] space-y-3 lg:hidden">
              {data.details.map((d) => (
                <div key={d.label} className="flex flex-wrap items-baseline gap-3">
                  <dt className="w-20 text-sm font-semibold text-gold-ink">{d.label}</dt>
                  <dd className="text-[17px]">{d.value ?? <Blank />}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </MorphSection>

      <MorphSection shape="door" tone="mango" className="py-20 sm:py-24">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
          <h2 className="font-display text-[clamp(32px,4.6vw,54px)] font-bold">{data.quick.title}</h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-3">
            {data.quick.items.map((f, i) => <FlipSign key={f.q} q={f.q} a={f.a} index={i} />)}
          </div>
        </div>
      </MorphSection>
    </>
  );
};

export default ContactPage;
