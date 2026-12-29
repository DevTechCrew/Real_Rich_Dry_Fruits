'use client';
import { useEffect, useRef, useState } from 'react';
import './intro.css';

// The preloader, made of the Home design's own parts: one tall niche with its lattice doors shut, the logo plaque
// hanging in front on its cord, dry fruits landing on the ledge, and the arch's red beads lighting up while the page
// loads. Then the doors slide open onto the page itself (the niche is a real hole), the visitor passes through the arch,
// and the plaque is drawn up into its exact place in the header, where the header's own logo takes over mid-swing.
// It plays on a full page load only, never when moving between pages inside the site, and never for reduced motion:
// the head script in layout.tsx (introBoot) decides that before the first paint. A click or a key skips the wait.

const ARCH = 'M30 500V250A37 37 0 0 1 48 185A37 37 0 0 1 88 130A37 37 0 0 1 140 90A37 37 0 0 1 195 62Q232 54 240 20Q248 54 285 62A37 37 0 0 1 340 90A37 37 0 0 1 392 130A37 37 0 0 1 432 185A37 37 0 0 1 450 250V500';
// the left half of the arch's beads, base to apex (evenly spaced along the path); the right half mirrors them
const BEADS = [[30, 462.3], [30, 424.7], [30, 387], [30, 349.4], [30, 311.7], [30, 274.1], [21.4, 239.6], [21.4, 203.5], [46.1, 181.4], [49.1, 145.5], [81.2, 129.1], [95.1, 101], [128.3, 86.8], [151, 67.6], [185.8, 58.3], [220.3, 51.2]];
const NUTS = [['a1ee2c5f', -48, 80, 63, -14], ['0ea71cbf', 50, 62, 40, 6], ['3b7a7ae6', 450, 72, 68, 12], ['76ba4703', 382, 46, 34, -12]] as const; // file, x, width, height, turn

const MAX = 4500;                        // ms since the page started: a page slower than this is not waited for
const EYE = { x: 240, y: 330 };          // the point of the niche the visitor walks towards (intro.css: transform-origin)

export default function Intro() {
  const root = useRef<HTMLDivElement>(null);
  const [gone, setGone] = useState(false);
  useEffect(() => {
    const html = document.documentElement, el = root.current;
    if (!el || !html.classList.contains('intro-on')) { setGone(true); return; }
    let opened = false, over = false; const timers: number[] = [];
    const finish = () => { if (over) return; over = true; html.classList.remove('intro-on', 'intro-hold'); setGone(true); };
    const open = () => {
      if (opened || over || html.classList.contains('intro-cut')) return; opened = true;
      clearTimeout((window as unknown as { __intro?: number }).__intro);            // the head script's own time limit
      const $ = (c: string) => el.querySelector<HTMLElement>(c)!;
      const gate = $('.pi-gate'), rope = $('.pi-rope'), swing = $('.pi-swing');
      // the plaque goes to wherever the header's logo is now (smaller on phones, and once the page is scrolled)
      const logo = document.querySelector('.rr .r-drop')?.getBoundingClientRect();
      if (logo?.width) rope.animate({ transform: `translate(${logo.left + logo.width / 2 - innerWidth / 2}px,${logo.top}px) scale(${logo.width / 230})` }, { duration: 1050, delay: 120, easing: 'cubic-bezier(.6,-.12,.25,1)', fill: 'both' });
      swing.animate({ transform: 'rotate(-9deg)' }, { duration: 620, delay: 550, easing: 'cubic-bezier(.3,0,.4,1)', fill: 'both' });
      el.classList.add('pi-open');
      // walk through: scale until the opening is wider than the window on every side
      const box = gate.getBoundingClientRect(), u = box.width / 480, x = box.left + EYE.x * u, y = box.top + EYE.y * u;
      const z = 1.04 * Math.max(x / (148 * u), (innerWidth - x) / (148 * u), y / (190 * u), (innerHeight - y) / (164 * u));
      gate.animate({ transform: `scale(${Math.max(z, 2)})` }, { duration: 900, delay: 520, easing: 'cubic-bezier(.62,.02,.7,.55)', fill: 'both' });
      timers.push(window.setTimeout(() => html.classList.remove('intro-hold'), 620));     // the page's own opening begins
      timers.push(window.setTimeout(finish, 1430));
    };
    const at = (ms: number) => new Promise<void>(r => { timers.push(window.setTimeout(r, Math.max(0, ms - performance.now()))); });
    // what the visitor sees first: the fonts, and the pictures in the first screen
    const seen = Array.from(document.querySelectorAll<HTMLImageElement>('.pi-rope img, header img, main img')).filter(i => { const r = i.getBoundingClientRect(); return r.width && r.top < innerHeight; });
    const ready = Promise.all([document.fonts?.ready, ...seen.map(i => i.decode().catch(() => {}))]);
    // the last bead has lit: timed from when the arch really appeared, however long the page took to arrive
    const beads = Array.from(el.querySelectorAll('.pi-bead')), lit = Promise.all(beads[beads.length - 1].getAnimations().map(a => a.finished)).catch(() => {});
    Promise.all([lit, Promise.race([ready, at(MAX)])]).then(open);
    const still = (e: Event) => e.preventDefault();
    addEventListener('keydown', open); el.addEventListener('click', open);
    el.addEventListener('wheel', still, { passive: false }); el.addEventListener('touchmove', still, { passive: false });
    return () => { removeEventListener('keydown', open); timers.forEach(clearTimeout); };
  }, []);
  if (gone) return null;
  return (
    <div ref={root} className="pi" aria-hidden="true">
      <svg className="pi-gate" viewBox="0 0 480 540" focusable="false">
        <defs>
          <path id="pi-arch" d={ARCH} />
          <clipPath id="pi-in"><use href="#pi-arch" /></clipPath>
          <clipPath id="pi-out"><path clipRule="evenodd" d={`M-60 -60H540V500H-60Z${ARCH}Z`} /></clipPath>
          <pattern id="pi-screen" width="40" height="40" patternUnits="userSpaceOnUse"><rect width="40" height="40" fill="#0E2A20" /><path d="M20 2Q24 16 38 20Q24 24 20 38Q16 24 2 20Q16 16 20 2Z" fill="#C8922B" /><circle r="4" fill="#E9C46A" /><circle cx="40" r="4" fill="#E9C46A" /><circle cy="40" r="4" fill="#E9C46A" /><circle cx="40" cy="40" r="4" fill="#E9C46A" /></pattern>
          <pattern id="pi-jaali" width="72" height="72" patternUnits="userSpaceOnUse" patternTransform="translate(24 0)"><path d="M36 0Q44 28 72 36Q44 44 36 72Q28 44 0 36Q28 28 36 0ZM0 0L12 12M72 0L60 12M0 72L12 60M72 72L60 60" fill="none" stroke="#E9C46A" opacity=".17" /></pattern>
        </defs>
        {/* the wall, with the niche cut out of it */}
        <path fill="#14382B" fillRule="evenodd" d={`M-2200 -1500H2680V2000H-2200Z${ARCH}Z`} />
        <path fill="url(#pi-jaali)" fillRule="evenodd" d={`M-2200 -1500H2680V2000H-2200Z${ARCH}Z`} />
        <g clipPath="url(#pi-in)">
          <g className="pi-l"><rect y="10" width="240" height="490" fill="url(#pi-screen)" /><path d="M237.500 0V500" stroke="#E9C46A" strokeWidth="5" /></g>
          <g className="pi-r"><rect x="240" y="10" width="240" height="490" fill="url(#pi-screen)" /><path d="M242.500 0V500" stroke="#E9C46A" strokeWidth="5" /></g>
        </g>
        <g clipPath="url(#pi-out)" fill="none" strokeLinejoin="round">
          <use href="#pi-arch" stroke="#C8922B" strokeWidth="62" /><use href="#pi-arch" stroke="#FBF3E2" strokeWidth="58" />
          <g fill="#B92B22">{BEADS.map(([x, y], i) => [x, 480 - x].map(cx => <circle key={cx} className="pi-bead" cx={cx} cy={y} r="17" style={{ animationDelay: `${250 + i * 68}ms` }} />))}
            <circle className="pi-bead" cx="240" cy="20" r="17" style={{ animationDelay: '1340ms' }} /></g>
          <use href="#pi-arch" stroke="#14382B" strokeWidth="10" />
        </g>
        <path fill="#FBF3E2" d="M-52 508a8 8 0 0 1 8-8H524a8 8 0 0 1 8 8V524H-52Z" /><path fill="#C8922B" d="M-52 519H532V524H-52Z" /><path fill="#E3D2AE" d="M-84 524H564V538H-84Z" />
        {NUTS.map(([f, x, w, h, t], i) => <g key={f} transform={`translate(${x} ${503 - h})`}><image className="pi-nut" href={`/images/home/${f}.webp`} width={w} height={h} style={{ animationDelay: `${520 + i * 190}ms`, ['--t' as string]: `${t}deg` }} /></g>)}
      </svg>
      <div className="pi-rope"><div className="pi-fall"><div className="pi-swing">
        <svg viewBox="0 0 230 152" width="230" height="152" focusable="false"><path d="M115 0V-1200" stroke="#C8922B" strokeWidth="3" /><path d="M6 0V40A27 27 0 0 0 40 80A27 27 0 0 0 80 114Q105 120 115 148Q125 120 150 114A27 27 0 0 0 190 80A27 27 0 0 0 224 40V0Z" fill="#FBF3E2" stroke="#C8922B" strokeWidth="2" /><circle cx="115" cy="154" r="5" fill="#B92B22" /></svg>
        <img src="/images/home/dce1d626.webp" alt="" style={{ left: 81, top: 13, width: 68, height: 60 }} />
        <img src="/images/home/56fa911e.webp" alt="" style={{ left: 50, top: 82, width: 130, height: 18 }} />
      </div></div></div>
    </div>
  );
}
