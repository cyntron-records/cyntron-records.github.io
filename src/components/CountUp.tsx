import React, { useEffect, useRef, useState } from 'react';

/**
 * Tweens a whole number to its new value with a soft ease-out curve.
 * Reduced motion jumps straight to the value; a number is always readable.
 */
export const CountUp: React.FC<{ value: number; className?: string }> = ({ value, className }) => {
  const [shown, setShown] = useState(0);
  const current = useRef(0);

  useEffect(() => {
    const target = Number.isFinite(value) ? value : 0;
    const from = current.current;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || from === target) {
      current.current = target;
      setShown(target);
      return;
    }

    let raf = 0;
    const start = performance.now();
    const duration = Math.min(900, Math.max(380, Math.abs(target - from) * 55));

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 4);
      const next = from + (target - from) * eased;
      current.current = next;
      setShown(Math.round(next));
      if (progress < 1) raf = requestAnimationFrame(step);
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return <span className={className ? `count-up ${className}` : 'count-up'}>{shown}</span>;
};
