import { useCallback, useLayoutEffect, useState } from 'react';

/**
 * Fades and lifts anything marked [data-reveal] once, when it scrolls in.
 *
 * The observer follows the element the ref is attached to, so a page that
 * swaps its markup in place (artist detail to artist list and back) is re-armed
 * at once. Content may never stay hidden: nodes already scrolled past are shown
 * immediately, new nodes are picked up as they mount, and if the observer is
 * missing, motion is turned down, or the page is not painting frames at all,
 * every marked element is simply shown.
 */
export function useReveal<T extends HTMLElement = HTMLDivElement>() {
  const [root, setRoot] = useState<T | null>(null);
  const ref = useCallback((node: T | null) => setRoot(node), []);

  useLayoutEffect(() => {
    if (!root) return;

    const all = () => Array.from(root.querySelectorAll<HTMLElement>('[data-reveal]'));
    const showAll = () => all().forEach((node) => node.classList.add('is-in'));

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

    const armed = new WeakSet<HTMLElement>();
    const arm = () => {
      for (const node of all()) {
        if (node.classList.contains('is-in') || armed.has(node)) continue;
        // Already scrolled past (deep link, restored scroll, longer list): show it now.
        if (node.getBoundingClientRect().bottom < 0) {
          node.classList.add('is-in');
          continue;
        }
        armed.add(node);
        observer.observe(node);
      }
    };
    arm();

    // Lists and detail panels can change inside the same page; pick up new nodes.
    const mutations = new MutationObserver(arm);
    mutations.observe(root, { childList: true, subtree: true });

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
      mutations.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(watchdog);
    };
  }, [root]);

  return ref;
}
