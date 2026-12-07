import React, { useEffect, useRef, useState } from 'react';
import { Disc, Radio } from 'lucide-react';
import { useReveal } from '../hooks/useReveal';

const PADS = [
  { id: 1, name: 'Cyber Arp', freq: 440 },
  { id: 2, name: 'Sub Bass', freq: 110 },
  { id: 3, name: 'Laser Lead', freq: 880 },
  { id: 4, name: 'Industrial Kick', freq: 65 },
  { id: 5, name: 'Neon Pad', freq: 523 },
  { id: 6, name: 'Vocal Glitch', freq: 659 },
];

// Soft-clipping curve for the drive control.
const driveCurve = (amount: number) => {
  const samples = 1024;
  const curve = new Float32Array(samples);
  const k = (amount / 100) * 12;
  for (let i = 0; i < samples; i += 1) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((1 + k) * x) / (1 + k * Math.abs(x));
  }
  return curve;
};

export const SoundLabView: React.FC = () => {
  const page = useReveal<HTMLDivElement>();
  const [activePad, setActivePad] = useState<number | null>(null);
  const [cutoff, setCutoff] = useState(1200);
  const [drive, setDrive] = useState(30);
  const context = useRef<AudioContext | null>(null);
  const hitTimer = useRef(0);

  useEffect(
    () => () => {
      window.clearTimeout(hitTimer.current);
      void context.current?.close();
      context.current = null;
    },
    [],
  );

  const play = (id: number, freq: number) => {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;

    if (!context.current) context.current = new Ctor();
    const ctx = context.current;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const shaper = ctx.createWaveShaper();
    const gain = ctx.createGain();

    osc.type = id % 2 === 0 ? 'sawtooth' : 'triangle';
    osc.frequency.setValueAtTime(freq, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, now);
    filter.Q.setValueAtTime(4, now);

    shaper.curve = driveCurve(drive);
    shaper.oversample = '2x';

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

    osc.connect(shaper).connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.9);

    setActivePad(id);
    window.clearTimeout(hitTimer.current);
    hitTimer.current = window.setTimeout(() => setActivePad(null), 180);
  };

  return (
    <div ref={page} className="wrap">
      <div className="page-head" style={{ textAlign: 'center' }}>
        <p className="eyebrow eyebrow--plain" style={{ justifyContent: 'center' }}>
          <Radio size={12} aria-hidden="true" /> Sound Lab
        </p>
        <h1 className="h1">Synth &amp; frequency lab</h1>
        <p className="lede" style={{ marginInline: 'auto', textAlign: 'center' }}>
          Poke at the same oscillator, filter and drive chain our resident producers reach for.
          Six pads, one browser tab, no install.
        </p>
      </div>

      <div className="section--tight lab">
        <div className="lab__panel" data-reveal>
          <div className="lab__controls">
            <label className="slider">
              <span className="slider__head">
                Filter cutoff <b>{cutoff} Hz</b>
              </span>
              <input
                className="range"
                type="range"
                min={200}
                max={4000}
                step={20}
                value={cutoff}
                onChange={(event) => setCutoff(Number(event.target.value))}
              />
            </label>
            <label className="slider">
              <span className="slider__head">
                Drive / saturation <b>{drive}%</b>
              </span>
              <input
                className="range"
                type="range"
                min={0}
                max={100}
                step={1}
                value={drive}
                onChange={(event) => setDrive(Number(event.target.value))}
              />
            </label>
          </div>

          <div className="pads">
            {PADS.map((pad) => (
              <button
                key={pad.id}
                onClick={() => play(pad.id, pad.freq)}
                className={`pad${activePad === pad.id ? ' is-hit' : ''}`}
              >
                <Disc className="pad__icon" aria-hidden="true" />
                <span className="pad__name">{pad.name}</span>
                <span className="pad__freq">{pad.freq} Hz</span>
              </button>
            ))}
          </div>

          <p className="lab__note">
            <Radio aria-hidden="true" /> Click a pad to trigger · Web Audio API
          </p>
        </div>
      </div>
    </div>
  );
};
