import type { CSSProperties } from 'react';
import Pic from './Pic';
// The dry fruits of the range levitating, photographed rim-lit on black (blender/cutouts.py promise): almond, cashew,
// pistachio, raisin, then (Nov 2026) black raisin, date, fig and walnut. Each is trimmed to an even margin and shown in
// an equal cell, so they read at one size: one row of eight on wide screens, two rows of four on phones. Each floats on
// its own beat.
const pieces: [number, number][] = [[379, 256], [350, 268], [350, 262], [350, 258], [341, 250], [382, 266], [347, 314], [356, 328]];
export default function Levitas() {
  return (
    <div className="levitas" aria-hidden="true">{pieces.map(([w, h], i) => (
      <span key={i} className="levita" style={{ '--i': i } as CSSProperties}>
        <Pic src={`/images/studio/promise-${i + 1}.webp`} alt="" width={w} height={h} loading="lazy" decoding="async" />
      </span>
    ))}</div>
  );
}
