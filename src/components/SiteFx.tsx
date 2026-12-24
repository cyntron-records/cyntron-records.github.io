import React, { useEffect, useRef } from 'react';

/**
 * Page-wide, decorative motion layer:
 *  - a scroll-progress line that glides with a light spring,
 *  - gentle parallax for elements marked [data-parallax].
 *
 * Every effect is decoration only, needs a fine pointer, and turns off when
 * motion is reduced. Content never depends on this component.
 */
export const SiteFx: React.FC = () => {
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = bar.current;
    if (!node) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let raf = 0;
    let running = false;
    let target = 0;
    let current = 0;

    const paint = () => {
      node.style.setProperty('--p', current.toFixed(4));

      const vh = window.innerHeight || 1;
      const nodes = document.querySelectorAll<HTMLElement>('[data-parallax]');
      nodes.forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.bottom < -vh || rect.top > vh * 2) return;
        const center = rect.top + rect.height / 2;
        const par = Math.max(-1.2, Math.min(1.2, ((center - vh / 2) / vh) * 2));
        el.style.setProperty('--par', par.toFixed(3));
      });
    };

    const tick = () => {
      current += (target - current) * 0.16;
      if (Math.abs(target - current) < 0.0006) {
        current = target;
        running = false;
      }
      paint();
      if (running) raf = requestAnimationFrame(tick);
    };

    const measure = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      target = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    };

    const schedule = () => {
      measure();
      if (!running) {
        running = true;
        raf = requestAnimationFrame(tick);
      }
    };

    const onHash = () => requestAnimationFrame(schedule);

    measure();
    current = target;
    paint();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', onHash);
    const settle = window.setTimeout(schedule, 120);

    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('hashchange', onHash);
      window.clearTimeout(settle);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div className="scroll-progress" ref={bar} aria-hidden="true" />;
};
