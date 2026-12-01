'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { type Product, flatImage, packAlt } from '@/data/products';
import type { PackHandle } from '@/lib/packs3d';
import { whenSettled } from '@/lib/ready';
import plates from '../../public/images/plates/plates.json';
import Pic from './Pic';

// An Our Range pack as an interactive 3D object (src/lib/packs3d.ts), standing in its own studio mockup scene (the
// Mockup ZIP photo with its pack removed: blender/plates.py) exactly where the photographed pack stood. Front by
// default; a click or tap (or Enter or Space with focus) turns it half round to its back, the next turns it back. Once
// the back is fully showing, a timer of its own turns it back to the front after AUTO_RETURN; turning it back by hand
// cancels the timer, and the next turn to the back starts a fresh one. Every pack (three.js, its model, its art, its
// scene) is made ready as soon as the page has loaded and the preloader is done, not when it is scrolled to.
// Without WebGL the flat front and back cross-fade instead; with reduced motion the side changes without the turn.
const AUTO_RETURN = 20_000;

export default function PackStage({ p }: { p: Product }) {
  const box = useRef<HTMLDivElement>(null), cv = useRef<HTMLCanvasElement>(null);
  const handle = useRef<PackHandle | null>(null), timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const back = useRef(false);
  const [side, setSide] = useState<'front' | 'back'>('front');
  const [mode, setMode] = useState<'loading' | '3d' | 'flat'>('loading');
  const still = () => typeof window !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clear = () => { if (timer.current) { clearTimeout(timer.current); timer.current = null; } };
  const turnTo = useCallback((toBack: boolean) => {
    clear(); back.current = toBack; setSide(toBack ? 'back' : 'front');
    if (handle.current) handle.current.turn(toBack, still());
    else if (toBack) timer.current = setTimeout(() => turnTo(false), AUTO_RETURN);   // flat fallback
  }, []);
  // the 3D pack reports when a turn has finished: only then, and only on the back, does the timer start
  const onTurned = useCallback((isBack: boolean) => {
    clear();
    if (isBack && back.current) timer.current = setTimeout(() => turnTo(false), AUTO_RETURN);
  }, [turnTo]);

  useEffect(() => {
    const el = box.current, canvas = cv.current; if (!el || !canvas) return;
    let dead = false;
    const gl = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } })();
    if (!gl) { setMode('flat'); return; }
    const place = (plates.place as Record<string, { cx: number; base: number; fill: number }>)[p.slug];
    whenSettled(() => {
      if (dead) return;
      import('@/lib/packs3d').then(m => {
        if (dead) return;
        handle.current = m.mountPack(canvas, p.slug, p.pack, {
          onReady: () => { if (!dead) { setMode('3d'); if (back.current) handle.current?.turn(true, true); } },
          onTurned: b => onTurned(b),
          onLost: () => { handle.current = null; if (!dead) setMode('flat'); },
        }, place);
      }).catch(() => { if (!dead) setMode('flat'); });
    });
    return () => { dead = true; clear(); handle.current?.dispose(); handle.current = null; };
  }, [p.slug, p.pack, onTurned]);

  const flip = () => turnTo(!back.current);
  const f = flatImage(p, 'front'), b = flatImage(p, 'back');
  const at = (plates.place as Record<string, { cx: number; base: number; fill: number }>)[p.slug] ?? { cx: 0.5, base: 0.9, fill: 0.78 };
  return (
    <div ref={box} className={`pack-stage is-${mode}`} data-side={side} role="button" tabIndex={0} aria-pressed={side === 'back'}
      aria-label={`${p.name} ${p.size} ${p.pack}, showing the ${side}. Press to turn it round.`}
      onClick={flip} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } }}>
      <Pic className="pack-scene" src={`/images/plates/${p.slug}-1536.webp`} srcSet={plates.widths.map(w => `/images/plates/${p.slug}-${w}.webp ${w}w`).join(', ')}
        sizes="(min-width: 1200px) 560px, (min-width: 880px) 46vw, (min-width: 600px) 520px, calc(100vw - 32px)" width={plates.width} height={plates.height} alt="" aria-hidden="true" loading="lazy" decoding="async" />
      <canvas ref={cv} className="pack-canvas" aria-hidden="true" />
      {mode === 'flat' && (                                    /* only without 3D: never downloaded otherwise */
        <div className="pack-flat" style={{ top: `${(at.base - at.fill) * 100}%`, height: `${at.fill * 100}%`, left: `${(at.cx - 0.5) * 100}%` }}>
          <img src={f.src} srcSet={f.srcSet} sizes="(min-width: 880px) 22vw, 40vw" width={f.width} height={f.height} alt={packAlt(p)} decoding="async" />
          <img src={b.src} srcSet={b.srcSet} sizes="(min-width: 880px) 22vw, 40vw" width={b.width} height={b.height} alt={packAlt(p, 'back')} decoding="async" />
        </div>
      )}
    </div>
  );
}
