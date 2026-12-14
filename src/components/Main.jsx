import React, { useEffect, useState } from 'react';
import { KEYS, read, subscribe, SITE_DEFAULT } from '../store.js';
import { LOCATIONS, START_PRE, slotWindow, dayLabel, money, hasSizes } from '../menu.js';
import { CartDrawer, ItemSheet, PieImg, Legal, ChatWidget, watchReveal } from './SiteExtras.jsx';
import WeeklyOrder from './WeeklyOrder.jsx';

const IMG = '/images/gen/';

const loadCfg = () => {
  const site = { ...SITE_DEFAULT, ...(read(KEYS.site) || {}) };
  const pre = read(KEYS.holiday) || START_PRE;
  return { site: { ...site, sections: { ...SITE_DEFAULT.sections, ...(site.sections || {}) } }, pre: { ...START_PRE, ...pre, items: pre.items || START_PRE.items, slots: pre.slots || START_PRE.slots }, menu: read(KEYS.menu) || {} };
};

/* Best sellers: photo, the menu item it opens, and a short line. */
export const BEST = [
  { img: 'bs-potpie', id: 'chicken-pot-pie' },
  { img: 'bs-pumpkin', id: 'pumpkin-crunch' },
  { img: 'bs-lilikoi', id: 'w-lilikoi-chiffon-pie' },
  { img: 'bs-macnut', id: 'chocolate-mac-nut-pie' }
];
const bestOf = (site) => BEST.map((b, i) => { const [n, d] = (site.best || SITE_DEFAULT.best)[i] || SITE_DEFAULT.best[i]; return { ...b, n, d }; });

function Badge() {
  const t = 'JOIN THE PIE CREW · JOIN THE PIE CREW · ';
  return (
    <div className="ct-badge" aria-hidden="true">
      <svg viewBox="0 0 200 200" className="ct-badge-ring">
        <defs><path id="ct-ring" d="M100,100 m-74,0 a74,74 0 1,1 148,0 a74,74 0 1,1 -148,0" /></defs>
        <text><textPath href="#ct-ring" textLength="462">{t}</textPath></text>
      </svg>
      <img src={IMG + 'ill-slice-cream.webp'} alt="" />
    </div>
  );
}

function Icon({ d, label }) {
  return <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-label={label} role={label ? 'img' : undefined} aria-hidden={label ? undefined : 'true'}>{d}</svg>;
}
const CART = <><path d="M3 4h2.2l2.3 11.2a1.6 1.6 0 001.6 1.3h8.2a1.6 1.6 0 001.6-1.2L20.6 8H6.1" /><circle cx="9.5" cy="20" r="1.2" /><circle cx="17" cy="20" r="1.2" /></>;
const USER = <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6" /></>;

/* Upcoming pickups, grouped by day, like a calendar list. */
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const holidayDays = (pre) => { const d = Array.from(new Set(pre.slots.filter((s) => s.menu === 'holiday' && s.on).map((s) => `${MON[s.m - 1]} ${s.d}`))); return d.length > 1 ? d.slice(0, -1).join(', ') + ' and ' + d[d.length - 1] : d[0] || 'to be announced'; };
function upcoming(pre) {
  const now = new Date(); const t = (now.getMonth() + 1) * 100 + now.getDate();
  const year = now.getFullYear();
  const rows = pre.slots.filter((s) => s.on && (s.m * 100 + s.d >= t || s.m < now.getMonth() - 5))
    .map((s) => ({ ...s, y: s.m < now.getMonth() - 5 ? year + 1 : year }))
    .sort((a, b) => a.y - b.y || a.m - b.m || a.d - b.d || String(a.from).localeCompare(String(b.from)));
  const days = [];
  rows.forEach((s) => { const k = `${s.y}-${s.m}-${s.d}`; let g = days.find((x) => x.k === k); if (!g) { g = { k, s, list: [] }; days.push(g); } g.list.push(s); });
  return days;
}

export default function Main() {
  const [cfg, setCfg] = useState(loadCfg);
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [startAt, setStartAt] = useState('cart');
  const [sheet, setSheet] = useState(null);
  const [lastSlot, setLastSlot] = useState('');
  const [filter, setFilter] = useState('All');
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [legal, setLegal] = useState(null);
  const [bump, setBump] = useState(false);
  useEffect(() => subscribe(() => setCfg(loadCfg())), []);
  useEffect(() => { const f = () => setScrolled(window.scrollY > 40); f(); window.addEventListener('scroll', f, { passive: true }); return () => window.removeEventListener('scroll', f); }, []);
  useEffect(() => watchReveal());

  const { site, pre, menu } = cfg;
  const taking = menu.taking !== false && pre.open;
  const count = cart.reduce((a, c) => a + c.q, 0);
  const story = site.story || [];

  const addToCart = (line, now) => {
    const key = `${line.id}|${line.size}|${line.slot}`;
    setCart((c) => (c.some((x) => x.key === key) ? c.map((x) => (x.key === key ? { ...x, q: x.q + line.q } : x)) : [...c, { ...line, key }]));
    setLastSlot(line.slot); setSheet(null); setBump(true); setTimeout(() => setBump(false), 500);
    setStartAt(now ? 'checkout' : 'cart'); setCartOpen(true);
  };
  const openCart = () => { setStartAt('cart'); setCartOpen(true); };
  const jump = (id) => { setMenuOpen(false); const el = document.getElementById(id); if (el) el.scrollIntoView({ behavior: 'smooth' }); };
  const openBest = (b) => {
    const it = pre.items.find((i) => i.id === b.id);
    if (it && it.menu === 'holiday' && it.on && taking) setSheet(it);
    else jump(it && it.menu === 'weekly' ? 'weekly' : 'holiday');
  };
  const holidayItems = pre.items.filter((i) => i.menu === 'holiday' && i.on);
  const cats = ['All', ...Array.from(new Set(holidayItems.map((i) => i.cat)))];
  const shown = holidayItems.filter((i) => filter === 'All' || i.cat === filter);
  const days = upcoming(pre);

  return (
    <div className="ct">
      <header className={'ct-head' + (scrolled ? ' on' : '')}>
        <div className="ct-head-in">
          <a href="#top" className="ct-logo" aria-label="Sweet Revenge home"><img className="ct-logo-img" src={'/images/logo-badge.webp'} alt="" />Sweet Revenge</a>
          <nav aria-label="Main" id="ct-nav" className={'ct-nav' + (menuOpen ? ' open' : '')}>
            <button type="button" onClick={() => jump('holiday')}>Holiday menu</button>
            <button type="button" onClick={() => jump('weekly')}>Weekly menu</button>
            <button type="button" onClick={() => jump('find')}>Find us</button>
            <a href="#about" onClick={() => setMenuOpen(false)}>About us</a>
          </nav>
          <div className="ct-tools">
            <button type="button" onClick={openCart} className={'ct-ico' + (bump ? ' bump' : '')} aria-label={`Your order, ${count} items`}>
              <Icon d={CART} />{count ? <span className="ct-count">{count}</span> : null}
            </button>
            <a href="/studio/" className="ct-ico" aria-label="Owner login"><Icon d={USER} /></a>
            <button type="button" className="ct-burger" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen} aria-controls="ct-nav" onClick={() => setMenuOpen(!menuOpen)}><span /><span /></button>
          </div>
        </div>
      </header>

      <main id="top">
        <section className="ct-hero" aria-label="Welcome">
          <div className="ct-hero-copy">
            <p className="ct-eyebrow ct-rise">Hawaii's first pie wagon</p>
            <h1 className="ct-rise">Sweet Revenge</h1>
            <p className="ct-rise d1">{site.about}</p>
          </div>
          <img className="ct-hero-img" src={IMG + 'hero.jpg'} alt="A chicken pot pie, a pumpkin crunch pie and a macadamia nut pie" fetchpriority="high" />
        </section>

        <section id="about" className="ct-proof">
          <div className="ct-wrap ct-proof-in">
            <div className="ct-proof-art reveal rise">
              <img className="ct-proof-photo" src={IMG + 'proof.jpg'} alt="Freshly baked pies from the Sweet Revenge kitchen" loading="lazy" />
              <img className="ct-ill a" src={IMG + 'ill-pie.webp'} alt="" aria-hidden="true" loading="lazy" />
              <img className="ct-ill b" src={IMG + 'ill-slice.webp'} alt="" aria-hidden="true" loading="lazy" />
              <img className="ct-ill c" src={IMG + 'ill-rose.webp'} alt="" aria-hidden="true" loading="lazy" />
            </div>
            <div className="ct-proof-copy reveal rise">
              <h2 className="ct-h">The proof<br />is in the <em>pie</em></h2>
              {(story.length ? story.slice(0, 2) : [site.about]).map((p, i) => <p key={i}>{p}</p>)}
            </div>
          </div>
        </section>

        <section className="ct-best" aria-labelledby="ct-best-h">
          <div className="ct-wrap">
            <div className="ct-rule"><h2 id="ct-best-h" className="ct-h">Best sellers</h2><span aria-hidden="true" /></div>
            <div className="ct-cards reveal stag">
              {bestOf(site).map((b) => (
                <button key={b.id} type="button" className="ct-card" onClick={() => openBest(b)}>
                  <span className="ct-card-img"><img src={IMG + b.img + '.jpg'} alt="" loading="lazy" /></span>
                  <span className="ct-pill">{b.n}</span>
                  <span className="ct-card-d">{b.d}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="ct-magic" aria-labelledby="ct-magic-h">
          <div className="ct-wrap">
            <h2 id="ct-magic-h" className="ct-h light">The <em>magic</em> behind the pies</h2>
            <div className="ct-magic-grid reveal split">
              <figure><img src={IMG + 'magic-custard.jpg'} alt="Vanilla bean custard, made from scratch" loading="lazy" /></figure>
              <figure><img src={IMG + 'magic-handpies.jpg'} alt="Golden, flaky hand pies fresh from the oven" loading="lazy" /></figure>
            </div>
          </div>
        </section>

        <section className="ct-collect" aria-labelledby="ct-collect-h">
          <div className="ct-collect-copy reveal rise">
            <h2 id="ct-collect-h" className="ct-h">Ready to claim<br />your slice?</h2>
            <p>{site.closing || SITE_DEFAULT.closing}</p>
            <button type="button" className="ct-btn" onClick={() => jump('holiday')}>Order pies</button>
          </div>
          <div className="ct-collect-img"><Badge /><img src={IMG + 'box.jpg'} alt="A Sweet Revenge pie box with a lattice pie, a pot pie and a slice of pumpkin crunch" loading="lazy" /></div>
        </section>
        <section id="holiday" className="ct-order" aria-labelledby="ct-hol-h">
          <div className="ct-wrap">
            <div className="ct-rule"><h2 id="ct-hol-h" className="ct-h">Holiday <em>pre-order</em></h2><span aria-hidden="true" /></div>
            <div className="ct-order-top">
              <p>Pick a pie and a size, then choose the day and place you will collect it. Pickups {holidayDays(pre)}. Orders close {pre.cutoff}.</p>
              <div className="or-filters" role="group" aria-label="Filter pies">{cats.map((c) => <button key={c} type="button" aria-pressed={filter === c} onClick={() => setFilter(c)}>{c}</button>)}</div>
            </div>
            {!taking && <p className="or-closed" role="status">Pre-orders are paused right now. Text {site.phone} with questions.</p>}
            <div className="or-grid ct-grid">
              {shown.map((it) => {
                const out = (it.cap || 0) - (it.sold || 0) <= 0;
                const from = Math.min(...it.sizes.map((x) => x.p));
                return (
                  <button key={it.id} type="button" className={'or-card card' + (out ? ' out' : '')} disabled={!taking || out} onClick={() => setSheet(it)} aria-label={`${it.n}, ${hasSizes(it) ? 'from ' : ''}${money(from)}${it.was ? `, was ${money(it.was)}` : ''}`}>
                    <span className="or-art"><PieImg it={it} /><i className="or-cat">{it.cat}</i><span className="addpill" aria-hidden="true">{out ? 'Sold out' : 'Choose size and pickup'}</span></span>
                    <b>{it.n}</b>
                    <span className="or-p">{hasSizes(it) ? 'From ' : ''}{money(from)}{it.was ? <s><span className="sr-only">, was </span>{money(it.was)}</s> : null}</span>
                    {hasSizes(it) && <small>{it.sizes.map((x) => x.l).join(' or ')}</small>}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        <section id="weekly" className="ct-weekly" aria-labelledby="ct-wk-h">
          <div className="ct-wrap">
            <div className="ct-weekly-head">
              <h2 id="ct-wk-h" className="ct-h">Weekly <em>menu</em></h2>
              <p>For regular weeks. Build your pie box, choose where to collect it, and Kathy confirms by text. You pay at pickup.</p>
            </div>
            <ul className="ct-notes">
              <li><b>Kitchen pickup</b><span>Tue to Sat, 10am to 2pm at {site.address.split(',')[0]}</span></li>
              <li><b>Delivery</b><span>Fridays, Honolulu only, 5 pie minimum, curbside</span></li>
              <li><b>Same-day orders</b><span>Call or text {site.phone} after you send</span></li>
            </ul>
            <WeeklyOrder pre={pre} phone={site.phone} />
            <div className="ct-faq-wrap">
              <h3>Good to know</h3>
              <div className="faq-list ct-faq">{(site.faq || []).map(([q, a], n) => (
                <details key={q + n} className="faq-d"><summary>{q}</summary><p>{a}</p></details>
              ))}</div>
            </div>
          </div>
        </section>

        <section id="find" className="ct-find" aria-labelledby="ct-find-h">
          <div className="ct-wrap">
            <div className="ct-rule"><h2 id="ct-find-h" className="ct-h">Where to <em>find us</em></h2><span aria-hidden="true" /></div>
            <p className="ct-find-p">The pink truck and the kitchen, with every pickup coming up. Send in an order so we can have it ready for you.</p>
            {days.length ? (
              <ol className="ct-cal">
                {days.map(({ k, s: d, list }) => (
                  <li key={k} className="ct-day reveal rise">
                    <div className="ct-date"><span>{DOW[new Date(d.y, d.m - 1, d.d).getDay()]}</span><b>{d.d}</b><span>{MON[d.m - 1]}</span></div>
                    <ul>{list.map((x) => {
                      const L = LOCATIONS[x.loc];
                      return (
                        <li key={x.id}>
                          <div><h3>{L.long}</h3><p>{slotWindow(x)}{/confirm/i.test(L.address) ? '' : ` · ${L.address}`}</p></div>
                          <i>{x.menu === 'holiday' ? 'Holiday pickup' : 'Weekly'}</i>
                          {!/confirm/i.test(L.address) && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(L.address)}`} target="_blank" rel="noreferrer">Map</a>}
                        </li>
                      );
                    })}</ul>
                  </li>
                ))}
              </ol>
            ) : <p className="ct-find-p">New pickup times are posted each week. Text {site.phone} to ask.</p>}
          </div>
        </section>
      </main>

      <footer className="ct-foot">
        <div className="ct-wrap">
          <div className="ct-foot-top">
            <div className="ct-foot-brand"><img src={'/images/logo.webp'} alt="Sweet Revenge logo" loading="lazy" /></div>
            <div className="ct-foot-cols">
              <div><p>Kitchen</p>{site.address.split(', ')[0]}<br />{site.address.split(', ').slice(1).join(', ')}</div>
              <div><p>Call or text</p><a href={`tel:${site.phone.replace(/[^\d+]/g, '')}`}>{site.phone}</a><br />{site.ig}</div>
              <div><p>Order</p><button type="button" onClick={() => jump('holiday')}>Holiday pre-order</button><br /><button type="button" onClick={() => jump('weekly')}>Weekly menu</button><br /><button type="button" onClick={() => jump('find')}>Where to find us</button></div>
            </div>
          </div>
          <div className="ct-foot-legal"><span>© 2026 Sweet Revenge Honolulu</span><span><button type="button" onClick={() => setLegal('privacy')}>Privacy</button> · <button type="button" onClick={() => setLegal('terms')}>Terms</button> · <a href="/studio/">Owner login</a> · Site by Studio 1801</span></div>
        </div>
      </footer>

      {sheet ? <ItemSheet it={sheet} pre={pre} lastSlot={lastSlot} onAdd={addToCart} onClose={() => setSheet(null)} /> : null}
      {cartOpen ? <CartDrawer key={startAt} cart={cart} setCart={setCart} pre={pre} startAt={startAt} onClose={() => setCartOpen(false)} /> : null}
      <ChatWidget site={site} />
      {legal ? <Legal which={legal} onClose={() => setLegal(null)} /> : null}
    </div>
  );
}
