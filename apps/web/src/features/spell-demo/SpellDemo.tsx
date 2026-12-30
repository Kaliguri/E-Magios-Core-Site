import { useCallback, useEffect, useRef, useState } from 'react';
import '@fontsource-variable/onest';
import type { Spell } from '@/entities/compendium/types';
import { useCompendiumOverlay } from '@/shared/compendium/CompendiumOverlayContext';
import { renderScene, sceneDuration, sceneLead } from './render';
import type { LabelMode } from './stage';
import type { SpellInfo, SpellScene } from './types';
import styles from './SpellDemo.module.css';

const prefersReducedMotion = () =>
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Canvas player for a spell scene: loops while visible, can be paused and scrubbed. */
export function SpellDemo({
  scene,
  spell,
  labels = 'feed',
  seek,
  title = true,
}: {
  scene: SpellScene;
  spell: SpellInfo;
  labels?: LabelMode;
  /** Jump to a moment (relative to the cast); a new object repeats the jump. */
  seek?: { at: number } | null;
  title?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sliderRef = useRef<HTMLInputElement>(null);
  const timeRef = useRef(0);
  const [playing, setPlaying] = useState(() => !prefersReducedMotion());
  const [visible, setVisible] = useState(false);
  const [crit, setCrit] = useState(false);
  const duration = sceneDuration(scene);
  const { name, actions, resources, description, damageType } = spell;
  const { resolve } = useCompendiumOverlay();
  const borrowed = scene.borrows
    ? (resolve({ entityType: 'spells', id: scene.borrows }) as Spell | null)
    : null;

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const time = timeRef.current;
    const info = { name, actions, resources, description, damageType };
    renderScene(ctx, canvas.width, scene, info, time, {
      borrowed: borrowed ?? undefined,
      crit: crit && scene.crit,
      labels,
      title,
    });
    if (sliderRef.current) sliderRef.current.value = String(time);
  }, [scene, name, actions, resources, description, damageType, borrowed, crit, labels, title]);

  useEffect(() => {
    timeRef.current = prefersReducedMotion() ? sceneLead(scene) + scene.poster : 0;
    paint();
    let alive = true;
    // Canvas text does not trigger a repaint when the web font arrives.
    document.fonts
      ?.load('800 40px "Onest Variable"', `${name} 2d6`)
      .then(() => alive && paint())
      .catch(() => undefined);
    return () => {
      alive = false;
    };
    // Starts over only for another scene, not when the look of the same one changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, name]);

  useEffect(() => paint(), [paint]);

  useEffect(() => {
    if (!seek) return;
    timeRef.current = sceneLead(scene) + seek.at;
    setPlaying(false);
    paint();
    // Only a new request moves the playhead.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seek]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || typeof ResizeObserver === 'undefined') return;
    const resize = new ResizeObserver(() => {
      const width = Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1));
      if (!width || width === canvas.width) return;
      canvas.width = width;
      canvas.height = Math.round((width * 9) / 16);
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
      {scene.crit && (
        <div className={styles.outcome} role="group" aria-label="Исход заклинания">
          {[false, true].map((value) => (
            <button
              key={String(value)}
              type="button"
              aria-pressed={crit === value}
              onClick={() => {
                setCrit(value);
                timeRef.current = 0;
                setPlaying(true);
              }}
            >
              {value ? 'Критический успех' : 'Успех'}
            </button>
          ))}
        </div>
      )}
      <canvas
        ref={canvasRef}
        className={styles.canvas}
        width={960}
        height={540}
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
    </figure>
  );
}
