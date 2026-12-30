import { useCallback, useEffect, useRef, useState } from 'react';
import '@fontsource-variable/unbounded';
import { COLS, ROWS } from './kit';
import { renderScene, sceneDuration } from './render';
import type { SpellInfo, SpellScene } from './types';
import styles from './SpellDemo.module.css';

const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Canvas player for a spell scene: loops while visible, can be paused and scrubbed. */
export function SpellDemo({ scene, spell }: { scene: SpellScene; spell: SpellInfo }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);
  const duration = sceneDuration(scene);
  const { name, actions, resources } = spell;

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const time = timeRef.current;
    renderScene(ctx, canvas.width, scene, { name, actions, resources }, time);
    if (sliderRef.current) sliderRef.current.value = String(time);
    const current = scene.steps.findLastIndex((s) => s.at + scene.lead <= time + 1e-6);
    setStep(Math.max(0, current));
  }, [scene, name, actions, resources]);

  useEffect(() => {
    timeRef.current = prefersReducedMotion() ? scene.lead + scene.poster : 0;
    paint();
    let alive = true;
    // Canvas text does not trigger a repaint when the web font arrives.
    document.fonts
      ?.load('800 40px "Unbounded Variable"', `${name} 2d6`)
      .then(() => alive && paint())
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [scene, name, paint]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const resize = new ResizeObserver(() => {
      const width = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1));
      if (!width || width === canvas.width) return;
      canvas.width = width;
      canvas.height = Math.round((width * ROWS) / COLS);
      paint();
    });
    const seen = new IntersectionObserver(([entry]) => setVisible(Boolean(entry?.isIntersecting)), {
      threshold: 0.3,
    });
    resize.observe(canvas);
    seen.observe(canvas);
    return () => {
      resize.disconnect();
      seen.disconnect();
    };
  }, [paint]);

  useEffect(() => {
    if (!playing || !visible) return;
    let id = 0;
    let last: number | null = null;
    const tick = (now: number) => {
      // Capped so a background tab resumes where it stopped.
      if (last !== null) timeRef.current += Math.min((now - last) / 1000, 0.1);
      last = now;
      timeRef.current %= duration;
      paint();
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [playing, visible, duration, paint]);

  return (
    <figure className={styles.demo} style={{ '--spell': scene.color } as React.CSSProperties}>
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        width={COLS * 60}
        height={ROWS * 60}
        role="img"
        aria-label={`Демонстрация заклинания «${name}»`}
        onClick={() => setPlaying((p) => !p)}
      />
      <div className={styles.controls}>
        <button
          type="button"
          className={styles.play}
          onClick={() => setPlaying((p) => !p)}
          aria-label={playing ? 'Пауза' : 'Воспроизвести'}
        >
          <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
            <path d={playing ? 'M3 2h3.5v12H3zM9.5 2H13v12H9.5z' : 'M4 2l10 6-10 6z'} />
          </svg>
        </button>
        <input
          ref={sliderRef}
          className={styles.slider}
          type="range"
          min={0}
          max={duration}
          step={0.01}
          defaultValue={0}
          aria-label="Перемотка"
          onChange={(event) => {
            setPlaying(false);
            timeRef.current = Number(event.target.value);
            paint();
          }}
        />
      </div>
      <figcaption className={styles.caption}>{scene.steps[step]?.text}</figcaption>
    </figure>
  );
}
