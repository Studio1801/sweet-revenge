import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { KEYS, read, write, SITE_DEFAULT } from '../store.js';
import { BusyButton, Switch } from './Dashboard.jsx';

/* Website editor: the words and shop info on the public homepage.
   Menu items, prices and pickups are edited under Menus. Photos are set by Studio 1801. */
const IMG = '/images/gen/';
const BEST_IMG = ['bs-potpie', 'bs-pumpkin', 'bs-lilikoi', 'bs-macnut'];
const TABS = [['top', 'Top of page'], ['story', 'Our story'], ['best', 'Best sellers'], ['closing', 'Closing'], ['faq', 'FAQ'], ['shop', 'Shop info']];

export function Website({ setToast }) {
  const [s, setS] = useState(() => ({ ...SITE_DEFAULT, ...(read(KEYS.site) || {}) }));
  const [sub, setSub] = useState('top');
  // One scrolling page of sections. The tab row stays pinned; tapping a tab glides to its section,
  // and the highlight follows whichever section you are reading.
  const secRefs = useRef({});
  const barRef = useRef(null);
  const lock = useRef(0);
  const [pill, setPill] = useState({ l: 0, w: 0, on: false });
  const jump = (k) => {
    const el = secRefs.current[k]; if (!el) return;
    setSub(k); lock.current = Date.now() + 700;
    el.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  };
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (Date.now() < lock.current) return;
        const line = (barRef.current ? barRef.current.getBoundingClientRect().bottom : 0) + 40;
        let cur = TABS[0][0];
        TABS.forEach(([k]) => { const el = secRefs.current[k]; if (el && el.getBoundingClientRect().top <= line) cur = k; });
        const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
        setSub(atEnd ? TABS[TABS.length - 1][0] : cur);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); cancelAnimationFrame(raf); };
  }, []);
  useLayoutEffect(() => {
    const place = () => {
      const bar = barRef.current; const b = bar && bar.querySelector(`[data-k="${sub}"]`);
      if (!b) return;
      setPill({ l: b.offsetLeft, w: b.offsetWidth, on: true });
      const want = b.offsetLeft - (bar.clientWidth - b.offsetWidth) / 2;
      if (bar.scrollWidth > bar.clientWidth) bar.scrollTo({ left: want, behavior: 'smooth' });
    };
    place(); window.addEventListener('resize', place); return () => window.removeEventListener('resize', place);
  }, [sub]);
  const [changes, setChanges] = useState(0);
  const [device, setDevice] = useState(() => (window.innerWidth < 760 ? 'phone' : window.innerWidth < 1100 ? 'tablet' : 'desktop'));
  const set = (patch) => { setS({ ...s, ...patch }); setChanges((c) => c + 1); };
  const publish = () => { write(KEYS.site, s); setChanges(0); setToast({ msg: 'Published. Your homepage is updated.', act: ['View site', () => window.open('/', '_blank')] }); };
  const best = s.best || SITE_DEFAULT.best;
  const story = s.story || [];

  return (
    <div className="fd-fade">
      <div className="fd-head">
        <div>
          <h1 className="fd-h1">Website</h1>
          <p className="fd-sub">Change the words and shop info on your homepage. Pies, prices and pickups live under Menus. Nothing goes live until you hit publish.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <a className="fd-btn" href="/" target="_blank" rel="noreferrer">Open site ↗</a>
          {changes ? <BusyButton className="fd-btn primary" busyText="Publishing" onClick={publish}>{`Publish ${changes} change${changes > 1 ? 's' : ''}`}</BusyButton> : <button type="button" className="fd-btn" disabled style={{ opacity: 0.6 }}>All changes live</button>}
        </div>
      </div>

      <div className="fd-split" style={{ marginTop: 24, alignItems: 'start', gridTemplateColumns: 'minmax(300px,1fr) minmax(0,1.35fr)' }}>
        <section className="fd-box fd-ed" style={{ padding: 0 }}>
          <nav className="fd-ed-tabs fd-ed-bar" ref={barRef} aria-label="Homepage sections">
            <span className="fd-ed-pill" aria-hidden="true" style={{ transform: `translateX(${pill.l}px)`, width: pill.w, opacity: pill.on ? 1 : 0 }} />
            {TABS.map(([k, l]) => <button key={k} data-k={k} type="button" aria-current={sub === k ? 'true' : undefined} onClick={() => jump(k)}>{l}</button>)}
          </nav>
          <div className="fd-ed-body">
            <section className="fd-ed-sec" ref={(el) => { secRefs.current['top'] = el; }} aria-labelledby="ed-top"><h2 className="fd-ed-title" id="ed-top">Top of page</h2>
                <h3 className="fd-ed-h">Line under the name</h3>
                <textarea className="fd-in" rows={4} value={s.about} onChange={(e) => set({ about: e.target.value })} />
                <p className="fd-note">Sits under SWEET REVENGE at the top of the page. Two or three short lines read best.</p>
            </section>
            <section className="fd-ed-sec" ref={(el) => { secRefs.current['story'] = el; }} aria-labelledby="ed-story"><h2 className="fd-ed-title" id="ed-story">Our story</h2>
                <p className="fd-note">Shown next to "The proof is in the pie". Edit it so it sounds like Kathy.</p>
                {[0, 1].map((i) => <textarea key={i} className="fd-in" rows={4} style={{ marginTop: 10 }} value={story[i] || ''} onChange={(e) => { const n = [...story]; n[i] = e.target.value; set({ story: n.filter((x, j) => j < 2 || x) }); }} />)}
            </section>
            <section className="fd-ed-sec" ref={(el) => { secRefs.current['best'] = el; }} aria-labelledby="ed-best"><h2 className="fd-ed-title" id="ed-best">Best sellers</h2>
                <p className="fd-note">Four pies under Best sellers. Tapping one opens it on the menu.</p>
                {best.map(([n, d], i) => (
                  <div key={i} style={{ display: 'flex', gap: 12, padding: '12px 0', borderTop: i ? '1px solid #F3EBE0' : 0 }}>
                    <img src={IMG + BEST_IMG[i] + '.jpg'} alt="" style={{ width: 64, height: 64, borderRadius: 10, objectFit: 'cover', flex: 'none' }} />
                    <div style={{ flex: 1 }}>
                      <input className="fd-in" style={{ fontWeight: 600 }} value={n} onChange={(e) => set({ best: best.map((b, j) => (j === i ? [e.target.value, b[1]] : b)) })} />
                      <textarea className="fd-in" rows={2} style={{ marginTop: 6 }} value={d} onChange={(e) => set({ best: best.map((b, j) => (j === i ? [b[0], e.target.value] : b)) })} />
                    </div>
                  </div>
                ))}
            </section>
            <section className="fd-ed-sec" ref={(el) => { secRefs.current['closing'] = el; }} aria-labelledby="ed-closing"><h2 className="fd-ed-title" id="ed-closing">Closing</h2>
                <h3 className="fd-ed-h">Text under "Ready to claim your slice?"</h3>
                <textarea className="fd-in" rows={4} value={s.closing || ''} onChange={(e) => set({ closing: e.target.value })} />
            </section>
            <section className="fd-ed-sec" ref={(el) => { secRefs.current['faq'] = el; }} aria-labelledby="ed-faq"><h2 className="fd-ed-title" id="ed-faq">FAQ</h2>
                <p className="fd-note">Shown under Menu, in the Good to know tab.</p>
                {s.faq.map(([q, a], i) => (
                  <div key={i} style={{ padding: '12px 0', borderTop: i ? '1px solid #F3EBE0' : 0 }}>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input className="fd-in" style={{ fontWeight: 600 }} value={q} onChange={(e) => set({ faq: s.faq.map((f, j) => (j === i ? [e.target.value, f[1]] : f)) })} />
                      <button type="button" className="fd-round sm" aria-label="Remove question" onClick={() => set({ faq: s.faq.filter((_, j) => j !== i) })}>×</button>
                    </div>
                    <textarea className="fd-in" rows={2} style={{ marginTop: 6 }} value={a} onChange={(e) => set({ faq: s.faq.map((f, j) => (j === i ? [f[0], e.target.value] : f)) })} />
                  </div>
                ))}
                <button type="button" className="fd-btn sm" onClick={() => set({ faq: [...s.faq, ['New question', 'Your answer']] })}>Add a question</button>
            </section>
            <section className="fd-ed-sec" ref={(el) => { secRefs.current['shop'] = el; }} aria-labelledby="ed-shop"><h2 className="fd-ed-title" id="ed-shop">Shop info</h2>
            {[['address', 'Kitchen address'], ['phone', 'Phone'], ['ig', 'Facebook link text']].map(([k, l]) => (
              <div key={k}><h3 className="fd-ed-h">{l}</h3><input className="fd-in" value={s[k]} onChange={(e) => set({ [k]: e.target.value })} /></div>
            ))}
            </section>
          </div>
        </section>

        <div style={{ position: 'sticky', top: 16 }}>
          <div className="fd-prev-bar" style={{ marginBottom: 10, padding: 0 }}>
            <span style={{ fontSize: 13.5, color: '#6A3A31' }}>Preview{changes ? ', not published yet' : ''}</span>
            <div className="fd-seg" style={{ flex: 'none' }}>{[['desktop', 'Computer'], ['tablet', 'Tablet'], ['phone', 'Phone']].map(([k, l]) => <button key={k} type="button" aria-pressed={device === k} onClick={() => setDevice(k)}>{l}</button>)}</div>
          </div>
          <div className={'fd-site ' + device}>
            <div className="fd-site-in wp">
              <div className="wp-hero">
                <img className="wp-hero-img" src={IMG + 'hero.jpg'} alt="" />
                <div className="wp-nav"><b>SWEET REVENGE</b>{device !== 'phone' && <span><i>Menu</i><i>Location</i><i>NEW!</i><i>About us</i></span>}</div>
                <h2>SWEET REVENGE</h2>
                <p>{s.about}</p>
              </div>
              <div className="wp-proof"><img src={IMG + 'proof.jpg'} alt="" /><div><h3>THE PROOF<br />IS IN THE <em>pie</em></h3>{story.slice(0, 2).map((t, i) => <p key={i}>{t}</p>)}</div></div>
              <div className="wp-best"><h3>BEST SELLERS</h3><div>{best.map(([n, d], i) => <span key={i}><img src={IMG + BEST_IMG[i] + '.jpg'} alt="" /><i>{n}</i><small>{d}</small></span>)}</div></div>
              <div className="wp-magic"><h3>THE <em>magic</em> BEHIND THE PIES</h3><div><img src={IMG + 'magic-custard.jpg'} alt="" /><img src={IMG + 'magic-handpies.jpg'} alt="" /></div></div>
              <div className="wp-close"><div><h3>READY TO CLAIM<br />YOUR SLICE?</h3><p>{s.closing}</p><i>ORDER PIES</i></div><img src={IMG + 'box.jpg'} alt="" /></div>
              <div className="wp-foot"><b>SWEET REVENGE</b><span>{s.address}</span><span>{s.phone} · {s.ig}</span></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
