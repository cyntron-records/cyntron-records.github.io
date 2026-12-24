import React, { useEffect, useRef } from 'react';

/**
 * Page-wide, decorative motion layer:
 *  - a scroll-progress line that glides with a light spring,
 *  - gentle parallax for elements marked [data-parallax],
 *  - a pointer spotlight that follows the cursor over cards and panels.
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

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const SELECTOR =
      '.kpi, .stat, .service, .ops-panel, .panel, .demo-card, .lab__panel, .card, .catalog__panel, .ops-ticker';
    let frame = 0;
    let last: PointerEvent | null = null;

    const apply = () => {
      frame = 0;
      const event = last;
      if (!event) return;
      const target = event.target as Element | null;
      const host = target?.closest?.(SELECTOR) as HTMLElement | null;
      if (!host) return;
      const rect = host.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      host.style.setProperty('--mx', `${((event.clientX - rect.left) / rect.width) * 100}%`);
      host.style.setProperty('--my', `${((event.clientY - rect.top) / rect.height) * 100}%`);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      last = event;
      if (!frame) frame = requestAnimationFrame(apply);
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(frame);
    };
  }, []);

  return <div className="scroll-progress" ref={bar} aria-hidden="true" />;
};
