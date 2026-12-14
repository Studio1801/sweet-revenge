// Shared store for the public site and the owner dashboard.
// Every change is kept in this browser for speed and sent to /api/sync, so a cake request
// placed on a phone shows up on the dashboard on a laptop, and dashboard edits reach the site.
// If /api/sync is not set up (local dev), everything still works inside one browser.

export const KEYS = {
  incoming: 'sr-incoming', // requests and orders placed on the site, waiting for the dashboard
  site: 'sr-site', // homepage content published from the Website tab
  menu: 'sr-menu', // paused flavors and fillings, taking orders on or off
  catalog: 'sr-catalog', // shop items, shared by the register and the online shop
  holiday: 'sr-holiday-v2', // holiday and weekly menus and pickup slots, shared with the site (v2: real weekly stops and menu)
  chatOut: 'sr-chat-out', // replies from the Inbox to website chat visitors
  chatIn: 'sr-chat-in', // this visitor's replies, as the site receives them
  studio: 'sr-studio-v4', // the order book: orders, messages, sales, settings
  rewards: 'sr-rewards', // loyalty rewards already used
  reviews: 'sr-reviews' // which Google reviews the site shows, the pinned one, and replies
};
const SYNCED = [KEYS.site, KEYS.menu, KEYS.catalog, KEYS.holiday, KEYS.chatOut, KEYS.studio, KEYS.rewards, KEYS.reviews];
const API = '/api/sync';
const META = 'sr-sync';
const SEEN = 'sr-seen';

export function read(key, fallback = null) {
  try {
    const v = localStorage.getItem(key);
    return v ? JSON.parse(v) : fallback;
  } catch (e) {
    return fallback;
  }
}

const emit = (key, remote) => window.dispatchEvent(new CustomEvent('sr-store', { detail: { key, remote } }));

export function write(key, value, remote = false) {
  try {
    const json = JSON.stringify(value);
    if (localStorage.getItem(key) === json) return;
    localStorage.setItem(key, json);
    if (!remote && SYNCED.includes(key)) queue({ set: [key, value] }, key);
    emit(key, remote);
  } catch (e) {
    /* storage off */
  }
}

// Site side: drop a new request, shop order, holiday preorder or chat for the dashboard.
export function push(item) {
  const full = { ...item, at: Date.now(), uid: 'w' + Date.now() + Math.random().toString(36).slice(2, 6) };
  const list = read(KEYS.incoming, []);
  list.push(full);
  try { localStorage.setItem(KEYS.incoming, JSON.stringify(list)); } catch (e) { /* storage off */ }
  emit(KEYS.incoming, false);
  queue({ push: full });
  flush();
}

// Dashboard side: take everything that arrived since last time.
export function drain() {
  const list = read(KEYS.incoming, []);
  if (!list.length) return list;
  try { localStorage.setItem(KEYS.incoming, '[]'); } catch (e) { /* storage off */ }
  const seen = read(SEEN, []);
  try { localStorage.setItem(SEEN, JSON.stringify([...seen, ...list.map((x) => x.uid)].slice(-600))); } catch (e) { /* storage off */ }
  queue({ drain: list.map((x) => x.uid) });
  return list;
}

// Re-render when something changes here, in another tab, or on another device.
// fn(key, remote): remote is true when the change came from somewhere else.
export function subscribe(fn) {
  const a = (e) => fn(e.key || (e.detail && e.detail.key), e.type === 'storage' || Boolean(e.detail && e.detail.remote));
  window.addEventListener('storage', a);
  window.addEventListener('sr-store', a);
  window.addEventListener('focus', a);
  return () => {
    window.removeEventListener('storage', a);
    window.removeEventListener('sr-store', a);
    window.removeEventListener('focus', a);
  };
}

/* ---------- cloud sync ---------- */
const sync = { role: 'site', live: false, ops: [], dirty: {}, busy: false, timer: null, known: [], meta: read(META, { v: 0, e: '' }) };
// The public site only gets public content and its own chat replies, never the order book.
const scope = () => (sync.role === 'studio' ? '' : `&scope=site&sid=${encodeURIComponent((read('sr-chat-local') || {}).sid || '')}`);
const saveMeta = () => { try { localStorage.setItem(META, JSON.stringify(sync.meta)); } catch (e) { /* ignore */ } };

function queue(op, key) {
  if (key) {
    sync.ops = sync.ops.filter((o) => !(o.set && o.set[0] === key));
    sync.dirty[key] = (sync.dirty[key] || 0) + 1;
  }
  sync.ops.push(op);
  clearTimeout(sync.timer);
  sync.timer = setTimeout(flush, 350);
}

function adopt(doc) {
  if (!doc || doc.same || !doc.keys) return;
  if (sync.meta.e && doc.epoch !== sync.meta.e) {
    // The demo was reset somewhere else. Start clean from the shared copy.
    try { SYNCED.concat([KEYS.incoming, SEEN]).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
    sync.meta = { v: doc.v, e: doc.epoch }; saveMeta();
    try { if (Date.now() - Number(sessionStorage.getItem('sr-reloaded') || 0) > 15000) { sessionStorage.setItem('sr-reloaded', String(Date.now())); window.location.reload(); } } catch (e) { /* ignore */ }
    return;
  }
  sync.meta = { v: doc.v, e: doc.epoch }; saveMeta();
  sync.known = Object.keys(doc.keys);
  SYNCED.forEach((k) => {
    if (sync.dirty[k] || !(k in doc.keys)) return;
    // On the site, chat replies are only this visitor's, so keep them apart from the dashboard's full list.
    if (sync.role !== 'studio' && k === KEYS.chatOut) write(KEYS.chatIn, doc.keys[k], true);
    else write(k, doc.keys[k], true);
  });
  if (sync.role === 'studio') {
    const seen = new Set(read(SEEN, []));
    const local = read(KEYS.incoming, []);
    const fresh = doc.queue.filter((x) => !seen.has(x.uid) && !local.some((y) => y.uid === x.uid));
    if (fresh.length) write(KEYS.incoming, [...local, ...fresh], true);
    const gone = doc.queue.filter((x) => seen.has(x.uid)).map((x) => x.uid);
    if (gone.length) queue({ drain: gone });
  }
}

async function flush(keepalive = false) {
  clearTimeout(sync.timer);
  if (!sync.live || sync.busy || !sync.ops.length) return;
  const ops = sync.ops; const marks = { ...sync.dirty };
  sync.ops = []; sync.busy = true;
  let failed = false;
  try {
    const r = await fetch(API + '?x=1' + scope(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ops }), keepalive });
    if (r.status === 503) { sync.live = false; return; }
    if (!r.ok) throw new Error('sync');
    Object.keys(marks).forEach((k) => { if (sync.dirty[k] === marks[k]) delete sync.dirty[k]; });
    sync.busy = false;
    adopt(await r.json());
  } catch (e) {
    failed = true;
    sync.ops = [...ops, ...sync.ops];
    sync.timer = setTimeout(flush, 4000);
  } finally {
    sync.busy = false;
    if (sync.ops.length && !failed && sync.live) sync.timer = setTimeout(flush, 350);
  }
}

async function pull(force) {
  if (sync.busy || (!force && document.hidden)) return;
  try {
    const r = await fetch(`${API}?v=${sync.meta.v}&e=${sync.meta.e}${scope()}`, { cache: 'no-store' });
    if (!r.ok) { if (r.status === 503 || r.status === 404) sync.live = false; return; }
    sync.live = true;
    adopt(await r.json());
    flush();
  } catch (e) { /* offline, try again next tick */ }
}

// Call once before the first render. Resolves after the first sync, or after 2.5s at most.
export function startSync(role) {
  sync.role = role;
  const every = role === 'studio' ? 3000 : 8000;
  setInterval(() => pull(false), every);
  window.addEventListener('focus', () => pull(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) flush(true); else pull(true); });
  const first = (async () => {
    const before = { ...sync.meta };
    await pull(true);
    if (!sync.live) return;
    // First device to connect seeds the shared copy with what it already has.
    if (role === 'studio' && !before.e && sync.meta.e) SYNCED.forEach((k) => { const v = read(k); if (v !== null && !sync.known.includes(k)) queue({ set: [k, v] }, k); });
    flush();
  })();
  return Promise.race([first, new Promise((r) => setTimeout(r, 2500))]);
}

export const syncLive = () => sync.live;

// Dashboard "Reset demo": wipe the shared copy everywhere.
export function resetAll() {
  try { SYNCED.concat([KEYS.incoming, SEEN]).forEach((k) => localStorage.removeItem(k)); } catch (e) { /* ignore */ }
  sync.ops = [{ reset: true }]; sync.dirty = {};
  sync.meta = { v: 0, e: '' }; saveMeta();
}

export const DEFAULT_CATALOG = [
  { id: 'c1', n: 'Chicken Pot Pie', cat: 'Savory', p: 15, stock: 14, pos: true },
  { id: 'c2', n: 'Japanese Chicken Curry Pie', cat: 'Savory', p: 15, stock: 10, pos: true },
  { id: 'c3', n: 'Quiche', cat: 'Savory', p: 15, stock: 9, pos: true },
  { id: 'c4', n: 'Lilikoi Chiffon Pie, 5"', cat: 'Sweet', p: 14, stock: 12, pos: true },
  { id: 'c5', n: 'Chantilly Pie, 5"', cat: 'Sweet', p: 14, stock: 8, pos: true },
  { id: 'c6', n: 'Custard Pie, 5"', cat: 'Sweet', p: 14, stock: 11, pos: true },
  { id: 'c7', n: 'Ghost Pepper Pie, 5"', cat: 'Sweet', p: 14, stock: 6, pos: true },
  { id: 'c8', n: 'Mochi box', cat: 'Bakery', p: 16, stock: 10, pos: true },
  { id: 'c9', n: 'Butter Rolls', cat: 'Bakery', p: 19, stock: 0, pos: true }
];

export const SITE_DEFAULT = {
  barOn: true, bar: 'Holiday pre-orders are open. Pickup Dec 23, 24, 30 and 31.',
  headline: "Hawaii's first pie wagon", button: 'Pre-order pies', hero: '',
  sections: { how: true, weekly: true, story: true, where: true, reviews: false, faq: true, marquee: true },
  about: 'Sweet Revenge bakes sweet and savory pies from scratch, with local ingredients, in Honolulu. Everything is baked to order, so you pick your pie and the day and place you want to collect it.',
  story: ['Kathy Masunaga started Sweet Revenge as a fresh start, with a Kickstarter and one pink truck. It has been growing one pie at a time ever since.', 'Today the truck and the Robello Lane kitchen turn out chicken pot pies, lilikoi chiffon, pumpkin pie made with Aloun Farms pumpkins, mochi and more.'],
  faq: [
    ['How do pre-orders work?', 'Pick a pie, choose a size and a pickup time, then add it to your order. You can mix pickups in one order, we split it for the kitchen.'],
    ['What about regular weeks?', 'Use the weekly order form. Pick from this week\'s menu and a pickup spot, and Kathy confirms your order.'],
    ['Where do I pick up?', 'At the Kitchen on Robello Lane, at Kaiser Mapunapuna, or at the Blaisdell Farmers Market. Each pickup time shows where and when.'],
    ['Allergies or changes?', 'Call or text 808-282-0234 before you order. Everything is baked to order, so ask first.']
  ],
  best: [
    ['Chicken pot pie', 'Flaky butter crust, creamy chicken and garden vegetables.'],
    ['Pumpkin crunch', 'Silky pumpkin custard under a buttery crumble top.'],
    ['Lilikoi chiffon', 'Light passion fruit chiffon, bright and cloud-soft.'],
    ['Chocolate mac nut', 'Toasted macadamias in a deep chocolate caramel.']
  ],
  closing: "Order from this week's menu or the holiday pre-order, then pick up fresh from the pink truck or our kitchen on Robello Lane.",
  address: '979 Robello Ln, Honolulu, HI 96817', phone: '808-282-0234', hours: 'Baked to order, pickup times set each week', ig: 'Sweet Revenge Honolulu on Facebook'
};
