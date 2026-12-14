import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Website } from './FormSite.jsx';
import { Inbox, BakePlan, Board, Register, Pickups, Catalog, Payments, Reviews, Campaigns, Google, Settings } from './Ops.jsx';
import { KEYS, read, write, drain, subscribe, resetAll, syncLive, DEFAULT_CATALOG } from '../store.js';
import { LOCATIONS, START_PRE, dayLabel, slotLabel, slotWindow, lineText, itemText, totalOf, pieCount, pickupText, slotIdOf } from '../menu.js';

export const CUSTOMER_COUNT = 58;

/* Sample data for the demo. Real orders come from the pre-order cart and the weekly form on the site. */

const TODAY = { m: 12, d: 13 };

// A sample order: one pickup (day, place, window) with sized pie lines.
const ln = (n, size, q, p) => ({ n, size, q, p });
const mk = (id, name, phone, email, kind, status, m, d, loc, from, to, lines, x = {}) => {
  const total = totalOf(lines);
  return { id, name, phone, email, kind, status, m, d, loc, time: from, to, lines, item: itemText(lines), total, paid: false, slot: slotIdOf(kind, m, d, loc), how: 'Pickup, ' + LOCATIONS[loc].name, inside: `${LOCATIONS[loc].name}, ${to ? from + ' to ' + to : from}`, note: '', ...x };
};

const START_ORDERS = [
  // Holiday pre-orders from the online store
  mk(1, 'Leilani Kahale', '(808) 555-0142', 'leilani.k@example.com', 'holiday', 'baking', 12, 23, 'kitchen', '10:30am', '1:30pm', [ln('Pumpkin Pie', '9"', 2, 38), ln('Butter Rolls', 'Each', 1, 19)], { paid: true, received: '2 days ago', visits: 3, note: 'Family dinner on the 23rd.' }),
  mk(2, 'Keoni Ito', '(808) 555-0187', 'keoni.ito@example.com', 'holiday', 'baking', 12, 23, 'blaisdell', '4pm', '7pm', [ln('Chicken Pot Pie', 'Each', 1, 15), ln('Quiche', 'Each', 1, 15)], { paid: true, received: 'Yesterday' }),
  mk(3, 'Mele Tanaka', '(808) 555-0121', 'mele.tanaka@example.com', 'holiday', 'baking', 12, 24, 'kitchen', '10am', '1pm', [ln('Apple Crumb Pie', '9"', 1, 38), ln('Pumpkin Crunch', '5"', 1, 14)], { received: 'Yesterday', note: 'Pay at pickup, please.' }),
  mk(4, 'Sam Nakamura', '(808) 555-0165', 'sam.nakamura@example.com', 'holiday', 'baking', 12, 30, 'kaiser', '11am', '', [ln('Cheese Puffs', 'Each', 3, 25)], { paid: true, received: '3 days ago', note: 'For the nursing station.' }),
  mk(5, 'Dana Park', '(808) 555-0133', 'dana.park@example.com', 'holiday', 'baking', 12, 31, 'kitchen', '10am', '1pm', [ln('Champagne & Berries', '9"', 2, 38)], { paid: true, received: '4 days ago' }),
  mk(6, 'Noelani Souza', '(808) 555-0176', 'noelani.s@example.com', 'holiday', 'baking', 12, 23, 'kaiser', '10am', '1pm', [ln('Mochi', 'Box', 1, 16), ln('Sweet Potato Pie', '5"', 1, 14)], { received: '5 hours ago', visits: 2 }),
  mk(7, 'Kainoa Silva', '(808) 555-0109', 'kainoa.silva@example.com', 'holiday', 'baking', 12, 23, 'kitchen', '10:30am', '1:30pm', [ln('Chicken Pot Pie', 'Each', 4, 15)], { paid: true, received: '3 hours ago', note: 'Office lunch, please keep them warm.' }),
  mk(8, 'Alana Wong', '(808) 555-0152', 'alana.wong@example.com', 'holiday', 'baking', 12, 30, 'kitchen', '10:30am', '1:30pm', [ln('Chocolate Mac Nut Pie', '9"', 1, 38), ln('Fifty Fifty', '5"', 1, 14)], { paid: true, received: 'Yesterday' }),
  // Weekly form orders (Kathy confirms these)
  mk(9, 'Ben Oshiro', '(808) 555-0148', 'ben.oshiro@example.com', 'weekly', 'request', 12, 16, 'blaisdell', '4pm', '7pm', [ln('Lilikoi Chiffon Pie', 'Each', 2, 14), ln('Chicken Pot Pie', 'Each', 1, 15)], { received: '1 hour ago', via: 'Weekly form', rv: 'replied', note: 'Pick up around 6.' }),
  mk(10, 'Tina Fujimoto', '(808) 555-0113', 'tina.f@example.com', 'weekly', 'request', 12, 16, 'kitchen', '10:30am', '1:30pm', [ln('Ghost Pepper Pie', 'Each', 1, 14), ln('Custard Pie', 'Each', 1, 14)], { received: '3 hours ago', via: 'Weekly form' }),
  mk(11, 'Marcus Lee', '(808) 555-0199', 'marcus.lee@example.com', 'weekly', 'baking', 12, 17, 'kitchen', '10am', '1pm', [ln('Japanese Chicken Curry Pie', 'Each', 2, 15)], { received: 'Yesterday', via: 'Weekly form', visits: 4 }),
  // Already picked up
  mk(20, 'Rachel Ota', '(808) 555-0128', 'rachel.ota@example.com', 'weekly', 'done', 12, 9, 'blaisdell', '4pm', '7pm', [ln('Lilikoi Chiffon Pie', 'Each', 2, 14)], { paid: true, via: 'Weekly form', visits: 2 }),
  mk(21, 'Kimo Alana', '(808) 555-0171', 'kimo.alana@example.com', 'weekly', 'done', 12, 10, 'kitchen', '10am', '1pm', [ln('Chicken Pot Pie', 'Each', 1, 15), ln('Custard Pie', 'Each', 1, 14)], { paid: true, via: 'Weekly form' }),
  mk(22, 'Leilani Kahale', '(808) 555-0142', 'leilani.k@example.com', 'weekly', 'done', 12, 2, 'blaisdell', '4pm', '7pm', [ln('Chantilly Pie', 'Each', 2, 14)], { paid: true, via: 'Weekly form', visits: 2 }),
  mk(23, 'Pua Hanohano', '(808) 555-0183', 'pua.h@example.com', 'holiday', 'done', 11, 25, 'kitchen', '10am', '1pm', [ln('Pumpkin Pie', '9"', 3, 38), ln('Apple Crumb Pie', '9"', 2, 38)], { paid: true }),
  mk(24, 'Lani Perez', '(808) 555-0167', 'lani.perez@example.com', 'holiday', 'done', 11, 25, 'kaiser', '10am', '1pm', [ln('Sweet Potato Pie', '9"', 2, 38), ln('Butter Rolls', 'Each', 1, 19)], { paid: true, visits: 2 }),
  mk(25, 'Kainoa Silva', '(808) 555-0109', 'kainoa.silva@example.com', 'weekly', 'done', 11, 18, 'kitchen', '10am', '1pm', [ln('Chicken Pot Pie', 'Each', 3, 15)], { paid: true, via: 'Weekly form', visits: 2 })
];

const SEED_MAIL = {
  9: { rv: 'replied', mail: [
    { id: 'm1', ts: 1, ch: 'email', dir: 'out', subj: 'Quick question about your order', at: 'Dec 11, 9:12am', st: 'Replied', body: "Hi Ben,\n\nThank you for your order! Quick question: Blaisdell runs 4 to 7. What time will you come by?\n\nThank you!\nKathy" },
    { id: 'm2', ts: 6, ch: 'email', unread: true, dir: 'in', subj: 'Re: Quick question about your order', at: 'Dec 11, 10:41am', st: 'New', body: 'Hi Kathy! Probably around 6. Is that ok? Thank you!\n\nBen' }] },
  3: { mail: [{ id: 't1', ts: 5, ch: 'text', dir: 'in', unread: true, at: 'Dec 11, 8:05am', st: 'New', body: 'Hi! Can I add one more Pumpkin Crunch (5") to my order for Thursday?' }] },
  1: { log: [['Ordered on the site, paid by card', 'Dec 9'], ['Receipt emailed', 'Dec 9']] }
};

const ST = {
  request: { label: 'New order', short: 'New', color: '#B30E14', step: 1, hint: 'Confirm it' },
  baking: { label: 'To bake', short: 'Baking', color: '#2E7D4F', step: 2, hint: 'On the bake list' },
  ready: { label: 'Ready', short: 'Ready', color: '#1D6E7A', step: 3, hint: 'Boxed, waiting' },
  done: { label: 'Picked up', short: 'Done', color: '#8C7A82', step: 4, hint: 'All done' }
};
const FLOW = ['request', 'baking', 'ready', 'done'];
const NEXT = { request: 'Confirm order', baking: 'Mark ready', ready: 'Mark picked up' };

const NAV = [
  ['week', 'This week'],
  ['inbox', 'Inbox'],
  ['orders-g', 'Orders', [['requests', 'New orders'], ['orders', 'All orders'], ['calendar', 'Pickup calendar']]],
  ['kitchen', 'Kitchen', [['bake', 'Bake list'], ['board', 'Kitchen board']]],
  ['counter', 'Counter', [['register', 'Register'], ['pickups', 'Pickups'], ['catalog', 'Catalog']]],
  ['payments', 'Payments'],
  ['customers', 'Customers'],
  ['marketing', 'Marketing', [['reviews', 'Reviews'], ['campaigns', 'Campaigns'], ['seo', 'Google and search']]],
  ['money', 'Financials'],
  ['holiday', 'Menus'],
  ['online', 'Website', [['site', 'Homepage'], ['gallery', 'Pie photos']]]
];

const ico = (d) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>;
// Phone bottom bar: the four places Sweet Revenge goes all day. Everything else sits under More.
const MOB = [
  ['week', 'This week', ico(<><rect x="4" y="5" width="16" height="15" rx="3" /><path d="M8 3v4M16 3v4M4 10h16" /></>)],
  ['inbox', 'Inbox', ico(<><path d="M4 13l2.5-7h11l2.5 7v5a1 1 0 01-1 1H5a1 1 0 01-1-1z" /><path d="M4 13h4.5a3.5 3.5 0 007 0H20" /></>)],
  ['orders-g', 'Orders', ico(<><path d="M7 4h10a1 1 0 011 1v15l-3-2-3 2-3-2-3 2V5a1 1 0 011-1z" /><path d="M9.5 9h5M9.5 12.5h5" /></>)],
  ['kitchen', 'Kitchen', ico(<><path d="M5 11h14v7a2 2 0 01-2 2H7a2 2 0 01-2-2z" /><path d="M5 11c0-3 3-4.5 7-4.5s7 1.5 7 4.5M12 6.5V4" /></>)]
];
const PAGES = NAV.flatMap(([k, l, parts]) => (parts ? parts.map(([pk, pl]) => [pk, pl, k]) : [[k, l, k]])).concat([['settings', 'Settings', 'settings']]);
const TABS = PAGES;
const groupOf = (page) => (PAGES.find((p) => p[0] === page) || [0, 0, 'week'])[2];

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PAST_MONTHS = { 9: 2410, 10: 2980, 11: 3620 };

/* helpers */
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const dateOf = (o) => new Date(o.m <= 6 ? 2027 : 2026, o.m - 1, o.d);
const shortDate = (o) => DOW[dateOf(o).getDay()].slice(0, 3) + ', ' + MONTHS[o.m - 1] + ' ' + o.d;
const sortKey = (o) => dateOf(o).getTime();
const first = (n) => n.split(' ')[0];
const initials = (n) => n.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
const DAYS_OFF = [];
const addDays = (date, n) => { const d = new Date(date); d.setDate(d.getDate() + n); return d; };
const sameDay = (o, date) => o.m === date.getMonth() + 1 && o.d === date.getDate();
const mdLabel = (date) => `${MONTHS[date.getMonth()]} ${date.getDate()}`;
const STORE = 'sr-studio-v4';
const load = () => read(KEYS.studio);
const VIA = ['Site', 'Weekly form', 'Text', 'Facebook', 'Phone call', 'At a pickup'];
const isPast = (o) => sortKey(o) < sortKey(TODAY);

function useHashTab() {
  const readH = () => { const h = window.location.hash.slice(1); const g = NAV.find((n) => n[0] === h && n[2]); if (g) return g[2][0][0]; return TABS.some((t) => t[0] === h) ? h : 'week'; };
  const [tab, setTab] = useState(readH);
  useEffect(() => { const f = () => setTab(readH()); window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f); }, []);
  useEffect(() => { const p = PAGES.find((x) => x[0] === tab); document.title = `${p ? p[1] : 'Orders'} · Sweet Revenge Studio`; }, [tab]);
  const go = (t) => {
    if (t === tab) return;
    const page = document.querySelector('.fd-page');
    const swap = () => { window.location.hash = t; setTab(t); window.scrollTo({ top: 0, behavior: window.scrollY > 600 ? 'auto' : 'smooth' }); };
    if (!page || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return swap();
    page.classList.add('leaving');
    clearTimeout(go.t); go.t = setTimeout(swap, 150);
  };
  return [tab, go];
}

/* ---------- Shared motion primitives ---------- */
const ease = (t) => 1 - Math.pow(1 - t, 3);
const reduced = () => typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export function Num({ v, f = (n) => Math.round(n).toLocaleString('en-US'), dur = 700 }) {
  const [n, setN] = useState(reduced() ? v : 0);
  const from = useRef(reduced() ? v : 0);
  useEffect(() => {
    if (reduced()) { setN(v); return undefined; }
    const a = from.current, t0 = performance.now(); let raf;
    const step = (t) => { const k = Math.min(1, (t - t0) / dur); const x = a + (v - a) * ease(k); setN(x); from.current = x; if (k < 1) raf = requestAnimationFrame(step); };
    raf = requestAnimationFrame(step); return () => cancelAnimationFrame(raf);
  }, [v]);
  return <>{f(Math.abs(n - v) < 1e-6 ? v : n)}</>;
}
export function BusyButton({ onClick, children, busyText = 'Working', className = 'fd-btn', disabled, style }) {
  const [busy, setBusy] = useState(false);
  return (
    <button type="button" className={className + (busy ? ' is-busy' : '')} disabled={disabled || busy} style={{ opacity: disabled ? 0.5 : 1, ...style }} aria-busy={busy}
      onClick={() => { if (busy) return; setBusy(true); setTimeout(() => { setBusy(false); onClick && onClick(); }, 650); }}>
      {busy ? <><span className="fd-spin" aria-hidden="true" />{busyText}</> : children}
    </button>
  );
}
export function Switch({ on, onClick, label }) {
  return (
    <button type="button" role="switch" aria-checked={!!on} aria-label={label} className="fd-switch" onClick={onClick}>
      <span className="track" style={{ background: on ? '#2E7D4F' : '#D6CBBB' }}><span className="knob" style={{ left: on ? 19 : 3 }} /></span>
    </button>
  );
}
/* Lets overlays play their exit before unmounting. */
export function useExit(onClose) {
  const [out, setOut] = useState(false);
  const close = () => { if (out) return; setOut(true); setTimeout(onClose, reduced() ? 0 : 200); };
  useEffect(() => { const k = (e) => e.key === 'Escape' && close(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });
  return [out, close];
}

function Bars({ status }) {
  const n = ST[status].step, c = status === 'done' ? '#CCC7C0' : ST[status].color;
  return (<div className="fd-bars" aria-hidden="true">{[1, 2, 3, 4].map((i) => <i key={i} style={{ background: i <= n ? c : undefined }} />)}</div>);
}
export function Dot({ status }) {
  return <span className="fd-dot" style={{ color: ST[status].color }}><i style={{ background: ST[status].color }} />{ST[status].label}</span>;
}
export function Ring({ pct, size = 120, stroke = 12, color = '#B30E14', track = '#F1E8DB', children }) {
  const [shown, setShown] = useState(reduced() ? pct : 0);
  useEffect(() => { const t = setTimeout(() => setShown(pct), 60); return () => clearTimeout(t); }, [pct]);
  const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, shown));
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${c * p} ${c}`} style={{ transition: 'stroke-dasharray .9s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', textAlign: 'center' }}>{children}</div>
    </div>
  );
}

export default function Dashboard() {
  const [tab, go] = useHashTab();
  const seed = () => START_ORDERS.map((o) => ({ via: o.kind === 'weekly' ? 'Weekly form' : 'Site', ...o, mail: [], log: [], ...(SEED_MAIL[o.id] || {}) }));
  const saved = React.useMemo(load, []);
  const [orders, setOrders] = useState(() => saved?.orders || seed());
  const [auto, setAuto] = useState(() => saved?.auto || { conf: true, remind: true, ready: false, thx: true });
  const [pre, setPre] = useState(() => saved?.pre || read(KEYS.holiday) || START_PRE);
  const [catalog, setCatalog] = useState(() => read(KEYS.catalog) || DEFAULT_CATALOG);
  const [sales, setSales] = useState(() => saved?.sales || START_SALES);
  const [notes, setNotes] = useState(() => saved?.notes || START_NOTES);
  const [chats, setChats] = useState(() => saved?.chats || []);
  const [showNew, setShowNew] = useState(false);
  const [showAuto, setShowAuto] = useState(false);
  const [showBell, setShowBell] = useState(false);
  const [palette, setPalette] = useState(false);
  const [composeFor, setComposeFor] = useState(null);
  const [open, setOpenRaw] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const [toast, setToastRaw] = useState(null);
  const [flash, setFlash] = useState(null);
  const [taking, setTaking] = useState(() => (read(KEYS.menu) || {}).taking !== false);
  const [paused, setPaused] = useState(() => saved?.paused || {});
  const [more, setMore] = useState(false);

  // What the public site is allowed to see: prices, slots and how many of each pie are already spoken for.
  // Customer orders never go in here.
  const pub = useMemo(() => withSold(pre, orders), [pre, orders]);

  // Save every change and share it with the site and other devices. Skip the first render so a
  // fresh device never overwrites the shared order book with the starting sample data.
  const booted = useRef(false);
  useEffect(() => { if (booted.current) write(KEYS.studio, { orders, auto, paused, pre, sales, notes, chats }); }, [orders, auto, paused, pre, sales, notes, chats]);
  useEffect(() => { if (booted.current) write(KEYS.catalog, catalog); }, [catalog]);
  useEffect(() => { if (booted.current) write(KEYS.holiday, pub); }, [pub]);
  useEffect(() => { if (booted.current) write(KEYS.menu, { paused, taking }); }, [paused, taking]);
  useEffect(() => {
    // Give the site its starting menu and pickup slots if nothing was shared yet.
    if (read(KEYS.catalog) === null) write(KEYS.catalog, catalog);
    if (read(KEYS.holiday) === null) write(KEYS.holiday, pub);
    if (read(KEYS.menu) === null) write(KEYS.menu, { paused, taking });
    booted.current = true;
  }, []);
  // Changes made on another device (or another tab) flow back in here.
  useEffect(() => subscribe((k, remote) => {
    if (!remote) return;
    if (k === KEYS.studio) {
      const s = read(KEYS.studio); if (!s) return;
      if (s.orders) setOrders(s.orders); if (s.auto) setAuto(s.auto); if (s.paused) setPaused(s.paused); if (s.pre) setPre(s.pre);
      if (s.sales) setSales(s.sales); if (s.notes) setNotes(s.notes); if (s.chats) setChats(s.chats);
    }
    if (k === KEYS.catalog) { const c = read(KEYS.catalog); if (c) setCatalog(c); }
    if (k === KEYS.menu) { const m = read(KEYS.menu); if (m) setTaking(m.taking !== false); }
  }), []);

  const setToast = (t) => setToastRaw(t ? (typeof t === 'string' ? { msg: t, id: Date.now() } : { ...t, id: Date.now() }) : null);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToastRaw(null), toast.undo || toast.act ? 5200 : 2800); return () => clearTimeout(t); }, [toast]);
  const setOpen = (id) => { if (id === null) { if (!open) return; setLeaving(true); setTimeout(() => { setOpenRaw(null); setLeaving(false); setComposeFor(null); }, reduced() ? 0 : 220); } else { setLeaving(false); setOpenRaw(id); } };
  const note = (text, page, id) => setNotes((ns) => [{ id: 'n' + Date.now() + Math.random(), text, page, oid: id, at: 'Just now', unread: true }, ...ns].slice(0, 30));

  /* Pre-orders, weekly form orders and chat messages from the public site land here. */
  useEffect(() => {
    const pull = () => {
      const inc = drain();
      if (!inc.length) return;
      inc.forEach((x) => {
        if (x.type === 'preorder') {
          const id = Date.now() + Math.floor(Math.random() * 1000);
          const weekly = x.kind === 'weekly';
          const o = {
            id, kind: x.kind, status: weekly ? 'request' : 'baking', via: weekly ? 'Weekly form' : 'Site', received: 'Just now', name: x.name, phone: x.phone || 'No phone', email: x.email || '',
            m: x.m, d: x.d, loc: x.loc, time: x.from, to: x.to || '', slot: x.slot, lines: x.lines, item: itemText(x.lines), total: x.total, paid: !!x.paid,
            how: 'Pickup, ' + LOCATIONS[x.loc].name, inside: `${LOCATIONS[x.loc].name}, ${x.to ? x.from + ' to ' + x.to : x.from}`, note: x.note || '', mail: [],
            log: [[weekly ? 'Sent on the weekly order form' : `Ordered on the site${x.paid ? ', paid by card' : ', pays at pickup'}`, `Dec ${TODAY.d}`]]
          };
          setOrders((all) => [...all, o]);
          note(`${weekly ? 'Weekly order' : 'Pre-order'} from ${x.name}, ${cents(x.total)}`, weekly ? 'requests' : 'orders', id);
          setToast({ msg: `${weekly ? 'Weekly order' : 'Pre-order'} from ${first(x.name)}, ${cents(x.total)} for ${dayLabel(x.m, x.d)} at ${LOCATIONS[x.loc].name}.`, act: ['Open', () => setOpen(id)] });
        } else if (x.type === 'chat') {
          const msg = { id: x.uid, ts: x.at, ch: 'chat', dir: 'in', unread: true, at: new Date(x.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(' ', '').toLowerCase(), st: 'New', body: x.body };
          setChats((cs) => (cs.some((c) => c.id === x.sid) ? cs.map((c) => (c.id === x.sid ? { ...c, name: x.name || c.name, contact: x.contact || c.contact, msgs: [...c.msgs, msg] } : c)) : [...cs, { id: x.sid, name: x.name, contact: x.contact, msgs: [msg] }]));
          note(`${x.name || 'Someone'} sent a chat from the website`, 'inbox');
          setToast({ msg: `${first(x.name || 'Visitor')} on the website: "${x.body.slice(0, 48)}${x.body.length > 48 ? '...' : ''}"`, act: ['Reply', () => go('inbox')] });
        }
      });
    };
    pull();
    return subscribe((k) => { if (!k || k === KEYS.incoming) pull(); });
  }, []);

  useEffect(() => {
    const k = (e) => {
      const typing = /input|textarea|select/i.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setPalette((p) => !p); return; }
      if (e.key === 'Escape') { setShowBell(false); setMore(false); return; }
      if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === '/') { e.preventDefault(); setPalette(true); }
      if (e.key === 'n') { e.preventDefault(); setShowNew(true); }
    };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);

  const update = (id, patch) => setOrders((all) => all.map((o) => (o.id === id ? { ...o, ...(typeof patch === 'function' ? patch(o) : patch) } : o)));
  const addMail = (id, m, extra = {}) => update(id, (o) => ({ mail: [...(o.mail || []), { id: 'm' + Date.now() + Math.random(), ts: Date.now(), ch: 'email', at: nowLabel(), dir: 'out', st: 'Delivered', ...m }], ...(typeof extra === 'function' ? extra(o) : extra) }));
  const logIt = (o, t) => ({ log: [...(o.log || []), [t, `Dec ${TODAY.d}`]] });
  const post = async (o, subj, body) => {
    if (!MAIL_LIVE) return true;
    try { const r = await fetch('/api/send-order-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ orderId: o.id, to: o.email, subject: subj, text: body }) }); if (!r.ok) setToast((await r.json()).error || 'Email did not send.'); return r.ok; } catch (e) { return false; }
  };
  const pulse = (id) => { setFlash(id); setTimeout(() => setFlash((f) => (f === id ? null : f)), 1400); };
  const mail = async (o, k, subj, body) => {
    if (!body.trim()) { setToast('Write a message first.'); return; }
    const ok = await post(o, subj, body);
    const m = { k, subj: subj.trim() || TPL[k][1](o), body: body.trim(), st: ok ? 'Delivered' : 'Failed' };
    const F = first(o.name);
    if (k === 'confirm' && o.status === 'request') { addMail(o.id, m, (x) => ({ status: 'baking', rv: 'ok', ...logIt(x, 'Confirmed by email') })); pulse(o.id); setToast(`${F}'s order is confirmed and on the bake list.`); return; }
    if (k === 'decline') { addMail(o.id, m, (x) => ({ status: 'done', declined: true, ...logIt(x, 'Could not fill this order') })); setToast(`${F} got a kind note. Order closed.`); return; }
    if ((k === 'ask' || k === 'change') && o.status === 'request') {
      addMail(o.id, m, { rv: 'asked' }); setToast(`Sent to ${o.email}. You'll see the reply here.`);
      setTimeout(() => update(o.id, (x) => (x.rv !== 'asked' ? {} : { rv: 'replied', mail: [...x.mail.map((y, i) => (i === x.mail.length - 1 ? { ...y, st: 'Replied' } : y)), { id: 'r' + Date.now(), ts: Date.now(), ch: 'email', dir: 'in', unread: true, subj: 'Re: ' + m.subj, at: nowLabel(), st: 'New', body: SIM_REPLY(x) }] })), 6000);
      setTimeout(() => { note(`${F} replied to your question`, 'inbox', o.id); setToast({ msg: `${F} replied.`, act: ['Read it', () => setOpen(o.id)] }); }, 6050);
      return;
    }
    addMail(o.id, m); setToast(`Email sent to ${o.email}.`);
  };
  const advance = (o) => {
    const prev = orders.find((x) => x.id === o.id) || o;
    const nx = FLOW[FLOW.indexOf(o.status) + 1], F = first(o.name);
    if (!nx) return;
    if (nx === 'baking') { update(o.id, (x) => logIt(x, 'Confirmed')); if (auto.conf) addMail(o.id, { auto: true, subj: TPL.confirm[1](o), body: TPL.confirm[2](o) }, (x) => logIt(x, 'Confirmation email sent')); }
    if (nx === 'ready') { update(o.id, { stage: 'boxed' }); if (auto.ready) addMail(o.id, { auto: true, subj: TPL.ready[1](o), body: TPL.ready[2](o) }, (x) => logIt(x, 'Ready email sent')); }
    if (nx === 'done') update(o.id, (x) => ({ paid: true, ...logIt(x, x.paid ? 'Picked up' : `Picked up, paid ${cents(x.total)} at pickup`) }));
    update(o.id, { status: nx });
    pulse(o.id);
    const msg = nx === 'baking' ? `${F}'s order is confirmed.${auto.conf ? ' Confirmation email sent.' : ''}` : nx === 'ready' ? `${F}'s order is boxed and ready.${auto.ready ? ' Email sent.' : ''}` : `${F}: picked up.${o.paid ? '' : ` ${cents(o.total)} collected.`}${auto.thx ? ' Thank you note goes out tomorrow.' : ''}`;
    setToast({ msg, undo: () => { setOrders((all) => all.map((x) => (x.id === o.id ? prev : x))); setToast('Undone.'); } });
  };
  const soon = () => setToast('That part is next on the build list.');
  const requests = orders.filter((o) => o.status === 'request');
  const unread = orders.reduce((a, o) => a + (o.mail || []).filter((m) => m.dir === 'in' && m.unread).length, 0) + chats.reduce((a, c) => a + c.msgs.filter((m) => m.dir === 'in' && m.unread).length, 0);
  const bellCount = notes.filter((n) => n.unread).length;
  const current = open ? orders.find((o) => o.id === open) : null;
  const addOrder = (o) => { const id = Date.now(); setOrders((all) => [...all, { id, mail: [], log: [[`Added by hand (${o.via})`, `Dec ${TODAY.d}`]], ...o }]); setToast(`${first(o.name)}'s order is in.`); setOpen(id); };
  const ctx = { orders, update, advance, setOpen, setToast, soon, go, paused, setPaused, mail, auto, setAuto, setShowAuto, composeFor, setComposeFor, setShowNew, pre, setPre, catalog, setCatalog, sales, setSales, flash, taking, setTaking, chats, setChats };
  const group = groupOf(tab);
  const parts = (NAV.find((n) => n[0] === group) || [])[2];

  /* Sliding underline under the active tab. */
  const navRef = useRef(null);
  const [ind, setInd] = useState({ l: 0, w: 0, on: false });
  useLayoutEffect(() => {
    const place = () => { const el = navRef.current && navRef.current.querySelector('[aria-current="page"]'); if (el) setInd({ l: el.offsetLeft, w: el.offsetWidth, on: true }); else setInd((i) => ({ ...i, on: false })); };
    place(); window.addEventListener('resize', place); return () => window.removeEventListener('resize', place);
  }, [group, requests.length, unread]);

  const nextSlot = orders.filter((o) => o.status !== 'done' && !o.declined && !isPast(o)).sort((a, b) => sortKey(a) - sortKey(b) || String(a.time).localeCompare(String(b.time)))[0];
  return (
    <div className="fd">
      <header className="fd-band">
        <div className="fd-wrap">
          <div className="fd-top">
            <a href="/" className="fd-brand" aria-label="Sweet Revenge Studio, open the website">
              <img className="fd-slice" src="/images/logo-badge.webp" width="46" height="46" alt="" />
              <span className="fd-brandtext">
                <span className="fd-wordline"><span className="fd-word">SWEET REVENGE</span></span>
                <span className="fd-status fd-desk"><i className={nextSlot ? 'on' : ''} aria-hidden="true"></i>{nextSlot ? `Next pickup ${dayLabel(nextSlot.m, nextSlot.d)}, ${LOCATIONS[nextSlot.loc].name}` : 'No pickups scheduled'}<span className="fd-dot">·</span>Honolulu</span>
              </span>
            </a>
            <div className="fd-tools">
              <button type="button" className="fd-searchbtn" onClick={() => setPalette(true)} aria-label="Search, or press Command K"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg><span>Search</span><kbd>⌘K</kbd></button>
              <div style={{ position: 'relative' }}>
                <button type="button" className="fd-iconbtn" aria-label={`Notifications, ${bellCount} new`} aria-expanded={showBell} onClick={() => setShowBell(!showBell)}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 16V11a6 6 0 0112 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 004 0" /></svg>
                  {bellCount > 0 && <span className="fd-bdot">{bellCount}</span>}
                </button>
                {showBell && <Bell notes={notes} setNotes={setNotes} go={go} setOpen={setOpen} close={() => setShowBell(false)} />}
              </div>
              <button type="button" className="fd-iconbtn fd-desk" aria-label="Settings" aria-current={tab === 'settings' ? 'page' : undefined} onClick={() => go('settings')}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" /></svg>
              </button>
              <button type="button" role="switch" aria-checked={taking} onClick={() => { setTaking(!taking); setToast(taking ? 'Pre-orders paused. The site now says pre-orders are closed.' : 'Taking pre-orders again.'); }} className="fd-switch">
                <span className="track" style={{ background: taking ? '#2E7D4F' : '#D6CBBB' }}><span className="knob" style={{ left: taking ? 19 : 3 }} /></span>
                <span className="lbl">{taking ? 'Taking pre-orders' : 'Pre-orders paused'}</span>
              </button>
              <a href="/" target="_blank" rel="noreferrer" className="fd-link fd-desk">View site</a>
            </div>
          </div>
          <nav className="fd-tabs" aria-label="Sections" ref={navRef}>
            {NAV.map(([k, label, ps]) => (
              <button key={k} type="button" className="fd-tab" aria-current={group === k ? 'page' : undefined} onClick={() => go(ps ? (ps.some((p) => p[0] === tab) ? tab : ps[0][0]) : k)}>
                {label}
                {k === 'orders-g' && requests.length > 0 && <span className="fd-badge">{requests.length}</span>}
                {k === 'inbox' && unread > 0 && <span className="fd-badge">{unread}</span>}
              </button>
            ))}
            <span className="fd-ind" style={{ transform: `translateX(${ind.l}px)`, width: ind.w, opacity: ind.on ? 1 : 0 }} aria-hidden="true" />
          </nav>
        </div>
      </header>

      <nav className="fd-mnav" aria-label="Sections">
        {MOB.map(([k, label, icon]) => {
          const on = group === k && !more;
          const ps = (NAV.find((n) => n[0] === k) || [])[2];
          const badge = k === 'inbox' ? unread : k === 'orders-g' ? requests.length : 0;
          return (
            <button key={k} type="button" aria-current={on ? 'page' : undefined} onClick={() => { setMore(false); go(ps ? (ps.some((p) => p[0] === tab) ? tab : ps[0][0]) : k); }}>
              <span className="ic">{icon}{badge > 0 && <i>{badge}</i>}</span>{label}
            </button>
          );
        })}
        <button type="button" aria-expanded={more} aria-current={(!MOB.some((m) => m[0] === group) || more) ? 'page' : undefined} onClick={() => setMore(!more)}>
          <span className="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="5" cy="12" r="1.6" /><circle cx="12" cy="12" r="1.6" /><circle cx="19" cy="12" r="1.6" /></svg></span>More
        </button>
      </nav>
      {more && (
        <div className="fd-msheet-bg" onClick={() => setMore(false)}>
          <div className="fd-msheet" role="dialog" aria-label="More sections" onClick={(e) => e.stopPropagation()}>
            <span className="grab" aria-hidden="true" />
            {NAV.filter((n) => !MOB.some((m) => m[0] === n[0])).concat([['settings', 'Settings']]).map(([k, label, ps]) => (
              <button key={k} type="button" aria-current={group === k ? 'page' : undefined} onClick={() => { setMore(false); go(ps ? ps[0][0] : k); }}>
                <b>{label}</b>{ps && <small>{ps.map((x) => x[1]).join(', ')}</small>}
              </button>
            ))}
            <a href="/" target="_blank" rel="noreferrer" onClick={() => setMore(false)}><b>View your website</b><small>Opens in a new tab</small></a>
          </div>
        </div>
      )}

      <main className="fd-wrap fd-main">
        {parts && (
          <div className="fd-parts" role="tablist" aria-label="Section pages">
            {parts.map(([k, l]) => <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => go(k)}>{l}{k === 'requests' && requests.length > 0 && <span className="fd-badge sm">{requests.length}</span>}</button>)}
          </div>
        )}
        <div key={tab} className="fd-page">
          {tab === 'week' && <Week {...ctx} />}
          {tab === 'inbox' && <Inbox {...ctx} />}
          {tab === 'requests' && <Requests {...ctx} />}
          {tab === 'calendar' && <Calendar {...ctx} />}
          {tab === 'orders' && <AllOrders {...ctx} />}
          {tab === 'board' && <Board {...ctx} />}
          {tab === 'bake' && <BakePlan {...ctx} />}
          {tab === 'register' && <Register {...ctx} />}
          {tab === 'pickups' && <Pickups {...ctx} />}
          {tab === 'catalog' && <Catalog {...ctx} />}
          {tab === 'payments' && <Payments {...ctx} />}
          {tab === 'customers' && <Customers {...ctx} />}
          {tab === 'reviews' && <Reviews {...ctx} />}
          {tab === 'campaigns' && <Campaigns {...ctx} />}
          {tab === 'seo' && <Google {...ctx} />}
          {tab === 'money' && <Money {...ctx} />}
          {tab === 'holiday' && <Holiday {...ctx} />}
          {tab === 'site' && <Website {...ctx} />}
          {tab === 'settings' && <Settings {...ctx} />}
        </div>
        <footer className="fd-foot">
          <span>Sample orders for this demo, not real customers. {syncLive() ? 'Changes sync live between the website and every device you sign in on.' : 'Your changes are saved in this browser.'} Press <kbd>⌘K</kbd> to search, <kbd>N</kbd> for a new order.</span>
          <button type="button" className="fd-linkbtn" onClick={() => { resetAll(); setOrders(seed()); setPre(START_PRE); setCatalog(DEFAULT_CATALOG); setSales(START_SALES); setNotes(START_NOTES); setChats([]); setToast('Demo reset.'); }}>Reset demo</button>
        </footer>
      </main>

      {current && <Drawer key={current.id} o={current} leaving={leaving} {...ctx} />}
      {showNew && <NewOrder pre={pre} close={() => setShowNew(false)} add={(o) => { addOrder(o); setShowNew(false); }} />}
      {showAuto && <AutoModal auto={auto} setAuto={setAuto} close={() => setShowAuto(false)} />}
      {palette && <Palette close={() => setPalette(false)} orders={orders} go={go} setOpen={setOpen} setShowNew={setShowNew} setShowAuto={setShowAuto} />}
      {toast && (
        <div className="fd-toast" role="status" key={toast.id}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
          <span>{toast.msg}</span>
          {toast.undo && <button type="button" onClick={() => { toast.undo(); }}>Undo</button>}
          {toast.act && <button type="button" onClick={() => { toast.act[1](); setToastRaw(null); }}>{toast.act[0]}</button>}
          <i className="bar" style={{ animationDuration: toast.undo || toast.act ? '5.2s' : '2.8s' }} />
        </div>
      )}
    </div>
  );
}

/* ---------- Notifications ---------- */
/* ---------- Notifications ---------- */
const START_NOTES = [
  { id: 'n1', text: 'Ben replied to your question', page: 'inbox', oid: 9, at: '2h ago', unread: true },
  { id: 'n2', text: 'New weekly order from Tina Fujimoto', page: 'requests', oid: 10, at: '3h ago', unread: true },
  { id: 'n3', text: 'Pumpkin Pie (9") is almost sold out for the holidays', page: 'holiday', at: 'Yesterday', unread: false },
  { id: 'n4', text: 'Payout for last week is on its way', page: 'payments', at: '2 days ago', unread: false }
];
const START_SALES = [
  { id: 's1', m: 12, day: 9, at: '4:52 PM', items: [['Chicken Pot Pie', 2], ['Quiche', 1]], total: 45, method: 'card', kind: 'Register' },
  { id: 's2', m: 12, day: 9, at: '5:30 PM', items: [['Custard Pie, 5"', 1]], total: 14, method: 'cash', kind: 'Register' },
  { id: 's3', m: 12, day: 2, at: '5:05 PM', items: [['Mochi box', 1], ['Lilikoi Chiffon Pie, 5"', 2]], total: 44, method: 'card', kind: 'Register' },
  { id: 's4', m: 12, day: 2, at: '6:12 PM', items: [['Japanese Chicken Curry Pie', 2]], total: 30, method: 'cash', kind: 'Register' }
];

function Bell({ notes, setNotes, go, setOpen, close }) {
  const ref = useRef(null);
  useEffect(() => { const f = (e) => { if (ref.current && !ref.current.contains(e.target) && !e.target.closest('[aria-label^="Notifications"]')) close(); }; document.addEventListener('mousedown', f); return () => document.removeEventListener('mousedown', f); }, []);
  return (
    <div className="fd-pop" ref={ref} role="dialog" aria-label="Notifications">
      <div className="fd-pophead"><b>Notifications</b><button type="button" className="fd-linkbtn" onClick={() => setNotes(notes.map((n) => ({ ...n, unread: false })))}>Mark all read</button></div>
      {notes.length === 0 && <p className="fd-note" style={{ padding: '0 14px 12px' }}>You're all caught up.</p>}
      {notes.slice(0, 8).map((n) => (
        <button key={n.id} type="button" className={'fd-nrow' + (n.unread ? ' new' : '')} onClick={() => { setNotes(notes.map((x) => (x.id === n.id ? { ...x, unread: false } : x))); close(); go(n.page); if (n.oid) setTimeout(() => setOpen(n.oid), 60); }}>
          <i aria-hidden="true" /><span>{n.text}<small>{n.at}</small></span>
        </button>
      ))}
    </div>
  );
}

/* ---------- Command palette (Command K) ---------- */
function Palette({ close: onClose, orders, go, setOpen, setShowNew, setShowAuto }) {
  const [out, close] = useExit(onClose);
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const ql = q.trim().toLowerCase();
  const acts = [['New order', () => setShowNew(true), 'N'], ['Ring up a sale', () => go('register')], ['Automatic messages', () => { go('week'); setShowAuto(true); }], ['New campaign', () => go('campaigns')], ['Print bake sheet', () => { go('bake'); setTimeout(() => window.print(), 400); }]];
  const res = [
    ...acts.filter(([l]) => !ql || l.toLowerCase().includes(ql)).map(([l, f, k]) => ({ g: 'Do', l, k, f })),
    ...PAGES.filter(([, l]) => !ql || l.toLowerCase().includes(ql)).map(([k, l]) => ({ g: 'Go to', l, f: () => go(k) })),
    ...(ql ? orders.filter((o) => (o.name + ' ' + o.item + ' ' + o.phone).toLowerCase().includes(ql)).slice(0, 6).map((o) => ({ g: 'Orders', l: `${o.name}, ${o.item.split(',')[0]}`, k: shortDate(o), f: () => setOpen(o.id) })) : [])
  ].slice(0, 12);
  useEffect(() => setI(0), [q]);
  const run = (r) => { onClose(); setTimeout(r.f, 10); };
  return (
    <div className={'fd-overlay center top' + (out ? ' out' : '')} onClick={close}>
      <div className="fd-pal" role="dialog" aria-modal="true" aria-label="Search" onClick={(e) => e.stopPropagation()}>
        <div className="fd-palin">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
          <input autoFocus placeholder="Search orders, customers, pages" value={q} onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setI(Math.min(res.length - 1, i + 1)); } if (e.key === 'ArrowUp') { e.preventDefault(); setI(Math.max(0, i - 1)); } if (e.key === 'Enter' && res[i]) run(res[i]); }} />
          <kbd>Esc</kbd>
        </div>
        <ul className="fd-palres" role="listbox">
          {res.map((r, n) => (
            <li key={r.g + r.l} role="option" aria-selected={n === i} onMouseEnter={() => setI(n)} onClick={() => run(r)}>
              {(n === 0 || res[n - 1].g !== r.g) && <em>{r.g}</em>}
              <span>{r.l}</span>{r.k && <kbd>{r.k}</kbd>}
            </li>
          ))}
          {res.length === 0 && <li className="none">Nothing matches "{q}".</li>}
        </ul>
        <p className="fd-palfoot"><kbd>↑</kbd><kbd>↓</kbd> to move, <kbd>Enter</kbd> to open</p>
      </div>
    </div>
  );
}

/* ---------- This week: pickups, grouped by day and place ---------- */
const slotKey = (o) => `${o.m}-${o.d}-${o.loc}`;
const byPickup = (a, b) => sortKey(a) - sortKey(b) || String(a.loc).localeCompare(b.loc);
function groupSlots(list) {
  const g = {};
  list.forEach((o) => { (g[slotKey(o)] = g[slotKey(o)] || { key: slotKey(o), m: o.m, d: o.d, loc: o.loc, time: o.time, to: o.to, orders: [] }).orders.push(o); });
  return Object.values(g).sort((a, b) => sortKey(a) - sortKey(b) || a.loc.localeCompare(b.loc));
}
const piecesOf = (list) => list.reduce((a, o) => a + pieCount(o), 0);

function Week({ orders, pre, advance, setOpen, setToast, go, setShowAuto, setComposeFor, setShowNew, flash }) {
  const [filter, setFilter] = useState(null);
  const live = orders.filter((o) => !o.declined);
  const upcoming = live.filter((o) => o.status !== 'done' && !isPast(o));
  const slots = groupSlots(live.filter((o) => !isPast(o) || o.status !== 'done'));
  const shown = slots.filter((s) => s.orders.some((o) => o.status !== 'done') || sortKey(s) >= sortKey(TODAY));
  const requests = live.filter((o) => o.status === 'request' && o.rv !== 'asked');
  const waiting = live.filter((o) => o.status === 'request' && o.rv === 'asked');
  const unpaid = upcoming.filter((o) => !o.paid && o.status !== 'request');
  const steps = FLOW.map((k) => ({ k, n: live.filter((o) => o.status === k && (k === 'request' || k === 'done' ? true : !isPast(o) || true) && (k !== 'done' || !isPast(o))).length }));
  const nearCap = (pre.items || []).filter((it) => it.on && it.cap && it.sold >= it.cap * 0.8);
  const needCount = requests.length + waiting.length + nearCap.length;
  const pies = piecesOf(upcoming);

  return (
    <div className="fd-fade">
      <div className="fd-head">
        <div>
          <h1 className="fd-h1">Upcoming pickups</h1>
          <p className="fd-sub">{upcoming.length} order{upcoming.length === 1 ? '' : 's'}, {pies} pie{pies === 1 ? '' : 's'} to hand over across {shown.filter((s) => s.orders.some((o) => o.status !== 'done')).length} pickups. Today is {dayLabel(TODAY.m, TODAY.d, true)}.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" className="fd-btn primary" onClick={() => setShowNew(true)}>New order</button>
          <button type="button" className="fd-btn" onClick={() => setShowAuto(true)}>Automatic messages</button>
        </div>
      </div>

      <div className="fd-steps">
        {steps.map(({ k, n }) => (
          <button key={k} type="button" className="fd-step" aria-pressed={filter === k} onClick={() => setFilter(filter === k ? null : k)}>
            <span className="fd-serif n" style={{ color: n ? ST[k].color : '#C0A9A4' }}><Num v={n} /></span>
            <b>{ST[k].label}</b>
            <span>{ST[k].hint}</span>
          </button>
        ))}
      </div>
      <p className="fd-note">Every order moves left to right. Tap a step to see only those orders.</p>

      <div className="fd-board">
        <div className="fd-days">
          {shown.length === 0 && <section className="fd-day"><p style={{ margin: 0, fontSize: 15, color: '#6A3A31' }}>No pickups coming up. New orders from the site show here.</p></section>}
          {shown.map((s) => {
            const list = s.orders.sort((a, b) => String(a.name).localeCompare(b.name));
            const isToday = s.m === TODAY.m && s.d === TODAY.d;
            const sl = (pre.slots || []).find((x) => x.m === s.m && x.d === s.d && x.loc === s.loc);
            const n = piecesOf(list.filter((o) => o.status !== 'done'));
            return (
              <section key={s.key} className={'fd-day' + (isToday ? ' today' : '')}>
                <h2 className="fd-serif fd-dayh"><span className="fd-dow">{isToday ? 'Today' : dayLabel(s.m, s.d, true).split(', ')[0]}</span>{dayLabel(s.m, s.d, true).split(', ')[1]}</h2>
                <p style={{ margin: '2px 0 0', fontSize: 13, color: '#6A3A31' }}>{LOCATIONS[s.loc].long} · {slotWindow(sl || { from: s.time, to: s.to })}</p>
                <div className="fd-cap"><span><b>{list.length}</b> order{list.length === 1 ? '' : 's'}</span><span className="muted">{n} pie{n === 1 ? '' : 's'} to hand over</span></div>
                {list.map((o) => (
                  <button key={o.id} type="button" className={'fd-card' + (o.status === 'request' ? ' attn' : '') + (flash === o.id ? ' flash' : '')} style={{ opacity: filter && filter !== o.status ? 0.3 : 1 }} onClick={() => setOpen(o.id)}>
                    <span className="fd-card-top"><span className="fd-serif" style={{ fontSize: 18 }}>{o.name}</span><b className="fd-serif" style={{ fontSize: 18, fontWeight: 400 }}>{money(o.total)}</b></span>
                    <span className="fd-card-item">{o.item}</span>
                    <Bars status={o.status} />
                    <span style={{ fontSize: 13, fontWeight: 600, color: ST[o.status].color }}>{ST[o.status].label}</span>
                    <span className="fd-card-how">{o.paid ? 'Paid' : `${money(o.total)} due at pickup`}{o.kind === 'weekly' ? ' · Weekly form' : ''}</span>
                  </button>
                ))}
              </section>
            );
          })}
        </div>

        <aside className="fd-panel" aria-label="Needs you">
          <h2 className="fd-serif" style={{ margin: 0, fontSize: 25 }}>Needs you <span style={{ fontFamily: "'Lato', sans-serif", fontSize: 13, color: '#6A3A31' }}>{needCount} thing{needCount === 1 ? '' : 's'}</span></h2>
          {requests.length > 0 && (
            <div className="fd-group">
              <h3 style={{ color: '#B30E14' }}>Confirm these</h3>
              {requests.map((o) => (
                <div className="fd-row" key={o.id}>
                  <span style={{ minWidth: 0 }}><b>{first(o.name)} {o.rv === 'replied' && <span className="fd-new">Replied</span>}</b><small>{o.item.length > 40 ? o.item.slice(0, 38) + '...' : o.item}. {dayLabel(o.m, o.d)}, {LOCATIONS[o.loc].name}</small></span>
                  <button type="button" className="fd-btn sm primary" onClick={() => setOpen(o.id)}>{o.rv === 'replied' ? 'Read reply' : 'Open'}</button>
                </div>
              ))}
            </div>
          )}
          {waiting.length > 0 && (
            <div className="fd-group">
              <h3 style={{ color: '#5C3129' }}>Waiting on their reply</h3>
              {waiting.map((o) => (
                <div className="fd-row" key={o.id}>
                  <span style={{ minWidth: 0 }}><b>{first(o.name)}</b><small>You asked a question. Confirm when they answer.</small></span>
                  <button type="button" className="fd-btn sm" onClick={() => setOpen(o.id)}>Open</button>
                </div>
              ))}
            </div>
          )}
          {nearCap.length > 0 && (
            <div className="fd-group">
              <h3 style={{ color: '#B7791F' }}>Almost sold out</h3>
              {nearCap.map((it) => (
                <div className="fd-row" key={it.id}>
                  <span style={{ minWidth: 0 }}><b>{it.n}</b><small>{it.sold} of {it.cap} spoken for ({it.menu})</small></span>
                  <button type="button" className="fd-btn sm gold" onClick={() => go('holiday')}>Menus</button>
                </div>
              ))}
            </div>
          )}
          {unpaid.length > 0 && (
            <div className="fd-group">
              <h3 style={{ color: '#2E7D4F' }}>To collect at pickup</h3>
              <div className="fd-row"><span style={{ minWidth: 0 }}><b>{unpaid.length} order{unpaid.length === 1 ? '' : 's'}</b><small>{cents(unpaid.reduce((a, o) => a + o.total, 0))} still to collect</small></span><button type="button" className="fd-btn sm green" onClick={() => go('pickups')}>Pickups</button></div>
            </div>
          )}
          {needCount === 0 && <p style={{ fontSize: 14, color: '#6A3A31' }}>All caught up.</p>}
          <button type="button" className="fd-more" onClick={() => go('bake')}>Open the bake list ›</button>
          <button type="button" className="fd-more" onClick={() => go('customers')}>Thank your regulars ›</button>
        </aside>
      </div>
    </div>
  );
}

/* ---------- New orders (weekly form orders that need a yes) ---------- */
function Requests({ orders, update, setToast, mail, setOpen, setComposeFor, advance }) {
  const [sent, setSent] = useState({});
  const list = orders.filter((o) => (o.status === 'request' && !o.declined) || sent[o.id]);
  return (
    <div className="fd-fade">
      <div className="fd-head">
        <div>
          <h1 className="fd-h1">New orders</h1>
          <p className="fd-sub">From the weekly order form on your site. Check the pickup, then confirm. Online pre-orders go straight to the bake list.</p>
        </div>
      </div>
      {list.length === 0 && <div className="fd-empty"><p className="fd-serif" style={{ fontSize: 26, margin: 0 }}>All caught up.</p><p style={{ margin: '6px 0 0', color: '#6A3A31' }}>New weekly orders land here.</p></div>}
      <div style={{ display: 'grid', gap: 14, marginTop: 24 }}>
        {list.map((o) => {
          const done = sent[o.id];
          return (
            <article key={o.id} className="fd-req">
              <div style={{ flex: '1 1 340px', minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'baseline' }}>
                  <h2 className="fd-serif" style={{ margin: 0, fontSize: 28 }}>{o.name} <span style={{ color: '#B30E14', fontStyle: 'italic' }}>{money(o.total)}</span></h2>
                  <span style={{ fontSize: 13, color: '#6A3A31' }}>{o.received}</span>
                </div>
                <dl className="fd-facts">
                  <div><dt>Pickup</dt><dd>{dayLabel(o.m, o.d, true)}</dd></div>
                  <div><dt>Where</dt><dd>{LOCATIONS[o.loc].long}, {o.to ? `${o.time} to ${o.to}` : o.time}</dd></div>
                  <div><dt>Pies</dt><dd>{o.item}</dd></div>
                  <div><dt>Phone</dt><dd>{o.phone}</dd></div>
                  <div><dt>Payment</dt><dd>{o.paid ? 'Paid' : 'Pays at pickup'}</dd></div>
                </dl>
                {o.note && <p className="fd-quote">"{o.note}"</p>}
                {o.rv === 'replied' && o.mail?.length > 0 && <p className="fd-reply"><b>{first(o.name)} replied:</b> {o.mail[o.mail.length - 1].body.split('\n')[0]}</p>}
                {o.rv === 'asked' && <p className="fd-note">You asked {first(o.name)} a question. Waiting on the reply.</p>}
                {done ? (
                  <p className="fd-sent">Confirmed. {first(o.name)} got the pickup details and the order is on the bake list.</p>
                ) : (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center', marginTop: 16 }}>
                    <BusyButton className="fd-btn primary" busyText="Sending" onClick={() => { mail(o, 'confirm', TPL.confirm[1](o), TPL.confirm[2](o)); setSent({ ...sent, [o.id]: true }); }}>Confirm order</BusyButton>
                    <button type="button" className="fd-btn" onClick={() => { setOpen(o.id); setComposeFor({ id: o.id, k: 'ask' }); }}>{o.rv === 'replied' ? 'Reply' : 'Ask a question'}</button>
                    <button type="button" className="fd-btn" onClick={() => setOpen(o.id)}>Open</button>
                    <button type="button" className="fd-linkbtn" onClick={() => { setOpen(o.id); setComposeFor({ id: o.id, k: 'decline' }); }}>Can't fill it</button>
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Pickup calendar ---------- */
function Calendar({ orders, setOpen, pre, setToast, setShowNew }) {
  const MS = [11, 12, 1, 2];
  const MNAME = ['', 'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const [mi, setMi] = useState(1);
  const [sel, setSel] = useState(TODAY.d);
  const [hide, setHide] = useState({});
  const m = MS[mi], yr = m <= 6 ? 2027 : 2026, mdays = new Date(yr, m, 0).getDate();
  const offset = new Date(yr, m - 1, 1).getDay();
  const cells = Array.from({ length: Math.ceil((offset + mdays) / 7) * 7 }, (_, i) => i - offset + 1);
  const all = orders.filter((o) => o.m === m && !o.declined);
  const shown = all.filter((o) => !hide[o.status]);
  const total = all.reduce((a, o) => a + o.total, 0);
  const isPastDay = (d) => (yr === 2026 && (m < TODAY.m || (m === TODAY.m && d < TODAY.d)));
  const byDay = (d) => shown.filter((o) => o.d === d).sort(byPickup);
  const slotDays = (pre.slots || []).filter((s) => s.m === m && s.on);
  const slotCount = (d) => slotDays.filter((s) => s.d === d).length;
  const counts = Array.from({ length: mdays }, (_, i) => all.filter((o) => o.d === i + 1).length);
  const busiest = counts.indexOf(Math.max(...counts)) + 1;
  const go = (n) => { setMi(n); setSel(MS[n] === TODAY.m ? TODAY.d : 1); };
  const sd = new Date(yr, m - 1, sel);
  const selList = all.filter((o) => o.d === sel).sort(byPickup);
  const selSlots = groupSlots(selList);
  const selSlotsOpen = slotDays.filter((s) => s.d === sel);
  const selTotal = selList.reduce((a, o) => a + (o.total || 0), 0);

  return (
    <div className="fd-fade">
      <div className="fd-head">
        <div>
          <h1 className="fd-h1">{MNAME[m]} <span className="fd-calyr">{yr}</span></h1>
          <p className="fd-sub">Tap a day to see every pickup on it. A small tag marks the days your menu has pickup slots open.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          {(m !== TODAY.m) && <button type="button" className="fd-btn sm" onClick={() => go(1)}>Today</button>}
          <button type="button" className="fd-round" aria-label="Last month" disabled={mi === 0} style={{ opacity: mi === 0 ? 0.4 : 1 }} onClick={() => go(mi - 1)}>‹</button>
          <button type="button" className="fd-round" aria-label="Next month" disabled={mi === MS.length - 1} style={{ opacity: mi === MS.length - 1 ? 0.4 : 1 }} onClick={() => go(mi + 1)}>›</button>
        </div>
      </div>

      <div className="fd-tiles" key={'t' + m}>
        {[['#B30E14', 'Orders', <Num v={all.length} />, `${all.filter((o) => o.status === 'request').length} to confirm`], ['#2E7D4F', 'Sales', <Num v={total} f={money} />, 'Counted by pickup date'], ['#B7791F', 'Busiest day', counts[busiest - 1] ? `${MNAME[m].slice(0, 3)} ${busiest}` : 'None yet', counts[busiest - 1] ? `${counts[busiest - 1]} orders` : ''], ['#1D6E7A', 'Pies', <Num v={piecesOf(all)} />, 'To bake and hand out']].map(([c, t, v, s]) => (
          <div className="fd-tile" key={t}><span className="fd-dot" style={{ color: '#3B1A16' }}><i style={{ background: c }} />{t}</span><span className="fd-serif" style={{ fontSize: 32, lineHeight: 1.2 }}>{v}</span><small>{s}</small></div>
        ))}
      </div>

      <div className="fd-legend fd-legend-f" role="group" aria-label="Show on the calendar">
        {FLOW.map((k) => (
          <button key={k} type="button" aria-pressed={!hide[k]} onClick={() => setHide({ ...hide, [k]: !hide[k] })} style={{ '--c': ST[k].color }}>
            <i />{ST[k].label}<small>{all.filter((o) => o.status === k).length}</small>
          </button>
        ))}
      </div>

      <div className="fd-calwrap">
        <div className="fd-cal" key={'c' + m}>
          {DOW.map((d) => <div key={d} className="fd-cal-h">{d.slice(0, 3)}</div>)}
          {cells.map((d, i) => {
            if (!(d >= 1 && d <= mdays)) return <div key={i} className="fd-cal-c out" aria-hidden="true" />;
            const list = byDay(d), n = counts[d - 1], past = isPastDay(d), ns = slotCount(d);
            const today = m === TODAY.m && d === TODAY.d && yr === 2026;
            const sum = all.filter((o) => o.d === d).reduce((a, o) => a + (o.total || 0), 0);
            return (
              <div key={i} role="button" tabIndex={0} aria-pressed={sel === d} aria-label={`${MNAME[m]} ${d}, ${n} orders`}
                onClick={() => setSel(d)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(d); } }}
                className={'fd-cal-c' + (today ? ' today' : '') + (past ? ' past' : '') + (sel === d ? ' sel' : '')} style={{ animationDelay: `${Math.min(i, 34) * 12}ms` }}>
                <div className="fd-cal-top">
                  <span className="num">{d}</span>
                  {today && <span className="fd-todaypill">Today</span>}
                </div>
                {ns > 0 && <span className="fd-holtag" title={`${ns} pickup slot${ns > 1 ? 's' : ''} open`}>{ns}<span className="lbl"> pickup{ns > 1 ? 's' : ''}</span></span>}
                {list.slice(0, 3).map((o) => (
                  <button key={o.id} type="button" className={'fd-chip2' + (o.status === 'request' ? ' req' : '') + (o.status === 'done' ? ' dn' : '')} style={{ '--c': ST[o.status].color }} onClick={(e) => { e.stopPropagation(); setOpen(o.id); }} title={`${o.name}, ${o.item}`}>
                    <span className="av">{first(o.name)[0]}</span>
                    <span className="nt"><span className="nm">{first(o.name)}</span><span className="tm">{LOCATIONS[o.loc].name.split(' ')[0]}</span></span>
                  </button>
                ))}
                {list.length > 3 && <span className="fd-more2">+{list.length - 3} more</span>}
                {sum > 0 && <span className="fd-daysum">{money(sum)}</span>}
              </div>
            );
          })}
        </div>

        <aside className="fd-dayp" key={m + '-' + sel}>
          <p className="fd-dayp-k">{m === TODAY.m && sel === TODAY.d ? 'Today' : DOW[sd.getDay()]}</p>
          <h2 className="fd-serif">{MNAME[m]} {sel}</h2>
          <div className="fd-dayp-cap"><span><b>{selList.length}</b> order{selList.length === 1 ? '' : 's'}, {piecesOf(selList)} pies</span><span>{selTotal ? money(selTotal) : ''}</span></div>
          {selSlotsOpen.length > 0 && <p className="fd-note" style={{ margin: '8px 0 0' }}>Open to order: {selSlotsOpen.map((s) => `${LOCATIONS[s.loc].name} ${slotWindow(s)}`).join(', ')}.</p>}
          <div className="fd-dayp-list">
            {selList.length === 0 && <div className="fd-dayp-empty"><span className="fd-serif">Nothing to hand out</span><small>{isPastDay(sel) ? 'A quiet day.' : selSlotsOpen.length ? 'Orders will show here as they come in.' : 'No pickup slot on this day.'}</small></div>}
            {selSlots.map((s) => (
              <React.Fragment key={s.key}>
                <p className="fd-note" style={{ margin: '10px 0 2px', fontWeight: 700, color: '#5C3129' }}>{LOCATIONS[s.loc].name}, {s.to ? `${s.time} to ${s.to}` : s.time}</p>
                {s.orders.map((o) => (
                  <button key={o.id} type="button" className="fd-dcard" onClick={() => setOpen(o.id)} style={{ '--c': ST[o.status].color }}>
                    <span className="ph">{initials(o.name)}</span>
                    <span className="tx">
                      <span className="r1"><b>{o.name}</b><em>{o.paid ? 'Paid' : 'Due'}</em></span>
                      <small>{o.item}</small>
                      <span className="r2"><Dot status={o.status} /><b>{money(o.total)}</b></span>
                    </span>
                  </button>
                ))}
              </React.Fragment>
            ))}
          </div>
          {!isPastDay(sel) && <div className="fd-dayp-act"><button type="button" className="fd-btn sm primary" onClick={() => setShowNew(true)}>Add an order</button></div>}
        </aside>
      </div>
    </div>
  );
}

/* ---------- All orders ---------- */
function AllOrders({ orders, setOpen, setShowNew }) {
  const [view, setView] = useState('upcoming');
  const [q, setQ] = useState('');
  const [sort, setSort] = useState({ k: 'date', dir: 1 });
  const live = orders.filter((o) => !o.declined);
  const groups = {
    upcoming: live.filter((o) => !isPast(o) && o.status !== 'done'),
    request: live.filter((o) => o.status === 'request'),
    baking: live.filter((o) => o.status === 'baking'), ready: live.filter((o) => o.status === 'ready'),
    done: live.filter((o) => o.status === 'done')
  };
  const names = { upcoming: 'Upcoming', request: 'To confirm', baking: 'To bake', ready: 'Ready', done: 'Picked up' };
  let rows = groups[view].filter((o) => (o.name + o.item + o.inside + o.phone).toLowerCase().includes(q.toLowerCase()));
  const keyf = { date: (o) => sortKey(o) + (parseInt(o.time, 10) || 0) / 100, name: (o) => o.name, total: (o) => o.total, status: (o) => FLOW.indexOf(o.status) };
  rows = [...rows].sort((a, b) => (keyf[sort.k](a) > keyf[sort.k](b) ? 1 : -1) * sort.dir);
  const sum = rows.reduce((a, o) => a + o.total, 0);
  const paid = rows.filter((o) => o.paid).reduce((a, o) => a + o.total, 0);
  const th = (k, label, cls) => <th className={cls} onClick={() => setSort({ k, dir: sort.k === k ? -sort.dir : 1 })} aria-sort={sort.k === k ? (sort.dir > 0 ? 'ascending' : 'descending') : undefined}>{label}{sort.k === k ? (sort.dir > 0 ? ' ▲' : ' ▼') : ''}</th>;
  const download = () => {
    const head = ['Date', 'Time', 'Location', 'Customer', 'Status', 'Paid', 'Total', 'Phone', 'Email', 'Pies', 'Note'];
    const lines = rows.map((o) => [shortDate(o), o.time, LOCATIONS[o.loc].name, o.name, ST[o.status].label, o.paid ? 'Yes' : 'No', o.total, o.phone, o.email, o.item, o.note || ''].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(','));
    const url = URL.createObjectURL(new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' }));
    const a = document.createElement('a'); a.href = url; a.download = 'sweet-revenge-orders.csv'; a.click(); URL.revokeObjectURL(url);
  };
  return (
    <div className="fd-fade">
      <div className="fd-head">
        <div>
          <h1 className="fd-h1">All orders</h1>
          <p className="fd-sub">Every pre-order and weekly order, sheet style. Tap a header to sort, tap a row for details.</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input className="fd-search" placeholder="Search orders" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders" />
          <button type="button" className="fd-btn" onClick={download}>Download sheet</button>
          <button type="button" className="fd-btn primary" onClick={() => setShowNew(true)}>New order</button>
        </div>
      </div>
      <div className="fd-subtabs">
        {Object.keys(groups).map((k) => <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)}>{names[k]} <span>{groups[k].length}</span></button>)}
      </div>
      <div className="fd-tablewrap">
        <table className="fd-table">
          <thead><tr><th className="n">#</th>{th('date', 'Pickup')}<th>Where</th>{th('name', 'Customer')}{th('status', 'Status')}{th('total', 'Total', 'r')}<th>Payment</th><th>Phone</th><th>Pies</th><th>Came in by</th></tr></thead>
          <tbody>
            {rows.map((o, i) => (
              <tr key={o.id} onClick={() => setOpen(o.id)}>
                <td className="n">{i + 1}</td><td>{shortDate(o)}, {o.time}</td><td>{LOCATIONS[o.loc].name}</td>
                <td><b>{o.name}</b></td><td><Dot status={o.status} /></td><td className="r">{money(o.total)}</td>
                <td>{o.paid ? 'Paid' : <span className="muted">At pickup</span>}</td><td>{o.phone}</td><td>{o.item}</td><td>{o.via || 'Site'}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={10} className="muted" style={{ padding: 24 }}>No orders here.</td></tr>}
          </tbody>
          <tfoot><tr><td className="n" /><td colSpan={9}><b>{rows.length} orders, {money(sum)}</b> <span className="muted">{money(paid)} paid, {money(sum - paid)} to collect at pickup</span></td></tr></tfoot>
        </table>
      </div>
    </div>
  );
}

/* ---------- Customers ---------- */
/* ---------- Customers and rewards ---------- */
const PAST = { 'leilani.k@example.com': [3, 210, 'Mar 14'], 'kainoa.silva@example.com': [2, 95, 'Jun 2'], 'rachel.ota@example.com': [4, 120, 'Jan 9'], 'marcus.lee@example.com': [3, 90, 'Apr 5'], 'pua.h@example.com': [1, 60, 'Nov 25'], 'keoni.ito@example.com': [1, 30, 'Aug 20'] };
const PTS_FOR = 150, REWARD = 10;
const LEVELS = [['Pie fanatic', 300, '#B30E14', '$300 and up'], ['Regular', 100, '#B7791F', '$100 to $299'], ['New face', 0, '#C09087', 'Under $100']];
const levelOf = (spent) => LEVELS.find((l) => spent >= l[1]);

function Customers({ setToast, orders, setOpen }) {
  const [q, setQ] = useState('');
  const [sort, setSort] = useState('spent');
  const [used, setUsed] = useState(() => read(KEYS.rewards, {}) || {});
  useEffect(() => subscribe((k, remote) => { if (remote && k === KEYS.rewards) setUsed(read(KEYS.rewards, {}) || {}); }), []);
  const [prof, setProf] = useState(null);
  const [done, setDone] = useState({});
  useEffect(() => { write(KEYS.rewards, used); }, [used]);
  const people = Object.values(orders.filter((o) => !o.declined && o.email).reduce((a, o) => {
    const k = o.email; const p = PAST[k] || [0, 0];
    const c = a[k] || (a[k] = { name: o.name, email: o.email, phone: o.phone, n: p[0], spent: p[1], orders: [], last: null, via: o.via || 'Site', next: null, since: p[2] });
    c.n += 1; c.orders.push(o); if (['baking', 'ready', 'done'].includes(o.status)) c.spent += o.total;
    if ((isPast(o) || o.status === 'done') && (!c.last || sortKey(o) > sortKey(c.last))) c.last = o;
    if (!isPast(o) && o.status !== 'done' && (!c.next || sortKey(o) < sortKey(c.next))) c.next = o;
    return a;
  }, {})).map((c) => { const pts = Math.max(0, Math.floor(c.spent) - (used[c.email] || 0) * PTS_FOR); return { ...c, pts, rewards: Math.floor(pts / PTS_FOR), lvl: levelOf(c.spent) }; });
  const reps = people.filter((c) => c.n > 1);
  const total = people.reduce((a, c) => a + c.spent, 0), repSpent = reps.reduce((a, c) => a + c.spent, 0);
  const pct = total ? repSpent / total : 0;
  const ready = people.filter((c) => c.rewards > 0).sort((a, b) => b.pts - a.pts);
  const top = [...people].sort((a, b) => b.spent - a.spent).slice(0, 3);
  const SORTS = { spent: ['Top spenders', (a, b) => b.spent - a.spent], orders: ['Most orders', (a, b) => b.n - a.n], reward: ['Reward ready', (a, b) => b.pts - a.pts], name: ['A to Z', (a, b) => a.name.localeCompare(b.name)] };
  const list = people.filter((c) => (c.name + c.email + c.phone).toLowerCase().includes(q.toLowerCase())).filter((c) => sort !== 'reward' || c.rewards > 0).sort(SORTS[sort][1]);
  const send = (id, msg) => { setDone({ ...done, [id]: true }); setToast(msg); };
  const redeem = (c) => { setUsed({ ...used, [c.email]: (used[c.email] || 0) + 1 }); setToast({ msg: `$${REWARD} off used for ${first(c.name)}. Take it off their next order.`, undo: () => { setUsed((u) => ({ ...u, [c.email]: Math.max(0, (u[c.email] || 1) - 1) })); setToast('Undone.'); } }); };
  const wins = [
    { title: 'Weekly regulars', color: '#B30E14', sub: 'Ordered most weeks this fall and nothing in for the next pickup yet.', btn: 'Send text', cls: 'primary', items: [['b1', 'Rachel Ota', 'Every Wednesday at Blaisdell', 'Rachel'], ['b2', 'Marcus Lee', 'Curry pies, 4 orders', 'Marcus']] },
    { title: `$${REWARD} off waiting`, color: '#2E7D4F', sub: 'Earned a reward and may not know it. Telling them brings them back.', btn: 'Let them know', cls: 'green', items: ready.slice(0, 3).map((c) => ['rw' + c.email, c.name, `${c.pts} points, ${c.rewards} reward${c.rewards > 1 ? 's' : ''}`, first(c.name)]) },
    { title: 'Gone quiet', color: '#B7791F', sub: 'Regulars with no order in over 2 months.', btn: 'Say hi', cls: 'gold', items: [['q1', 'Pua Hanohano', 'Last order Nov 25', 'Pua'], ['q2', 'Keoni Ito', 'Last order Aug 20', 'Keoni']] }
  ];
  const pcust = prof ? people.find((c) => c.email === prof) : null;
  return (
    <div className="fd-fade">
      <div className="fd-split">
        <section className="fd-hero pink">
          <Ring pct={pct} size={150} stroke={16}><span className="fd-serif" style={{ fontSize: 36 }}><Num v={Math.round(pct * 100)} f={(n) => Math.round(n) + '%'} /></span></Ring>
          <div>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#B30E14' }}>Your regulars</p>
            <h1 className="fd-serif" style={{ margin: '8px 0 0', fontSize: 'clamp(30px,3.2vw,42px)', lineHeight: 1.08 }}>{Math.round(pct * 100)}% of your sales come from people who came back.</h1>
            <p style={{ margin: '14px 0 0', fontSize: 15.5, lineHeight: 1.55, color: '#5C3129' }}>{reps.length} of your {people.length} customers ordered more than once. Every dollar they pay is a point, and {PTS_FOR} points is ${REWARD} off their next order.</p>
          </div>
        </section>
        <section className="fd-box">
          <h2 className="fd-serif" style={{ margin: 0, fontSize: 26 }}>The levels</h2>
          <p style={{ margin: '4px 0 6px', fontSize: 14, color: '#6A3A31' }}>Customers move up as they spend. Their level shows on every order.</p>
          {LEVELS.map(([n, min, c, r]) => {
            const ls = people.filter((x) => x.lvl[0] === n).sort((a, b) => b.spent - a.spent);
            return (
              <div key={n} className="fd-lv" style={{ '--lc': c }}>
                <div className="fd-lvh"><i /><b>{n}</b><small>{r}</small><em>{ls.length}</em></div>
                <div className="fd-stack">{ls.slice(0, 7).map((x) => <button key={x.email} type="button" className="fd-av sm" title={x.name} onClick={() => setProf(x.email)}>{initials(x.name)}</button>)}{ls.length > 7 && <span className="more">+{ls.length - 7}</span>}</div>
              </div>
            );
          })}
        </section>
      </div>

      <h2 className="fd-serif" style={{ margin: '36px 0 14px', fontSize: 28 }}>Easy wins this week</h2>
      <div className="fd-wins">
        {wins.map((w) => (
          <section className="fd-box" key={w.title}>
            <h3 style={{ margin: 0, display: 'flex', alignItems: 'baseline', gap: 10, fontSize: 17 }}><span className="fd-serif" style={{ fontSize: 38, color: w.color, fontWeight: 400 }}>{w.items.length}</span>{w.title}</h3>
            <p style={{ margin: '4px 0 10px', fontSize: 14, color: '#6A3A31', lineHeight: 1.5 }}>{w.sub}</p>
            {w.items.length === 0 && <p className="fd-note">Nothing right now.</p>}
            {w.items.map(([id, a, b, who]) => (
              <div className="fd-row" key={id}>
                <span style={{ minWidth: 0 }}><b>{a}</b><small>{b}</small></span>
                {done[id] ? <span style={{ fontSize: 13, color: '#6A3A31' }}>Sent</span> : <button type="button" className={'fd-btn sm ' + w.cls} onClick={() => send(id, `Text sent to ${who}.`)}>{w.btn}</button>}
              </div>
            ))}
          </section>
        ))}
      </div>

      <h2 className="fd-serif" style={{ margin: '36px 0 14px', fontSize: 28 }}>Top fans</h2>
      <div className="fd-pods">
        {top.map((c, i) => (
          <button key={c.email} type="button" className={'fd-pod p' + (i + 1)} onClick={() => setProf(c.email)}>
            <span className="rk">{i + 1}</span>
            <span className="fd-av lg">{initials(c.name)}</span>
            <b>{c.name}</b>
            <span className="fd-lvtag" style={{ '--lc': c.lvl[2] }}>{c.lvl[0]}</span>
            <span className="st"><span><em>{money(c.spent)}</em>spent</span><span><em>{c.n}</em>orders</span><span><em>{c.pts}</em>points</span></span>
          </button>
        ))}
      </div>

      <div id="all-customers" className="fd-head" style={{ marginTop: 40 }}>
        <h2 className="fd-serif" style={{ margin: 0, fontSize: 28 }}>All customers <span style={{ fontFamily: "'Lato', sans-serif", fontSize: 14, color: '#6A3A31' }}>{people.length}</span></h2>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <input className="fd-search" placeholder="Search name, phone or email" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search customers" />
          <div className="fd-seg" style={{ flex: 'none' }}>{Object.entries(SORTS).map(([k, [l]]) => <button key={k} type="button" aria-pressed={sort === k} onClick={() => setSort(k)}>{l}{k === 'reward' && ready.length ? ` ${ready.length}` : ''}</button>)}</div>
        </div>
      </div>
      <div className="fd-tablewrap">
        <table className="fd-table">
          <thead><tr><th>Customer</th><th>Level</th><th className="r">Orders</th><th className="r">Spent</th><th>Points</th><th>Next up</th><th>Phone</th><th>Came in by</th></tr></thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.email} onClick={() => setProf(c.email)}>
                <td><span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><span className="fd-av">{initials(c.name)}</span><b>{c.name}</b>{c.n > 1 && <span className="fd-new" style={{ background: '#2E7D4F' }}>Regular</span>}</span></td>
                <td><span className="fd-lvtag" style={{ '--lc': c.lvl[2] }}>{c.lvl[0]}</span></td>
                <td className="r">{c.n}</td><td className="r">{money(c.spent)}</td>
                <td><span className="fd-ptsbar"><i style={{ width: `${((c.pts % PTS_FOR) / PTS_FOR) * 100}%` }} /></span> <b>{c.pts}</b>{c.rewards > 0 && <span className="fd-new" style={{ background: '#B7791F' }}>${REWARD * c.rewards} off ready</span>}</td>
                <td>{c.next ? <><Dot status={c.next.status} /> {MONTHS[c.next.m - 1]} {c.next.d}</> : <span className="muted">Nothing booked</span>}</td>
                <td>{c.phone}</td><td>{c.via}</td>
              </tr>
            ))}
            {list.length === 0 && <tr><td colSpan={8} className="muted" style={{ padding: 24 }}>Nobody here yet.</td></tr>}
          </tbody>
        </table>
      </div>
      {pcust && <CustProfile c={pcust} close={() => setProf(null)} redeem={redeem} setOpen={setOpen} setToast={setToast} />}
    </div>
  );
}

function CustProfile({ c, close: onClose, redeem, setOpen, setToast }) {
  const [out, close] = useExit(onClose);
  const toNext = PTS_FOR - (c.pts % PTS_FOR);
  const nextLv = [...LEVELS].reverse().find((l) => l[1] > c.spent);
  return (
    <div className={'fd-overlay' + (out ? ' out' : '')} onClick={close}>
      <aside className="fd-drawer" role="dialog" aria-modal="true" aria-label={c.name} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="fd-round sm" aria-label="Close" style={{ float: 'right' }} onClick={close}>×</button>
        <span className="fd-av lg">{initials(c.name)}</span>
        <h2 className="fd-serif" style={{ margin: '12px 0 4px', fontSize: 34, lineHeight: 1.05 }}>{c.name}</h2>
        <p style={{ margin: 0, color: '#6A3A31', fontSize: 14.5 }}><span className="fd-lvtag" style={{ '--lc': c.lvl[2] }}>{c.lvl[0]}</span> {c.n} orders{c.since ? `, first one ${c.since}` : ''}</p>
        <div className="fd-ptcard">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><span className="fd-serif" style={{ fontSize: 48, lineHeight: 1 }}><Num v={c.pts} /></span><small>points</small></div>
          <div className="fd-ptsbar big"><i style={{ width: `${((c.pts % PTS_FOR) / PTS_FOR) * 100}%` }} /></div>
          <p>{c.rewards > 0 ? <><b>${REWARD * c.rewards} off ready to use.</b> {toNext} more points to the next one.</> : <>{toNext} points to ${REWARD} off.</>}{nextLv ? ` ${money(nextLv[1] - c.spent)} more to reach ${nextLv[0]}.` : ''}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {c.rewards > 0 && <button type="button" className="fd-btn sm primary" onClick={() => redeem(c)}>Use ${REWARD} off</button>}
            <button type="button" className="fd-btn sm" onClick={() => setToast(`Points texted to ${first(c.name)}.`)}>Text them their points</button>
          </div>
        </div>
        <div style={{ marginTop: 14 }}>
          <div className="fd-kv"><span>Spent with you</span><b>{money(c.spent)}</b></div>
          <div className="fd-kv"><span>Phone</span><b><a href={`tel:${c.phone.replace(/[^\d]/g, '')}`}>{c.phone}</a></b></div>
          <div className="fd-kv"><span>Email</span><b><a href={`mailto:${c.email}`}>{c.email}</a></b></div>
          <div className="fd-kv"><span>Came in by</span><b>{c.via}</b></div>
        </div>
        <h3 className="fd-dh">Orders</h3>
        <div className="fd-dayp-list" style={{ marginTop: 0 }}>
          {[...c.orders].sort((a, b) => sortKey(b) - sortKey(a)).map((o) => (
            <button key={o.id} type="button" className="fd-dcard" style={{ '--c': ST[o.status].color }} onClick={() => { close(); setTimeout(() => setOpen(o.id), 220); }}>
              {o.img ? <img src={o.img} alt="" /> : <span className="ph">{initials(o.name)}</span>}
              <span className="tx"><span className="r1"><b>{o.item.split(',')[0]}</b><em>{shortDate(o)}</em></span><small>{o.inside}</small><span className="r2"><Dot status={o.status} /><b>{o.total ? money(o.total) : 'To quote'}</b></span></span>
            </button>
          ))}
        </div>
      </aside>
    </div>
  );
}

/* ---------- Financials ---------- */
function Money({ orders, setOpen }) {
  const holidaySales = orders.filter((o) => o.kind === 'holiday' && o.status !== 'request' && !o.declined && o.m === 12).reduce((a, o) => a + o.total, 0);
  const holidayCount = orders.filter((o) => o.kind === 'holiday' && o.status !== 'request' && !o.declined && o.m === 12).length;
  const [month, setMonth] = useState(12);
  const [goal, setGoal] = useState(5000);
  const dec = orders.filter((o) => o.m === 12 && o.status !== 'request' && !o.declined);
  const decTotal = dec.reduce((a, o) => a + o.total, 0);
  const decPaid = dec.filter((o) => o.paid).reduce((a, o) => a + o.total, 0);
  const total = month === 12 ? decTotal : PAST_MONTHS[month];
  const paid = month === 12 ? decPaid : PAST_MONTHS[month];
  const prev = month === 9 ? 2150 : PAST_MONTHS[month - 1];
  const delta = Math.round(((total - prev) / prev) * 100);
  const days = new Date(2026, month, 0).getDate();

  const series = useMemo(() => {
    const booked = [], paidS = [];
    let b = 0, p = 0;
    for (let d = 1; d <= days; d++) {
      if (month === 12) {
        dec.filter((o) => o.d === d).forEach((o) => { b += o.total; if (o.paid) p += o.total; });
      } else {
        const step = ((d * 37 + month * 11) % 7 === 0 || d % 4 === 0) ? total / (days / 3.6) : 0;
        b = Math.min(total, b + step); if (d === days) b = total; p = b;
      }
      booked.push(b); paidS.push(p);
    }
    return { booked, paidS };
  }, [month, orders]);

  const W = 700, H = 190, max = Math.max(goal, total) * 1.08;
  const x = (i) => (i / (days - 1)) * W, y = (v) => H - (v / max) * H;
  const stepPath = (arr) => arr.map((v, i) => (i === 0 ? `M0,${y(v)}` : `H${x(i)}V${y(v)}`)).join('');
  const todayX = month === 12 ? x(TODAY.d - 1) : null;
  const pct = total / goal;
  const avg = dec.length ? decTotal / dec.length : 0;
  const weeklyN = dec.filter((o) => o.kind === 'weekly').length;

  const allM = orders.filter((o) => o.m === month && !o.declined && o.status !== 'request');
  const mdays = new Date(month <= 6 ? 2027 : 2026, month, 0).getDate();
  const weeks = [1, 8, 15, 22, 29].filter((d) => d <= mdays).map((d) => {
    const end = Math.min(d + 6, mdays), list = allM.filter((o) => o.d >= d && o.d <= end);
    const b = month === 12 || list.length ? list.reduce((a, o) => a + o.total, 0) : Math.round(total / 4.3);
    const p = month === 12 || list.length ? list.filter((o) => o.paid).reduce((a, o) => a + o.total, 0) : b;
    return { l: `${MONTHS[month - 1]} ${d} to ${end}`, b, p, n: list.length || (month === 12 ? 0 : Math.round(b / 48)), top: list[0] };
  });
  const wmax = Math.max(1, ...weeks.map((w) => w.b));
  const srcs = VIA.map((v) => { const l = orders.filter((o) => (o.via || 'Site') === v && !o.declined); return [v === 'Site' ? 'Your website' : v, l.length, l.reduce((a, o) => a + o.total, 0)]; }).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]);
  const srcMax = Math.max(1, ...srcs.map((x) => x[1]));
  const flav = Object.entries(orders.filter((o) => !o.declined).reduce((a, o) => { (o.lines || []).forEach((l) => { a[l.n] = (a[l.n] || 0) + l.q; }); return a; }, {})).sort((a, b) => b[1] - a[1]).slice(0, 6);
  return (
    <div className="fd-fade">
      <div className="fd-split">
        <section className="fd-hero dark">
          <div className="fd-months">
            {[9, 10, 11, 12].map((m) => <button key={m} type="button" aria-pressed={month === m} onClick={() => setMonth(m)}>{MONTHS[m - 1]}</button>)}
          </div>
          <p style={{ margin: '22px 0 0', fontSize: 14, fontWeight: 600, color: '#E9DCC8' }}>{month === 12 ? 'Booked for December' : `${MONTHS[month - 1]} total`}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
            <span className="fd-serif" style={{ fontSize: 'clamp(56px,6vw,84px)', lineHeight: 1.05 }}><Num v={total} f={money} dur={900} key={month} /></span>
            <span className="fd-delta" style={{ background: delta >= 0 ? '#D6F0DE' : '#F2EADF', color: delta >= 0 ? '#1F6B3E' : '#8E0B10' }}>{delta >= 0 ? '▲' : '▼'} {Math.abs(delta)}% vs {MONTHS[(month + 10) % 12]}</span>
          </div>
          <p style={{ margin: '6px 0 0', fontSize: 15, color: '#F3EBDF' }}>{month === 12 ? `${dec.length} orders so far, counted by pickup date. Holiday orders are still coming in.` : 'Counted by pickup date.'}</p>
          <svg viewBox={`-4 -22 ${W + 110} ${H + 50}`} className="fd-chart" role="img" aria-label={`${MONTHS[month - 1]} sales building up through the month`}>
            <line x1="0" x2={W} y1={y(goal)} y2={y(goal)} stroke="#E9B949" strokeDasharray="6 6" strokeWidth="1.5" />
            <text x={W + 8} y={y(goal) + 4} fill="#E9B949" fontSize="12" fontWeight="600">Goal {money(goal)}</text>
            {todayX !== null && <><line x1={todayX} x2={todayX} y1={-8} y2={H} stroke="#C09087" strokeOpacity=".5" /><text x={todayX} y={-12} fill="#F3EBDF" fontSize="11" textAnchor="middle" fontWeight="600">Today</text></>}
            <path key={'a' + month} className="fd-fadein" d={stepPath(series.booked) + `V${H}H0Z`} fill="#fff" fillOpacity=".07" />
            <path key={'p' + month} className="fd-draw" pathLength="1" d={stepPath(series.paidS)} fill="none" stroke="#DFCBAE" strokeWidth="2" />
            <path key={'b' + month} className="fd-draw" pathLength="1" d={stepPath(series.booked)} fill="none" stroke="#fff" strokeWidth="2.5" />
            <circle cx={W} cy={y(series.booked[days - 1])} r="4" fill="#fff" />
            <text x={W + 8} y={y(series.booked[days - 1]) + 5} fill="#fff" fontSize="15" fontFamily="Fraunces Variable">{money(series.booked[days - 1])}</text>
            {month === 12 && <text x={W + 8} y={y(series.paidS[days - 1]) + 18} fill="#DFCBAE" fontSize="11.5" fontWeight="600">{money(series.paidS[days - 1])} paid</text>}
            {[1, 8, 15, 22, days].map((d) => <text key={d} x={x(d - 1)} y={H + 18} fill="#D4C5AE" fontSize="11" textAnchor="middle">{MONTHS[month - 1]} {d}</text>)}
          </svg>
          <div className="fd-key"><span><i style={{ background: '#fff' }} />Booked</span><span><i style={{ background: '#DFCBAE' }} />Paid</span><span><i style={{ background: '#E9B949' }} />Goal</span></div>
        </section>
        <section className="fd-box" style={{ display: 'flex', flexDirection: 'column' }}>
          <h2 style={{ margin: 0, fontSize: 15, color: '#6A3A31' }}>{MONTHS[month - 1]} goal</h2>
          <div style={{ display: 'flex', justifyContent: 'center', margin: '16px 0' }}>
            <Ring pct={pct} size={150} stroke={14}><span><span className="fd-serif" style={{ display: 'block', fontSize: 34 }}>{Math.round(pct * 100)}%</span><span style={{ fontSize: 12.5, color: '#6A3A31' }}>of {money(goal)}</span></span></Ring>
          </div>
          <p style={{ margin: 0, textAlign: 'center', fontSize: 14.5, lineHeight: 1.5 }}>{total >= goal ? <b>Goal hit. Nice month.</b> : <><b>{money(goal - total)} to go.</b> About {Math.ceil((goal - total) / (avg || 40))} more orders at your {money(avg || 40)} average.</>}</p>
          <div style={{ marginTop: 14 }}>
            <div className="fd-kv"><span>Paid so far</span><b>{money(paid)}</b></div>
            <div className="fd-kv"><span>Best month</span><b>{total > 3620 ? `${MONTHS[month - 1]}, ${money(total)}` : 'Nov, $3,620'}</b></div>
            <div className="fd-kv"><span>Busiest day</span><b>Wednesday</b></div>
          </div>
          <div style={{ marginTop: 'auto', paddingTop: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
            <button type="button" className="fd-round sm" aria-label="Lower goal" onClick={() => setGoal(Math.max(500, goal - 500))}>−</button>
            <b style={{ fontSize: 14.5 }}>Goal {money(goal)}</b>
            <button type="button" className="fd-round sm" aria-label="Raise goal" onClick={() => setGoal(goal + 500)}>+</button>
          </div>
        </section>
      </div>
      <div className="fd-tiles">
        {[
          ['#2E7D4F', 'Paid', money(month === 12 ? decPaid : paid), 'Paid online or at pickup'],
          ['#B7791F', 'Still to collect', money(month === 12 ? decTotal - decPaid : 0), 'Pays at pickup'],
          ['#3B1A16', 'Orders', month === 12 ? dec.length : Math.round(total / 48), 'Pre-orders and weekly'],
          ['#8E0B10', 'Average order', money(month === 12 ? avg : 48), 'Per order'],
          ['#1D6E7A', 'Weekly orders', month === 12 ? weeklyN : 31, 'From the weekly form'],
          ['#B30E14', 'Holiday pre-orders', month === 12 ? cents(holidaySales) : '$0', month === 12 ? `${holidayCount} orders, Dec 23 to 31` : 'None this month']
        ].map(([c, a, b, s]) => (
          <div className="fd-tile" key={a}><span className="fd-dot" style={{ color: '#3B1A16' }}><i style={{ background: c }} />{a}</span><span className="fd-serif" style={{ fontSize: 32, lineHeight: 1.2 }}>{b}</span><small>{s}</small></div>
        ))}
      </div>
      <div className="fd-split" style={{ marginTop: 16 }}>
        <section className="fd-box">
          <h2 className="fd-serif fd-h2">Week by week <small>{MONTHS[month - 1]}, by pickup date</small></h2>
          <div className="fd-weeks">
            {weeks.map((w) => (
              <button key={w.l} type="button" className="fd-wk" onClick={() => w.top && setOpen(w.top.id)} aria-label={`${w.l}: ${money(w.b)} booked, ${money(w.p)} paid`}>
                <span className="v">{w.b ? money(w.b) : ''}</span>
                <span className="col"><i className="b" style={{ height: `${(w.b / wmax) * 100}%` }} /><i className="p" style={{ height: `${(w.p / wmax) * 100}%` }} /></span>
                <span className="l">{w.l}</span><small>{w.n} order{w.n === 1 ? '' : 's'}</small>
              </button>
            ))}
          </div>
          <div className="fd-key" style={{ color: '#6A3A31' }}><span><i style={{ background: '#471215' }} />Paid</span><span><i style={{ background: '#ECE0CE' }} />Booked, not paid yet</span></div>
        </section>
        <section className="fd-box">
          <h2 className="fd-serif fd-h2">Where orders come from</h2>
          {srcs.map(([k, n, t]) => (
            <div key={k} style={{ padding: '8px 0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14.5 }}><b>{k}</b><span>{n} order{n === 1 ? '' : 's'}, {money(t)}</span></div>
              <div className="fd-meter" style={{ marginTop: 6 }}><i style={{ width: `${(n / srcMax) * 100}%`, background: '#B30E14' }} /></div>
            </div>
          ))}
          <h3 className="fd-ed-h">By pickup spot</h3>
          {Object.values(LOCATIONS).map((l) => <div className="fd-kv" key={l.id}><span>{l.long}</span><b>{allM.filter((o) => o.loc === l.id).length}</b></div>)}
          <h3 className="fd-ed-h">Best sellers</h3>
          <div className="fd-opts">{flav.map(([f, n]) => <span key={f} className="fd-opt" style={{ paddingRight: 13 }}>{f} <small style={{ color: '#6A3A31' }}>{n}</small></span>)}</div>
        </section>
      </div>
    </div>
  );
}

/* ---------- Email with customers ----------
   Demo: nothing leaves the browser until MAIL_LIVE is true.
   Live: POST /api/send-order-email (see api/send-order-email.js and README). */
const MAIL_LIVE = false;
const nowLabel = () => { const d = new Date(); return `Dec ${TODAY.d}, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }).replace(' ', '').toLowerCase()}`; };
const SIG = '\n\nMahalo!\nKathy\nSweet Revenge Honolulu\n808-282-0234';
const specs = (o) => [
  ...(o.lines || []).map((l) => `- ${lineText(l)}, ${money(l.p * l.q)}`),
  `- Pickup: ${pickupText(o)}`, `- Address: ${LOCATIONS[o.loc].address}`,
  `- Total: ${money(o.total)}${o.paid ? ', paid' : ', pay at pickup'}`
].join('\n');

const TPL = {
  confirm: ['Confirm order', (o) => `Your Sweet Revenge order for ${dayLabel(o.m, o.d)}`, (o) => `Hi ${first(o.name)},\n\nThank you for your order! It's confirmed:\n\n${specs(o)}\n\nPlease bring this email or your name when you come. ${o.paid ? 'You are all set.' : 'We take cash or card at pickup.'}${SIG}`],
  ask: ['Ask a question', () => 'Quick question about your order', (o) => `Hi ${first(o.name)},\n\nThank you for your order! Before I ${o.status === 'request' ? 'confirm it' : 'bake it'}, one quick question:\n\n\n\nAs soon as I hear back, I'll ${o.status === 'request' ? 'confirm your order' : 'get going'}.${SIG}`],
  change: ['Suggest a change', () => 'One small change to your order', (o) => `Hi ${first(o.name)},\n\nThank you for your order! One small change:\n\nI can't do  but I can do  instead.\n\nDoes that work for you? Once you say yes I'll ${o.status === 'request' ? 'confirm it' : 'update it'}.${SIG}`],
  decline: ["Can't fill it", () => 'About your Sweet Revenge order', (o) => `Hi ${first(o.name)},\n\nThank you so much for ordering. I'm so sorry, I can't fill this one for ${dayLabel(o.m, o.d)}. We may be sold out or not at that pickup.\n\nIf another pickup works, I would love to make it for you.${SIG}`],
  remind: ['Pickup reminder', (o) => `Picking up your pies ${dayLabel(o.m, o.d)}`, (o) => `Hi ${first(o.name)},\n\nA reminder that your order is ready for you ${dayLabel(o.m, o.d, true)}, ${o.to ? `${o.time} to ${o.to}` : o.time} at ${LOCATIONS[o.loc].long}, ${LOCATIONS[o.loc].address}.\n\n${o.paid ? 'It is already paid.' : `Total due at pickup: ${money(o.total)}.`}\n\nRunning late? Just text me.${SIG}`],
  ready: ['Order is ready', () => 'Your pies are ready!', (o) => `Hi ${first(o.name)},\n\nYour order is boxed and ready at ${LOCATIONS[o.loc].long}. I'm there ${o.to ? `${o.time} to ${o.to}` : `from ${o.time}`}.\n\n${o.paid ? 'It is already paid.' : `Total due: ${money(o.total)}.`}${SIG}`],
  thanks: ['Thank you', () => 'Thank you from Sweet Revenge', (o) => `Hi ${first(o.name)},\n\nThank you for picking up your pies! I hope you love them.\n\nIf you have a minute, a Google review helps our little pie wagon more than anything: [Google review link]\n\nSee you next week!${SIG}`]
};
const TKEYS = { request: ['confirm', 'ask', 'change', 'decline'], baking: ['remind', 'ask', 'change'], ready: ['ready', 'remind'], done: ['thanks', 'ask'] };
const tplLabel = (k, o) => (typeof TPL[k][0] === 'function' ? TPL[k][0](o) : TPL[k][0]);
const SIM_REPLY = (o) => `Hi Kathy! Thanks for checking. Whatever works best for you is fine, I trust you!\n\n${first(o.name)}`;

const AU = [
  ['conf', 'Confirmation email when you confirm', 'Sends the pies, pickup spot and what is due. Online pre-orders get a receipt right away.'],
  ['remind', 'Pickup reminder the day before', 'Sent at 9am with the time, place and what is due.'],
  ['ready', 'Ready email when you mark it ready', 'Lets them know their pies are boxed and waiting.'],
  ['thx', 'Thank you and Google review after pickup', 'A short note the next morning with your review link.']
];

function AutoModal({ auto, setAuto, close: onClose }) {
  const [out, close] = useExit(onClose);
  const n = AU.filter((a) => auto[a[0]]).length;
  return (
    <div className={'fd-overlay center' + (out ? ' out' : '')} onClick={close}>
      <div className="fd-modal" role="dialog" aria-modal="true" aria-label="Automatic messages" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="fd-round sm" aria-label="Close" style={{ float: 'right' }} onClick={close}>×</button>
        <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: '#B30E14' }}>Runs for you</p>
        <h2 className="fd-serif" style={{ margin: '4px 0 0', fontSize: 32 }}>Automatic messages</h2>
        <p style={{ margin: '4px 0 10px', fontSize: 14, color: '#2E7D4F', fontWeight: 600 }}>{n} of {AU.length} on</p>
        {AU.map(([k, t, d]) => (
          <div className="fd-row" key={k}>
            <span><b>{t}</b><small>{d}</small></span>
            <button type="button" role="switch" aria-checked={!!auto[k]} aria-label={t} className="fd-switch" onClick={() => setAuto({ ...auto, [k]: !auto[k] })}><span className="track" style={{ background: auto[k] ? '#2E7D4F' : '#D6CBBB' }}><span className="knob" style={{ left: auto[k] ? 19 : 3 }} /></span></button>
          </div>
        ))}
        <p className="fd-note">Every message still shows on the order, so you can always see what went out.</p>
      </div>
    </div>
  );
}

function Composer({ o, k0, onSend, onCancel }) {
  const [k, setK] = useState(k0);
  const [subj, setSubj] = useState(TPL[k0][1](o));
  const [body, setBody] = useState(TPL[k0][2](o));
  const pickK = (x) => { setK(x); setSubj(TPL[x][1](o)); setBody(TPL[x][2](o)); };
  const ref = React.useRef(null);
  useEffect(() => { const b = ref.current; if (!b) return; b.focus(); const i = k === 'ask' ? b.value.indexOf('question:\n\n') + 10 : k === 'change' ? b.value.indexOf("can't do ") + 9 : -1; if (i > 8) b.setSelectionRange(i, i); }, [k]);
  const primary = k === 'confirm' && o.status === 'request' ? 'Confirm and send' : k === 'decline' ? 'Send and close order' : 'Send email';
  return (
    <div className="fd-mc">
      <div className="fd-pchips" role="group" aria-label="Templates">{TKEYS[o.status].map((x) => <button key={x} type="button" aria-pressed={k === x} onClick={() => pickK(x)}>{tplLabel(x, o)}</button>)}</div>
      <label className="fd-mrow"><span>To</span><input value={o.email} readOnly /></label>
      <label className="fd-mrow"><span>Subject</span><input value={subj} onChange={(e) => setSubj(e.target.value)} /></label>
      <textarea ref={ref} className="fd-in" rows={12} value={body} onChange={(e) => setBody(e.target.value)} aria-label="Message" />
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 10 }}>
        <BusyButton className="fd-btn primary" busyText="Sending" onClick={() => onSend(k, subj, body)}>{primary}</BusyButton>
        <button type="button" className="fd-btn" onClick={onCancel}>Cancel</button>
      </div>
      {!MAIL_LIVE && <p className="fd-note">Demo mode. Emails are saved on the order but not actually sent yet.</p>}
    </div>
  );
}

/* ---------- Order drawer ---------- */
function Drawer({ o, advance, setOpen, go, mail, auto, composeFor, setComposeFor, update, setToast, leaving, flash, pre }) {
  const F = first(o.name);
  const [edit, setEdit] = useState(null);
  useEffect(() => { const k = (e) => { if (e.key === 'Escape' && !document.querySelector('.fd-overlay.center')) setOpen(null); }; window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); });
  const slotsOpen = (pre.slots || []).filter((s) => s.on && s.menu === o.kind);
  const startEdit = () => setEdit({ slot: o.slot, lines: o.lines.map((l) => ({ ...l })), note: o.note || '' });
  const saveEdit = () => {
    const s = (pre.slots || []).find((x) => x.id === edit.slot) || { m: o.m, d: o.d, loc: o.loc, from: o.time, to: o.to, id: o.slot };
    const lines = edit.lines.filter((l) => l.q > 0);
    if (!lines.length) { setToast('Keep at least one pie, or close the order.'); return; }
    update(o.id, (x) => ({ lines, item: itemText(lines), total: totalOf(lines), slot: s.id, m: s.m, d: s.d, loc: s.loc, time: s.from, to: s.to || '', how: 'Pickup, ' + LOCATIONS[s.loc].name, inside: `${LOCATIONS[s.loc].name}, ${s.to ? s.from + ' to ' + s.to : s.from}`, note: edit.note, log: [...(x.log || []), ['Order edited', `Dec ${TODAY.d}`]] }));
    setEdit(null); setToast('Order updated.');
  };
  const comp = composeFor && composeFor.id === o.id ? composeFor.k : null;
  const write = (k) => setComposeFor({ id: o.id, k });
  const sched = [
    ['request', 'baking', 'ready'].includes(o.status) && auto.remind && !isPast(o) && ['Pickup reminder', `${dayLabel(o.m, o.d - 1 || 1)}, 9am`],
    o.status !== 'done' && auto.thx && ['Thank you and Google review', 'after pickup']
  ].filter(Boolean);
  const reviewNote = o.status === 'request' && (o.rv === 'replied' ? <p className="fd-rv hot">{F} replied. Read it below, then confirm or write back.</p> : o.rv === 'asked' ? <p className="fd-rv">Waiting on {F}'s reply. You can still confirm any time.</p> : <p className="fd-rv">New weekly order. Check the pickup, then confirm it.</p>);
  const steps = ['Ordered', 'To bake', 'Ready', 'Picked up'];
  const stepNow = { request: 0, baking: 1, ready: 2, done: 3 }[o.status];
  return (
    <div className={'fd-overlay' + (leaving ? ' out' : '')} onClick={() => setOpen(null)}>
      <aside className="fd-drawer" role="dialog" aria-modal="true" aria-label={`Order for ${o.name}`} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="fd-round sm" aria-label="Close" style={{ float: 'right' }} onClick={() => setOpen(null)}>×</button>
        <Dot status={o.status} />
        <h2 className="fd-serif" style={{ margin: '8px 0 0', fontSize: 34, lineHeight: 1.05 }}>{o.name}</h2>
        <p style={{ margin: '6px 0 0', fontSize: 15, color: '#6A3A31' }}>{dayLabel(o.m, o.d, true)}, {o.to ? `${o.time} to ${o.to}` : o.time} · {LOCATIONS[o.loc].name}</p>
        {o.visits && <p style={{ margin: '2px 0 0', fontSize: 14, color: '#6A3A31' }}>{o.visits === 2 ? '2nd' : o.visits === 3 ? '3rd' : `${o.visits}th`} order with you</p>}
        <div className={'fd-big' + (flash === o.id ? ' moved' : '')}>{steps.map((l, i) => <div key={l} className={i <= stepNow ? 'on' : ''}>{l}</div>)}</div>

        <div className="fd-acts">
          {reviewNote}
          {o.status === 'request' && <><button type="button" className="fd-btn primary" onClick={() => write('confirm')}>Confirm order</button><button type="button" className="fd-btn" onClick={() => write('ask')}>{o.rv === 'replied' ? 'Reply' : 'Ask a question'}</button><button type="button" className="fd-linkbtn" onClick={() => write('decline')}>Can't fill it</button></>}
          {o.status === 'baking' && <><button type="button" className="fd-btn primary" onClick={() => advance(o)}>Mark ready</button>{o.email && <button type="button" className="fd-btn" onClick={() => write('remind')}>Send pickup reminder</button>}</>}
          {o.status === 'ready' && <><button type="button" className="fd-btn primary" onClick={() => advance(o)}>{o.paid ? 'Mark picked up' : `Picked up, collect ${money(o.total)}`}</button>{o.email && <button type="button" className="fd-btn" onClick={() => write('ready')}>Email {F}</button>}</>}
          {o.status === 'done' && (o.declined ? <p className="fd-rv">Closed. {F} got a kind note.</p> : <p className="fd-rv">Picked up. This order is complete.</p>)}
          <a className="fd-btn" href={`sms:${o.phone.replace(/[^\d]/g, '')}`}>Text {F}</a>
        </div>

        <h3 className="fd-dh" style={{ justifyContent: 'space-between' }}>Order details {!edit && o.status !== 'done' && <button type="button" className="fd-linkbtn" onClick={startEdit}>Edit</button>}</h3>
        {edit ? (
          <div className="fd-form2" style={{ marginTop: 0 }}>
            {edit.lines.map((l, i) => (
              <label className="span2" key={l.n + l.size}>{l.n}{l.size && l.size !== 'Each' ? ` (${l.size})` : ''}, {money(l.p)} each
                <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button type="button" className="fd-round sm" aria-label={`One less ${l.n}`} onClick={() => setEdit({ ...edit, lines: edit.lines.map((x, j) => (j === i ? { ...x, q: Math.max(0, x.q - 1) } : x)) })}>−</button>
                  <b style={{ minWidth: 24, textAlign: 'center' }}>{l.q}</b>
                  <button type="button" className="fd-round sm" aria-label={`One more ${l.n}`} onClick={() => setEdit({ ...edit, lines: edit.lines.map((x, j) => (j === i ? { ...x, q: x.q + 1 } : x)) })}>+</button>
                </span>
              </label>
            ))}
            <label className="span2">Pickup<select className="fd-in" value={edit.slot} onChange={(e) => setEdit({ ...edit, slot: e.target.value })}>
              {!slotsOpen.some((s) => s.id === o.slot) && <option value={o.slot}>{pickupText(o)}</option>}
              {slotsOpen.map((s) => <option key={s.id} value={s.id}>{slotLabel(s, true)}</option>)}</select></label>
            <label className="span2">Notes from the customer<textarea className="fd-in" rows={2} value={edit.note} onChange={(e) => setEdit({ ...edit, note: e.target.value })} /></label>
            <div className="span2" style={{ display: 'flex', gap: 10 }}><button type="button" className="fd-btn primary" onClick={saveEdit}>Save changes</button><button type="button" className="fd-btn" onClick={() => setEdit(null)}>Cancel</button></div>
          </div>
        ) : <div>
          {o.lines.map((l) => <div className="fd-kv" key={l.n + l.size}><span>{l.q} × {l.n}{l.size && l.size !== 'Each' ? ` (${l.size})` : ''}</span><b>{money(l.p * l.q)}</b></div>)}
          <div className="fd-kv"><span>Total</span><b>{money(o.total)}</b></div>
          <div className="fd-kv"><span>Payment</span><b>{o.paid ? 'Paid' : `${money(o.total)} due at pickup`}</b></div>
          <div className="fd-kv"><span>Pickup</span><b>{LOCATIONS[o.loc].long}, {o.to ? `${o.time} to ${o.to}` : o.time}</b></div>
          <div className="fd-kv"><span>Address</span><b>{LOCATIONS[o.loc].address}</b></div>
          <div className="fd-kv"><span>Phone</span><b><a href={`tel:${o.phone.replace(/[^\d]/g, '')}`}>{o.phone}</a></b></div>
          <div className="fd-kv"><span>Email</span><b>{o.email ? <a href={`mailto:${o.email}`}>{o.email}</a> : 'Not given'}</b></div>
          <div className="fd-kv"><span>Came in by</span><b>{o.via || 'Site'}</b></div>
          {o.status !== 'done' && !o.paid && <button type="button" className="fd-btn sm green" style={{ marginTop: 10 }} onClick={() => { update(o.id, (x) => ({ paid: true, ...{ log: [...(x.log || []), [`Paid ${money(x.total)}`, `Dec ${TODAY.d}`]] } })); setToast(`${F}'s order marked paid.`); }}>Mark paid</button>}
        </div>}
        {o.note && !edit && <p className="fd-quote" style={{ marginTop: 14 }}>"{o.note}"</p>}
        <h3 className="fd-dh">Your notes <small style={{ background: 'none', color: '#6A3A31', padding: 0 }}>only you see these</small></h3>
        <textarea className="fd-in" rows={2} value={o.mine || ''} placeholder="Who's picking up, what to remember" onChange={(e) => update(o.id, { mine: e.target.value })} />

        <h3 className="fd-dh">Emails with {F} {o.mail?.length > 0 && <small>{o.mail.length}</small>}</h3>
        {o.mail?.length ? (
          <ol className="fd-thr">
            {o.mail.map((m, i) => (
              <li key={m.id} className={m.dir}>
                <details open={i === o.mail.length - 1}>
                  <summary><b>{m.dir === 'in' ? F : m.auto ? 'Sent for you' : 'You'}</b><span>{m.subj}</span><em>{m.at}</em></summary>
                  <p>{m.body}</p>
                </details>
                <span className={'fd-mst ' + m.st.toLowerCase()}>{m.dir === 'in' ? 'Received' : m.st}</span>
              </li>
            ))}
          </ol>
        ) : <p className="fd-note" style={{ marginTop: 0 }}>No emails with {F} yet. Everything you send from here is saved on this order.</p>}
        {comp ? <Composer key={comp} o={o} k0={comp} onCancel={() => setComposeFor(null)} onSend={(k, subj, body) => { mail(o, k, subj, body); setComposeFor(null); }} />
          : o.email ? <button type="button" className="fd-btn" style={{ marginTop: 4 }} onClick={() => write(TKEYS[o.status][0])}>Write to {F}</button> : <p className="fd-note" style={{ marginTop: 0 }}>No email on file. Text {F} instead.</p>}

        {(o.log?.length > 0 || sched.length > 0) && (
          <>
            <h3 className="fd-dh">Automatic updates</h3>
            <ul className="fd-log">
              {(o.log || []).map((x, i) => <li key={i}><i className="ok" /><span>{x[0]}</span><em>{x[1]}</em></li>)}
              {sched.map(([t, w]) => <li key={t} className="sch"><i /><span>{t}</span><em>{w}</em></li>)}
            </ul>
          </>
        )}
      </aside>
    </div>
  );
}

/* ---------- Menus: what the site sells, at what price, and when you hand it out ---------- */
const withSold = (pre, orders) => ({
  ...pre,
  items: (pre.items || []).map((it) => ({ ...it, sold: orders.filter((o) => !o.declined && o.kind === it.menu && !isPast(o)).reduce((a, o) => a + o.lines.filter((l) => l.n === it.n).reduce((x, l) => x + l.q, 0), 0) }))
});
const cents = (n) => '$' + (Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

function Holiday({ pre: raw, setPre, setToast, orders }) {
  const [menu, setMenu] = useState('holiday');
  const [adding, setAdding] = useState(false);
  const [ni, setNi] = useState({ n: '', p: '', cap: '', cat: 'Savory' });
  const [ns, setNs] = useState({ date: '2026-12-30', loc: 'kitchen', from: '10am', to: '1pm' });
  const pre = withSold(raw, orders);
  const set = (patch) => setPre({ ...raw, ...patch });
  const setItem = (id, patch) => set({ items: raw.items.map((it) => (it.id === id ? { ...it, ...patch } : it)) });
  const setPrice = (id, label, v) => set({ items: raw.items.map((it) => (it.id === id ? { ...it, guess: false, sizes: it.sizes.map((s) => (s.l === label ? { ...s, p: Number(v) || 0 } : s)) } : it)) });
  const setSlot = (id, patch) => set({ slots: raw.slots.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const items = pre.items.filter((it) => it.menu === menu);
  const slots = raw.slots.filter((s) => s.menu === menu).sort((a, b) => sortKey(a) - sortKey(b) || a.loc.localeCompare(b.loc));
  const live = orders.filter((o) => !o.declined && o.kind === menu && !isPast(o));
  const sales = live.reduce((a, o) => a + o.total, 0);
  const addItem = () => {
    if (!ni.n.trim() || !Number(ni.p)) return;
    const id = (menu[0] + '-' + ni.n.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-')) + '-' + Date.now().toString(36);
    set({ items: [...raw.items, { id, n: ni.n.trim(), cat: ni.cat, menu, sizes: [{ l: 'Each', p: Number(ni.p) }], cap: Number(ni.cap) || 30, tone: 'cream', on: true, sold: 0 }] });
    setNi({ n: '', p: '', cap: '', cat: 'Savory' }); setAdding(false); setToast(`${ni.n.trim()} added to the ${menu} menu.`);
  };
  const addSlot = () => {
    const d = new Date(ns.date + 'T12:00'); const m = d.getMonth() + 1, day = d.getDate();
    const id = `${menu[0]}${m}-${day}-${ns.loc}`;
    if (raw.slots.some((s) => s.id === id)) { setToast('You already have that pickup.'); return; }
    set({ slots: [...raw.slots, { id, menu, m, d: day, loc: ns.loc, from: ns.from, to: ns.to, on: true }] }); setToast('Pickup added. It shows on the site right away.');
  };
  return (
    <div className="fd-fade">
      <div className="fd-head">
        <div>
          <h1 className="fd-h1">Menus</h1>
          <p className="fd-sub">What your site sells, the price of each size, and the pickups customers can choose. Changes show on the site right away. Holiday orders close {raw.cutoff}; weekly orders close {raw.weeklyCutoff}.</p>
        </div>
        <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
          <button type="button" role="switch" aria-checked={raw.open} className="fd-switch" onClick={() => { set({ open: !raw.open }); setToast(raw.open ? 'Pre-orders closed on the site.' : 'Pre-orders open again.'); }}>
            <span className="track" style={{ background: raw.open ? '#2E7D4F' : '#D6CBBB' }}><span className="knob" style={{ left: raw.open ? 19 : 3 }} /></span><span>{raw.open ? 'Taking pre-orders' : 'Pre-orders closed'}</span>
          </button>
          <button type="button" className="fd-btn" onClick={() => { navigator.clipboard?.writeText(window.location.origin + '/#order'); setToast('Menu link copied.'); }}>Copy menu link</button>
        </div>
      </div>

      <div className="fd-subtabs">
        {[['holiday', 'Holiday pre-order'], ['weekly', 'Weekly menu']].map(([k, l]) => <button key={k} type="button" aria-pressed={menu === k} onClick={() => setMenu(k)}>{l}</button>)}
      </div>

      <div className="fd-tiles">
        {[['#B30E14', 'Orders', live.length, `${piecesOf(live)} pies`], ['#2E7D4F', 'Sales', cents(sales), 'Counted in Financials'], ['#B7791F', 'To collect', cents(live.filter((o) => !o.paid).reduce((a, o) => a + o.total, 0)), 'Pay at pickup'], ['#1D6E7A', 'Pickups', slots.filter((s) => s.on).length, `${slots.length} on this menu`]].map(([c, a, b, sm]) => (
          <div className="fd-tile" key={a}><span className="fd-dot" style={{ color: '#3B1A16' }}><i style={{ background: c }} />{a}</span><span className="fd-serif" style={{ fontSize: 32, lineHeight: 1.2 }}>{b}</span><small>{sm}</small></div>
        ))}
      </div>

      <section className="fd-box" style={{ marginTop: 16 }}>
        <h2 className="fd-serif fd-h2">Pies and prices <small>Tap a price to change it</small></h2>
        {raw.items.some((it) => it.menu === menu && it.guess) && <p className="fd-note">Prices marked "check" are guesses from the site. Edit one and the mark goes away.</p>}
        {menu === 'weekly' && raw.items.some((it) => it.menu === 'weekly' && it.sample) && <p className="fd-note">The weekly menu is a sample until you send your real list. Edit, turn off or add pies here.</p>}
        <div className="fd-tablewrap">
          <table className="fd-table">
            <thead><tr><th>Pie</th><th>Prices</th><th className="r">Limit</th><th className="r">Spoken for</th><th>On the site</th></tr></thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id}>
                  <td><b>{it.n}</b>{it.guess && <span className="fd-new" style={{ marginLeft: 8 }}>check</span>}</td>
                  <td>{it.sizes.map((s) => (
                    <label key={s.l} className="fd-price" style={{ display: 'inline-flex', marginRight: 8, minHeight: 36, fontSize: 18 }}><span className="sr-only">{it.n} {s.l} price</span>
                      {s.l !== 'Each' && <small style={{ fontFamily: 'Lato', fontSize: 12, color: '#6A3A31' }}>{s.l}&nbsp;</small>}$<input inputMode="decimal" style={{ width: 48 }} defaultValue={s.p} onBlur={(e) => setPrice(it.id, s.l, e.target.value)} />
                    </label>))}</td>
                  <td className="r"><input className="fd-in" style={{ width: 64, textAlign: 'right' }} inputMode="numeric" aria-label={`${it.n} limit`} defaultValue={it.cap} onBlur={(e) => setItem(it.id, { cap: Number(e.target.value) || 0 })} /></td>
                  <td className="r" style={{ color: it.sold >= it.cap ? '#B30E14' : undefined, fontWeight: it.sold >= it.cap ? 700 : 400 }}>{it.sold}{it.sold >= it.cap ? ' sold out' : ''}</td>
                  <td><button type="button" role="switch" aria-checked={it.on} aria-label={`${it.n} on the site`} className="fd-switch" onClick={() => setItem(it.id, { on: !it.on })}><span className="track" style={{ background: it.on ? '#2E7D4F' : '#D6CBBB' }}><span className="knob" style={{ left: it.on ? 19 : 3 }} /></span></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {adding ? (
          <div className="fd-form2">
            <label>Name<input className="fd-in" value={ni.n} onChange={(e) => setNi({ ...ni, n: e.target.value })} autoFocus /></label>
            <label>Price<input className="fd-in" inputMode="decimal" value={ni.p} onChange={(e) => setNi({ ...ni, p: e.target.value.replace(/[^\d.]/g, '') })} placeholder="$" /></label>
            <label>Limit this week<input className="fd-in" inputMode="numeric" value={ni.cap} onChange={(e) => setNi({ ...ni, cap: e.target.value.replace(/\D/g, '') })} placeholder="30" /></label>
            <label>Type<select className="fd-in" value={ni.cat} onChange={(e) => setNi({ ...ni, cat: e.target.value })}><option>Sweet</option><option>Savory</option><option>Bakery</option></select></label>
            <div className="span2" style={{ display: 'flex', gap: 10 }}><button type="button" className="fd-btn primary" onClick={addItem}>Add to menu</button><button type="button" className="fd-btn" onClick={() => setAdding(false)}>Cancel</button></div>
          </div>
        ) : <button type="button" className="fd-btn" style={{ marginTop: 12 }} onClick={() => setAdding(true)}>Add a pie</button>}
      </section>

      <section className="fd-box" style={{ marginTop: 16 }}>
        <h2 className="fd-serif fd-h2">Pickups <small>Where and when customers can collect</small></h2>
        <div className="fd-tablewrap">
          <table className="fd-table">
            <thead><tr><th>Day</th><th>Where</th><th>Time</th><th className="r">Orders</th><th>Open</th></tr></thead>
            <tbody>
              {slots.map((s) => {
                const n = live.filter((o) => o.slot === s.id).length;
                return (
                  <tr key={s.id}>
                    <td><b>{dayLabel(s.m, s.d, true)}</b></td><td>{LOCATIONS[s.loc].long}</td><td>{slotWindow(s)}</td><td className="r">{n}</td>
                    <td><button type="button" role="switch" aria-checked={s.on} aria-label={`${slotLabel(s)} open`} className="fd-switch" onClick={() => setSlot(s.id, { on: !s.on })}><span className="track" style={{ background: s.on ? '#2E7D4F' : '#D6CBBB' }}><span className="knob" style={{ left: s.on ? 19 : 3 }} /></span></button></td>
                  </tr>
                );
              })}
              {slots.length === 0 && <tr><td colSpan={5} className="muted" style={{ padding: 20 }}>No pickups on this menu yet.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="fd-form2">
          <label>Day<input className="fd-in" type="date" value={ns.date} onChange={(e) => setNs({ ...ns, date: e.target.value })} /></label>
          <label>Where<select className="fd-in" value={ns.loc} onChange={(e) => setNs({ ...ns, loc: e.target.value })}>{Object.values(LOCATIONS).map((l) => <option key={l.id} value={l.id}>{l.long}</option>)}</select></label>
          <label>From<input className="fd-in" value={ns.from} onChange={(e) => setNs({ ...ns, from: e.target.value })} placeholder="10am" /></label>
          <label>To<input className="fd-in" value={ns.to} onChange={(e) => setNs({ ...ns, to: e.target.value })} placeholder="1pm" /></label>
          <div className="span2"><button type="button" className="fd-btn" onClick={addSlot}>Add pickup</button></div>
        </div>
        <div className="fd-form2">
          <label>Holiday orders close<input className="fd-in" value={raw.cutoff} onChange={(e) => set({ cutoff: e.target.value })} /></label>
          <label>Weekly orders close<input className="fd-in" value={raw.weeklyCutoff} onChange={(e) => set({ weeklyCutoff: e.target.value })} /></label>
        </div>
      </section>
    </div>
  );
}

/* ---------- New order (came in by text, call, DM or walk-in) ---------- */
function NewOrder({ close: onClose, add, pre }) {
  const [out, close] = useExit(onClose);
  const slots = (pre.slots || []).filter((s) => s.on).sort((a, b) => sortKey(a) - sortKey(b) || a.loc.localeCompare(b.loc));
  const [f, setF] = useState({ name: '', phone: '', email: '', via: 'Text', slot: (slots[0] || {}).id || '', paid: false, note: '' });
  const [qty, setQty] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const s = slots.find((x) => x.id === f.slot);
  const avail = (pre.items || []).filter((it) => s && it.menu === s.menu && it.on);
  const lines = avail.flatMap((it) => it.sizes.map((z) => ({ n: it.n, size: z.l, q: qty[it.id + z.l] || 0, p: z.p }))).filter((l) => l.q > 0);
  const total = totalOf(lines);
  const ok = f.name.trim() && s && lines.length > 0;
  const save = () => {
    if (!ok) return;
    add({ name: f.name.trim(), phone: f.phone || 'No phone yet', email: f.email || '', via: f.via, kind: s.menu, status: 'baking', m: s.m, d: s.d, loc: s.loc, time: s.from, to: s.to || '', slot: s.id, lines, item: itemText(lines), total, paid: f.paid, how: 'Pickup, ' + LOCATIONS[s.loc].name, inside: `${LOCATIONS[s.loc].name}, ${s.to ? s.from + ' to ' + s.to : s.from}`, note: f.note });
  };
  return (
    <div className={'fd-overlay center' + (out ? ' out' : '')} onClick={close}>
      <div className="fd-modal wide" role="dialog" aria-modal="true" aria-label="New order" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="fd-round sm" aria-label="Close" style={{ float: 'right' }} onClick={close}>×</button>
        <h2 className="fd-serif" style={{ margin: 0, fontSize: 32 }}>New order</h2>
        <p className="fd-note" style={{ marginTop: 4 }}>For orders that came in by text, Facebook, a call or at a pickup. Pick the pickup, then the pies.</p>
        <div className="fd-form2">
          <label>Name *<input className="fd-in" value={f.name} onChange={set('name')} autoFocus /></label>
          <label>Phone<input className="fd-in" value={f.phone} onChange={set('phone')} inputMode="tel" /></label>
          <label>Email<input className="fd-in" value={f.email} onChange={set('email')} type="email" /></label>
          <label>Came in by<select className="fd-in" value={f.via} onChange={set('via')}>{VIA.filter((v) => v !== 'Site').map((v) => <option key={v}>{v}</option>)}</select></label>
          <label className="span2">Pickup *<select className="fd-in" value={f.slot} onChange={(e) => { setF({ ...f, slot: e.target.value }); setQty({}); }}>{slots.map((x) => <option key={x.id} value={x.id}>{slotLabel(x, true)}</option>)}</select></label>
          <div className="span2">
            <b style={{ fontSize: 13.5, color: '#5C3129' }}>Pies *</b>
            {avail.map((it) => it.sizes.map((z) => {
              const k = it.id + z.l;
              return (
                <div className="fd-kv" key={k}><span>{it.n}{z.l !== 'Each' ? ` (${z.l})` : ''} · {money(z.p)}</span>
                  <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button type="button" className="fd-round sm" aria-label={`One less ${it.n} ${z.l}`} onClick={() => setQty({ ...qty, [k]: Math.max(0, (qty[k] || 0) - 1) })}>−</button>
                    <b style={{ minWidth: 20, textAlign: 'center' }}>{qty[k] || 0}</b>
                    <button type="button" className="fd-round sm" aria-label={`One more ${it.n} ${z.l}`} onClick={() => setQty({ ...qty, [k]: (qty[k] || 0) + 1 })}>+</button>
                  </span></div>
              );
            }))}
          </div>
          <label>Already paid?<select className="fd-in" value={f.paid ? 'y' : 'n'} onChange={(e) => setF({ ...f, paid: e.target.value === 'y' })}><option value="n">No, pays at pickup</option><option value="y">Yes, paid</option></select></label>
          <label>Total<input className="fd-in" readOnly value={money(total)} /></label>
          <label className="span2">Notes<textarea className="fd-in" rows={2} value={f.note} onChange={set('note')} placeholder="Anything to remember" /></label>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
          <button type="button" className="fd-btn primary" disabled={!ok} style={{ opacity: ok ? 1 : 0.5 }} onClick={save}>Add order</button>
          <button type="button" className="fd-btn" onClick={close}>Cancel</button>
        </div>
      </div>
    </div>
  );
}

export { money, cents, first, initials, ST, FLOW, shortDate, MONTHS, DOW, TODAY, isPast, sortKey, mdLabel, addDays, sameDay, groupSlots, piecesOf };
