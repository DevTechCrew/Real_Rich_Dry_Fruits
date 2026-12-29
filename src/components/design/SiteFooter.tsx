/* eslint-disable */
// @ts-nocheck
'use client';
// The site's footer (Dec 2026 design): the Khandwa skyline at sunset, with the tower clock on India's time.
import { useEffect, useState } from 'react';
import { footerMarkup, rootStyle } from './markup';

export default function SiteFooter() {
  const [now, setNow] = useState(0);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);
  const m = Math.floor(now / 60000 + 330) % 720;
  return <div className="rr" style={{ color: rootStyle.color }}>{footerMarkup({ hourHand: `rotate(${m / 2}deg)`, minuteHand: `rotate(${(m % 60) * 6}deg)` })}</div>;
}
