import { useLayoutEffect, useRef } from 'react';

/**
 * Fades and lifts anything marked [data-reveal] once, when it scrolls in.
 * One observer per page, unobserved as soon as it has played.
 *
 * Content may never stay hidden: if the observer is missing, motion is turned
 * down, or the page is not painting frames at all (background tab, throttled
 * renderer), every marked element is simply shown.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>() {
  const ref = useRef<T | null>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;

    const nodes = Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (!nodes.length) return;

    const showAll = () => nodes.forEach((node) => node.classList.add('is-in'));

    if (
      typeof IntersectionObserver === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      showAll();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-in');
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -6% 0px' },
    );
    nodes.forEach((node) => observer.observe(node));

    // A page that never paints a frame cannot run its observer either.
    let painted = false;
    const frame = requestAnimationFrame(() => {
      painted = true;
    });
    const watchdog = window.setTimeout(() => {
      if (!painted) showAll();
    }, 800);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(watchdog);
    };
  }, []);

  return ref;
}
