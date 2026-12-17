import { useEffect, useRef } from 'react';
import { animate, useReducedMotion } from 'framer-motion';

/** Counts up to `value` once when it first appears or changes; plain text under reduced motion. */
const CountUp: React.FC<{ value: number; format: (n: number) => string; className?: string }> = ({ value, format, className }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const from = useRef(0);
  const reduce = useReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduce) {
      el.textContent = format(value);
      return;
    }
    const controls = animate(from.current, value, {
      duration: 0.9,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (n) => { el.textContent = format(n); },
    });
    from.current = value;
    return () => controls.stop();
  }, [value, format, reduce]);

  return <span ref={ref} className={className}>{format(value)}</span>;
};

export default CountUp;
