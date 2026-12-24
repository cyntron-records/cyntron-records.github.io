import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

export type SegmentedOption = { id: string; label: string };

type Props = {
  options: SegmentedOption[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel: string;
  size?: 'sm' | 'md';
  className?: string;
};

/**
 * A pill tab bar with one thumb that glides between options.
 * The thumb is measured from the active button, so it stays correct when
 * labels change, fonts finish loading or the window resizes.
 */
export const Segmented: React.FC<Props> = ({ options, value, onChange, ariaLabel, size = 'md', className }) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [thumb, setThumb] = useState({ x: 0, y: 0, w: 0, h: 0, ready: false });

  const optionsKey = options.map((option) => `${option.id}:${option.label}`).join('|');

  const measure = useCallback(() => {
    const button = btnRefs.current[value];
    if (!button) return;
    setThumb((prev) => ({
      x: button.offsetLeft,
      y: button.offsetTop,
      w: button.offsetWidth,
      h: button.offsetHeight,
      ready: prev.ready,
    }));
  }, [value, optionsKey]);

  useLayoutEffect(() => {
    measure();
    const frame = requestAnimationFrame(() => setThumb((prev) => ({ ...prev, ready: true })));
    return () => cancelAnimationFrame(frame);
  }, [measure]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    if (observer) {
      observer.observe(wrap);
      options.forEach((option) => {
        const button = btnRefs.current[option.id];
        if (button) observer.observe(button);
      });
    }
    window.addEventListener('resize', measure);
    if (document.fonts?.ready) document.fonts.ready.then(measure).catch(() => {});

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', measure);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [measure]);

  return (
    <div
      ref={wrapRef}
      className={`seg${size === 'sm' ? ' seg--sm' : ''}${thumb.ready ? ' is-ready' : ''}${className ? ` ${className}` : ''}`}
      role="group"
      aria-label={ariaLabel}
    >
      <span
        className="seg__thumb"
        aria-hidden="true"
        style={{ transform: `translate(${thumb.x}px, ${thumb.y}px)`, width: thumb.w, height: thumb.h }}
      />
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            ref={(node) => {
              btnRefs.current[option.id] = node;
            }}
            type="button"
            className={`seg__btn${active ? ' is-active' : ''}`}
            onClick={() => onChange(option.id)}
            aria-pressed={active}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};
