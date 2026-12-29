/* eslint-disable */
// @ts-nocheck
'use client';
// The Home page of the Dec 2026 design: the mockup's own logic class (packs that change places, the shelves and scale,
// gift jars, the loaded truck, the sorting plate, the questions). Markup: markup.tsx; styles: design.css.
import { Component } from 'react';
import { mainMarkup, bulkSection, qualitySection, faqSection, SharedShapes, rootStyle } from './markup';
import { change, useList } from '@/lib/list';
import { track } from '@/lib/analytics';

class Home extends Component {
  constructor(props) { super(props); this.state = { pick: 1, turns: 0, mx: 0, my: 0, cat: 'All varieties', near: false, jars: [], load: 3, sorted: [], ask: 0, now: 0 }; }
  componentDidMount() {
    this.setState({ now: Date.now() });
    this.mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    this.timer = this.props.only ? 0 : setInterval(() => {
      if (this.touched || this.mq.matches || document.documentElement.classList.contains('intro-on')) return;
      this.go((this.state.pick + 1) % 3);
    }, 5200);
    this.clock = setInterval(() => this.setState({ now: Date.now() }), 30000);
  }
  componentWillUnmount() { clearInterval(this.timer); clearInterval(this.clock); if (this.eye) this.eye.disconnect(); }
  componentDidUpdate() { if (Object.keys(this.props.list).length) this.watch(); }
  go(i) { if (i !== this.state.pick) this.setState({ pick: i, turns: this.state.turns + 1 }); }
  // Product range: [id, name, local name, size, category, pack image, loose fruit, loose fruit width, jar]
  range() {
    const A = '/images/home/a1ee2c5f.webp', C = '/images/home/0ea71cbf.webp', P = '/images/home/3b7a7ae6.webp', R = '/images/home/76ba4703.webp';
    return [
      ['almonds', 'Almonds', 'Badam', '250 g pouch', 'Nuts', '/images/home/eedd6599.webp', A, 46, true],
      ['cashew', 'Cashew', 'Kaju', '250 g pouch', 'Nuts', '/images/home/378f5d03.webp', C, 42, true],
      ['pistachio', 'Pistachio', 'Pista', '250 g pouch', 'Nuts', '/images/home/75a32d91.webp', P, 38, true],
      ['golden-raisin', 'Golden Raisin', 'Sunehri Kishmish', '250 g pouch', 'Raisins', '/images/home/4b218eab.webp', R, 30],
      ['black-raisin', 'Black Raisin', 'Kali Kishmish', '250 g pouch', 'Raisins', '/images/home/06618465.webp', '/images/home/0212154a.webp', 36],
      ['dates', 'Premium Dry Dates', 'Khajoor', '250 g pouch', 'Dates & figs', '/images/home/fc0e0f6c.webp', '/images/home/43fdd84a.webp', 56],
      ['fig', 'Premium Fig', 'Anjeer', '500 g box', 'Dates & figs', '/images/home/974cf1fc.webp', '/images/home/adb5ea22.webp', 48],
      ['walnut', 'Premium Walnut', 'Akhrot', '500 g box', 'Nuts', '/images/home/78a69242.webp', '/images/home/865da470.webp', 48],
      ['mixed-nuts', 'Mixed Nuts', '', '250 g pouch', 'Mixed nuts', '/images/home/69251156.webp', C, 42]
    ].map(([id, name, local, size, cat, src, bit, w, jar]) => ({ id, name, local, size, cat, src, bit, bit2: id === 'mixed-nuts' ? P : bit, bw: 'clamp(' + Math.round(w * .7) + 'px,' + (w / 14.4).toFixed(2) + 'vw,' + w + 'px)', jar: !!jar,
      href: '/products/' + id + '/', jarHref: '/products/' + id + '/#jar' }));
  }
  // Watches whether the scale is on screen, so the list bar only shows when it is not.
  watch() {
    const scale = document.querySelector('.r-scales');
    if (this.eye || !scale || !window.IntersectionObserver) return;
    this.eye = new IntersectionObserver(([e]) => { const near = e.isIntersecting || e.boundingClientRect.top < 0; if (near !== this.state.near) this.setState({ near }); }, { threshold: .35 });
    this.eye.observe(scale);
  }
  // A copy of the pack flies from its shelf to the scale.
  fly(e) {
    if (this.mq && this.mq.matches) return;
    const cell = e.currentTarget.closest('.r-cell'), img = cell && cell.querySelector('.r-goods'), pan = document.querySelector('.r-pan');
    if (!img || !pan) return;
    const a = img.getBoundingClientRect(), p = pan.getBoundingClientRect(), seen = p.top > 60 && p.bottom < window.innerHeight;
    const x = seen ? p.left + p.width / 2 : window.innerWidth / 2, y = seen ? p.bottom - 30 : window.innerHeight - 44;
    const g = img.cloneNode();
    g.style.cssText = 'position:fixed;z-index:30;pointer-events:none;margin:0;left:' + a.left + 'px;top:' + a.top + 'px;width:' + a.width + 'px;height:' + a.height + 'px';
    document.body.append(g);
    const dx = x - a.left - a.width / 2, dy = y - a.top - a.height / 2;
    g.animate([{ transform: 'none' }, { transform: 'translate(' + dx * .5 + 'px,' + (Math.min(0, dy) - 90) + 'px) scale(.6) rotate(8deg)', offset: .5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.18)', opacity: .4 }], { duration: 620, easing: 'ease-in-out' }).onfinish = () => g.remove();
  }
  shop() {
    const { cat } = this.state, all = this.range(), saved = this.props.list;
    const list = Object.keys(saved), n = list.length;
    const toggle = (id) => change(id, this.props.list[id] ? -99 : 1);
    const shown = all.filter(p => cat === 'All varieties' || p.cat === cat), last = shown.length % 2 ? shown[shown.length - 1].id : '';
    // an entry is a product, or "product:jar" added on its product page
    const picked = list.map(key => { const [id, jar] = key.split(':'), p = all.find(x => x.id === id); return p && { ...p, key, qty: saved[key], name: jar ? p.name + ' jar' : p.name, size: jar ? 'premium jar' : p.size }; }).filter(Boolean);
    const tilt = [9, 3, -3, -7, -10][Math.min(n, 4)];
    const text = n ? "Hi Real Rich, I'd like the price for " + picked.map(p => (p.qty > 1 ? p.qty + ' x ' : '') + p.name + ' (' + p.size + ')').join(', ') + '.' : "Hi Real Rich, I'd like to know your prices.";
    return {
      tags: ['All varieties', 'Nuts', 'Raisins', 'Dates & figs', 'Mixed nuts'].map(name => { const on = name === cat; return { name, on, bg: on ? '#B92B22' : 'transparent', ink: on ? '#FFFFFF' : '#2B1E16', line: on ? '#B92B22' : '#A58A66', pick: () => this.setState({ cat: name }) }; }),
      goods: [...shown, ...all.filter(p => !shown.includes(p))].map((p, i) => { const on = list.includes(p.id); return { ...p, on, cls: 'cell s' + i + (on ? ' on' : '') + (shown.some(q => q.id === p.id) ? '' : ' off') + (p.id === last ? ' solo' : ''), act: on ? 'Added' : 'Add', bg: on ? '#14382B' : 'transparent', ink: on ? '#FFFFFF' : '#14382B', label: (on ? 'Remove ' + p.name + ' from' : 'Add ' + p.name + ' to') + ' my list', toggle: (e) => { this.watch(); if (!on) this.fly(e); toggle(p.id); } }; }),
      minis: picked.slice(-5).map(p => ({ src: p.src, lap: n > 2 ? (n > 3 ? '-12px' : '-5px') : '1px' })),
      chips: (n ? picked : all.filter(p => ['almonds', 'cashew', 'mixed-nuts'].includes(p.id))).map(p => ({ text: n ? p.name + ' \u00d7' : '+ ' + p.name, bg: n ? '#FBF3E2' : 'transparent', ink: n ? '#2B1E16' : '#FBF3E2', label: n ? 'Remove ' + p.name + ' from my list' : 'Add ' + p.name + ' to my list', press: () => { this.watch(); toggle(p.key || p.id); } })),
      bar: n > 0 && !this.state.near, count: n + (n === 1 ? ' pack' : ' packs') + ' on your list', tilt: tilt + 'deg', untilt: -tilt + 'deg',
      status: n ? n + (n === 1 ? ' pack' : ' packs') + ' on the scale.' : 'Add a pack and it lands on the scale.',
      ask: n > 1 ? 'Get ' + n + ' prices on WhatsApp' : n ? 'Get price on WhatsApp' : 'Ask on WhatsApp', wa: 'https://wa.me/919302000286?text=' + encodeURIComponent(text)
    };
  }
  gift() {
    const { jars } = this.state, n = jars.length;
    const A = '/images/home/a1ee2c5f.webp', C = '/images/home/0ea71cbf.webp', P = '/images/home/3b7a7ae6.webp';
    const all = [['Almonds', '/images/home/9d00ab5d.webp'], ['Cashew', '/images/home/73e55f73.webp'], ['Pistachio', '/images/home/06595b3a.webp']];
    const chosen = all.map(j => j[0]).filter(name => jars.includes(name));
    const text = n ? "Hi Real Rich, I'd like sizes and prices for these gift jars: " + chosen.join(', ') + '.' : "Hi Real Rich, I'd like sizes and prices for your gift jars.";
    return {
      gifts: all.map(([name, src], i) => { const on = jars.includes(name); return { name, src, on, up: 'gup k' + i, cls: 'gjar' + (on ? ' on' : ''), x: 8.1 + i * 28.75 + '%', px: 6.5 + i * 29.5 + '%',
        text: (on ? '' : '+ ') + name + (on ? ' \u00d7' : ''), bg: on ? '#FBF3E2' : 'transparent', ink: on ? '#2B1E16' : '#FBF3E2', label: (on ? 'Remove ' : 'Add ') + name + ' jar',
        pick: () => this.setState({ jars: on ? this.state.jars.filter(x => x !== name) : [...this.state.jars, name] }) }; }),
      strewn: [[A, -4, 92, 8, 20], [C, 5, 96, 7, -30], [P, 13, 95.5, 6, 60], [P, 83, 95, 6.5, -20], [A, 90, 93, 8.5, 110], [C, 97, 96, 7, 15]].map(([src, x, y, w, r]) => ({ src, x: x + '%', y: y + '%', w: w + '%', r: r + 'deg' })),
      giftAsk: n > 1 ? 'Ask price for ' + n + ' jars' : n ? 'Ask price for ' + chosen[0] + ' jar' : 'Ask about gift jars', giftWa: 'https://wa.me/919302000286?text=' + encodeURIComponent(text)
    };
  }
  bulk() {
    const stops = [['About 10 kg', 2], ['About 25 kg', 3], ['About 50 kg', 5], ['About 100 kg', 7], ['250 kg or more', 9]];
    const { load } = this.state, [qty, count] = stops[load], last = stops.length - 1;
    // [name, pack image, column, row, loading order]
    const all = [['Dates', '/images/home/fc0e0f6c.webp', 0.5, 1, 8], ['Fig', '/images/home/974cf1fc.webp', 1.5, 1, 6], ['Mixed nuts', '/images/home/69251156.webp', 2.5, 1, 5], ['Black raisin', '/images/home/06618465.webp', 3.5, 1, 7],
      ['Walnut', '/images/home/78a69242.webp', 0, 0, 4], ['Pistachio', '/images/home/75a32d91.webp', 1, 0, 3], ['Almonds', '/images/home/eedd6599.webp', 2, 0, 2], ['Cashew', '/images/home/378f5d03.webp', 3, 0, 1], ['Golden raisin', '/images/home/4b218eab.webp', 4, 0, 0]];
    const text = "Hi Real Rich, I'd like to make a bulk enquiry for " + qty.charAt(0).toLowerCase() + qty.slice(1) + ' of dry fruits.';
    return {
      cartons: all.map(([name, src, col, row, order]) => ({ name, src, cls: 'carton' + (order < count ? '' : ' off'), x: 5.3 + col * 12.7 + '%', y: (row ? -4 : 22) + '%' })),
      qty, sink: load * 0.35 + '%', atMin: load === 0, atMax: load === last, lessDim: load === 0 ? 0.35 : 1, moreDim: load === last ? 0.35 : 1,
      less: () => this.setState({ load: Math.max(0, this.state.load - 1) }), more: () => this.setState({ load: Math.min(last, this.state.load + 1) }),
      bulkWa: 'https://wa.me/919302000286?text=' + encodeURIComponent(text)
    };
  }
  quality() {
    const { sorted } = this.state;
    // [left %, top %, turn, cut-out shape when the piece is broken]
    const pieces = [[36, 1, 10], [62, 9, 70], [72, 35, -20, 'none'], [62, 61, 40], [36, 70, -10], [10, 61, 60, 'polygon(0 0,64% 0,50% 45%,66% 100%,0 100%)'], [0, 35, 15], [10, 9, -50], [25, 26, 30], [48, 27, -35, 'polygon(36% 0,100% 0,100% 100%,30% 100%,48% 55%)'], [26, 47, -15], [48, 48, 95]];
    return { plate: pieces.map(([x, y, r, cut], i) => ({ x: x + '%', y: y + '%', r: r + 'deg', cut, good: !cut, poor: !!cut, cls: 'tnut bad' + (sorted.includes(i) ? ' gone' : ''), pick: () => this.setState({ sorted: [...this.state.sorted, i] }) })) };
  }
  enquiry() {
    const { ask } = this.state;
    const list = [
      ['How do I order?', 'Message us on WhatsApp with the product you want, or add several to your list on this site and send them together. We reply with the current price and next steps.'],
      ['Why aren’t prices on the website?', 'Dry fruit prices change with the season, so we share today’s price when you message us.'],
      ['What pack sizes do you have?', 'Premium Fig and Premium Walnut come in 500 g boxes. Every other product comes in a 250 g pouch: Almonds, Cashew, Pistachio, Golden Raisin, Black Raisin, Premium Dry Dates and Mixed Nuts. Almonds, Cashew and Pistachio also come in a premium glass jar: message us for its size and price.'],
      ['Do you take bulk orders?', 'Yes. Retailers, shops, offices, caterers and events are welcome. Choose your quantity under Buying in bulk or message us on WhatsApp.'],
      ['Where do your dry fruits come from?', 'We hand-pick our dry fruits and source them directly from where they grow.'],
      ['How should I store dry fruits?', 'Keep them in an airtight jar in a cool, dark place. Close the pack tightly after each use.'],
      ['Are your products FSSAI certified?', 'Yes. Our FSSAI licence number is 21426950000998.'],
      ['Where are you located?', 'We are based in Khandwa, Madhya Pradesh. 241, Ward No. 38, Gali No. 5, Sindhi Colony, Khandwa, Madhya Pradesh, India.']
    ];
    return {
      questions: list.map(([q, answer], i) => ({ ask: q, answer, id: 'answer-' + i, open: ask === i ? 'true' : 'false', cls: 'qa' + (ask === i ? ' open' : ''), toggle: () => this.setState({ ask: this.state.ask === i ? -1 : i }) })),
      send: e => {
        const form = e.currentTarget.closest('form') || e.currentTarget;
        if (!form.reportValidity()) return;
        const get = name => form.elements[name].value.trim();
        const lines = ["Hi Real Rich, I'd like to make an enquiry.", 'Name: ' + get('name'), get('city') && 'City: ' + get('city'), 'Phone: ' + get('phone'), get('message') && 'Message: ' + get('message')];
        const link = document.createElement('a');
        link.href = 'https://wa.me/919302000286?text=' + encodeURIComponent(lines.filter(Boolean).join('\n'));
        link.target = '_blank'; link.rel = 'noopener';
        track('form_submit', { form: 'home', channel: 'whatsapp' });
        document.body.append(link); link.click(); link.remove();
      }
    };
  }
  renderVals() {
    const { pick, turns, mx, my } = this.state;
    const A = '/images/home/a1ee2c5f.webp', C = '/images/home/0ea71cbf.webp', P = '/images/home/3b7a7ae6.webp', R = '/images/home/76ba4703.webp';
    const defs = [
      { name: 'Cashew', src: '/images/home/4c4fea9e.webp', a: '#B27A17', b: '#C68E27', mix: [C] },
      { name: 'Mixed nuts', src: '/images/home/c4380256.webp', a: '#B92B22', b: '#CC3D2E', mix: [A, P, C, R] },
      { name: 'Almonds', src: '/images/home/debd95c4.webp', a: '#C94C18', b: '#DD6229', mix: [A] }
    ];
    const packs = defs.map((d, i) => {
      const pos = (i - pick + 3) % 3, on = pos === 0;
      return { name: d.name, src: d.src, on, alt: 'Real Rich ' + d.name + ' pack', label: 'Show ' + d.name,
        z: on ? 5 : 3,
        t: on ? 'none' : pos === 1 ? 'translateX(130.7%) scale(.76)' : 'translateX(-130.7%) scale(.76)',
        bg: on ? d.a : 'transparent', ink: on ? '#FFFFFF' : '#2B1E16',
        pick: () => { this.touched = true; this.go(i); } };
    });
    if (pick === 0) packs[0].bg = '#8A5A0C';
    if (pick === 2) packs[2].bg = '#B23F10';
    const mix = defs[pick].mix;
    const names = [packs[(pick + 2) % 3], packs[pick], packs[(pick + 1) % 3]];
    const L = defs[(pick + 2) % 3], N = defs[(pick + 1) % 3];
    const nuts = [[5, 33, 92, 30, 10], [16, 42, 54, -18, 80], [89, 32, 106, 34, 150], [80, 41, 58, -24, 40], [3, 60, 74, 20, 200], [10, 74, 108, -36, 250], [92, 58, 72, -20, 300], [83, 75, 90, -28, 120]]
      .map(([x, y, w, k, r], i) => ({ cls: 'nut wide', x: x + '%', y: y + '%', w: 'clamp(' + Math.round(w * .5) + 'px,' + (w / 14.4).toFixed(2) + 'vw,' + w + 'px)', z: 1, d: -i * 1.3 + 's', src: mix[i % mix.length], move: 'translate(' + (mx * k).toFixed(1) + 'px,' + (my * k).toFixed(1) + 'px)', turn: 'rotate(' + (r + turns * 200) + 'deg)' }));
    return { ...this.shop(), ...this.gift(), ...this.bulk(), ...this.quality(), ...this.enquiry(), packs, names, nuts, tint: { a: defs[pick].a, b: defs[pick].b, la: L.a, lb: L.b, ra: N.a, rb: N.b }, 
      drift: (e) => { if (this.mq && this.mq.matches) return; const b = e.currentTarget.getBoundingClientRect(); this.setState({ mx: (e.clientX - b.left) / b.width - .5, my: (e.clientY - b.top) / b.height - .5 }); } };
  }

  render() {
    const v = this.renderVals();
    // Enter in a form field sends the enquiry rather than reloading the page
    const only = this.props.only;                           // one section alone, as part of another page
    const one = { bulk: bulkSection, quality: qualitySection, faq: faqSection }[only];
    return <div className={one ? 'rr r-home r-solo' : 'rr r-home'} style={rootStyle} onSubmit={e => { e.preventDefault(); v.send({ currentTarget: e.target }); }}>
      {one ? <><SharedShapes />{one({ ...v, h1: this.props.h1 })}</> : mainMarkup(v)}
    </div>;
  }
}


export default function HomeDesign({ only, h1 }: { only?: 'bulk' | 'quality' | 'faq'; h1?: boolean }) {
  const list = useList();
  return <Home list={list} only={only} h1={h1} />;
}
