import React, { useEffect, useRef, useState } from 'react';
import { push, read, subscribe, KEYS } from '../store.js';
import { LOCATIONS, slotLabel, slotWindow, dayLabel, money, itemPrice, hasSizes } from '../menu.js';

/* ---------- Pie illustration, used until Kathy's own photos are added ---------- */
export function PieArt({ tone = ['#E2B66F', '#F4DDA6', '#C98B3C'], label }) {
  const [crust, fill, top] = tone;
  const scallops = Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * Math.PI * 2; return [60 + Math.cos(a) * 49, 60 + Math.sin(a) * 49]; });
  const dots = Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2 + 0.3; return [60 + Math.cos(a) * 25, 60 + Math.sin(a) * 25]; });
  return (
    <svg viewBox="0 0 120 120" role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : 'true'} className="pie-art">
      <circle cx="60" cy="60" r="58" fill="#D9DEE5" />
      <circle cx="60" cy="60" r="55" fill="#EEF1F5" />
      <circle cx="60" cy="60" r="52" fill={crust} />
      {scallops.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5.4" fill={crust} stroke="rgba(0,0,0,.14)" strokeWidth=".8" />)}
      <circle cx="60" cy="60" r="43" fill={fill} stroke="rgba(0,0,0,.12)" strokeWidth="1" />
      {dots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4.6" fill={top} opacity=".9" />)}
      <circle cx="60" cy="60" r="9" fill={top} opacity=".9" />
      <path d="M26 44a38 38 0 0 1 26-20" fill="none" stroke="rgba(255,255,255,.55)" strokeWidth="3.4" strokeLinecap="round" />
    </svg>
  );
}
export function PieImg({ it }) { return it.img ? <img src={`/images/${it.img}.jpg`} alt={it.n} /> : <PieArt tone={it.tone} label={it.n} />; }

/* Slide-over that closes with its own exit motion. */
function useClosable(onClose) {
  const [leaving, setLeaving] = useState(false);
  const close = () => { setLeaving(true); setTimeout(onClose, 220); };
  useEffect(() => { const k = (e) => e.key === 'Escape' && close(); window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k); }, []);
  return [leaving, close];
}

const left = (it) => Math.max(0, (it.cap || 0) - (it.sold || 0));
export const slotsFor = (pre, menu) => pre.slots.filter((s) => s.menu === menu && s.on);
const lineKey = (id, size, slot) => `${id}|${size}|${slot}`;
const digits = (s) => s.replace(/\D/g, '');

/* ---------- Product sheet: size, pickup, quantity (the same three choices as the old store) ---------- */
export function ItemSheet({ it, pre, lastSlot, onAdd, onClose }) {
  const [leaving, close] = useClosable(onClose);
  const slots = slotsFor(pre, it.menu);
  const [size, setSize] = useState(hasSizes(it) ? '' : it.sizes[0].l);
  const [slot, setSlot] = useState(slots.some((s) => s.id === lastSlot) ? lastSlot : '');
  const [q, setQ] = useState(1);
  const max = Math.max(1, left(it));
  const ready = size && slot;
  const price = size ? itemPrice(it, size) : it.sizes[0].p;
  const go = (now) => { if (!ready) return; onAdd({ id: it.id, n: it.n, menu: it.menu, size, p: itemPrice(it, size), q, slot }, now); };
  return (
    <div className={'sx-overlay center' + (leaving ? ' out' : '')} onClick={close}>
      <div className="sx-modal or-sheet" role="dialog" aria-modal="true" aria-label={it.n} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="sx-x or-sheetx" aria-label="Close" onClick={close}>×</button>
        <div className="or-sheet-art"><PieImg it={it} /></div>
        <div className="or-sheet-body">
          <span className="or-tag">{it.cat}</span>
          <h2>{it.n}</h2>
          <p className="or-price">{hasSizes(it) && !size ? 'From ' : ''}{money(price)}{it.was && size === it.sizes[0].l ? <s><span className="sr-only">, was </span>{money(it.was)}</s> : null}</p>
          {it.note ? <p className="or-note">{it.note}</p> : null}
          {hasSizes(it) && (
            <fieldset className="or-fs"><legend>Size</legend>
              <div className="sx-days">{it.sizes.map((s) => <button key={s.l} type="button" aria-pressed={size === s.l} onClick={() => setSize(s.l)}>{s.l} · {money(s.p)}</button>)}</div>
            </fieldset>
          )}
          <label className="or-sel">Pick-up preference
            <select value={slot} onChange={(e) => setSlot(e.target.value)}>
              <option value="">Choose a day and place</option>
              {slots.map((s) => <option key={s.id} value={s.id}>{slotLabel(s)}</option>)}
            </select>
          </label>
          <div className="or-qty"><span>Quantity</span>
            <span className="sx-q"><button type="button" aria-label="One less" onClick={() => setQ(Math.max(1, q - 1))}>−</button><b>{q}</b><button type="button" aria-label="One more" onClick={() => setQ(Math.min(max, q + 1))}>+</button></span>
            {left(it) <= 8 && left(it) > 0 ? <small>Only {left(it)} left</small> : null}
          </div>
          <div className="or-actions">
            <button type="button" className="sx-cta" disabled={!ready} onClick={() => go(true)}>Buy now</button>
            <button type="button" className="or-ghost" disabled={!ready} onClick={() => go(false)}>Add to cart</button>
          </div>
          {!ready && <p className="or-hint">{hasSizes(it) && !size ? 'Choose a size, then a pickup time.' : 'Choose a pickup time to continue.'}</p>}
        </div>
      </div>
    </div>
  );
}

/* ---------- Cart and checkout. One order per pickup time, so the kitchen packs by slot. ---------- */
export function CartDrawer({ cart, setCart, pre, onClose, startAt = 'cart' }) {
  const [leaving, close] = useClosable(onClose);
  const [step, setStep] = useState(startAt);
  const [f, setF] = useState({ name: '', phone: '', email: '', note: '', pay: 'now', card: '' });
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState([]);
  const slotOf = (id) => pre.slots.find((s) => s.id === id);
  const total = cart.reduce((a, c) => a + c.p * c.q, 0);
  const count = cart.reduce((a, c) => a + c.q, 0);
  const qty = (k, dq) => setCart(cart.map((c) => (c.key === k ? { ...c, q: c.q + dq } : c)).filter((c) => c.q > 0));
  const reslot = (k, slot) => setCart(cart.map((c) => (c.key === k ? { ...c, slot, key: lineKey(c.id, c.size, slot) } : c)));
  const groups = Object.values(cart.reduce((a, c) => { (a[c.slot] = a[c.slot] || []).push(c); return a; }, {}));
  const ok = f.name.trim() && digits(f.phone).length >= 7 && (f.pay === 'later' || digits(f.card).length >= 12);
  const place = () => {
    if (!ok || busy) return;
    setBusy(true);
    setTimeout(() => {
      const out = groups.map((g) => {
        const s = slotOf(g[0].slot);
        const lines = g.map((c) => ({ n: c.n, size: c.size, q: c.q, p: c.p }));
        push({ type: 'preorder', kind: s.menu, name: f.name.trim(), phone: f.phone, email: f.email, note: f.note, slot: s.id, m: s.m, d: s.d, loc: s.loc, from: s.from, to: s.to, lines, total: lines.reduce((a, l) => a + l.p * l.q, 0), paid: f.pay === 'now' });
        return { slot: s, lines };
      });
      setPlaced(out); setCart([]); setBusy(false); setStep('done');
    }, 900);
  };
  const unsized = (c) => (c.size === 'Each' ? '' : ` · ${c.size}`);

  return (
    <div className={'sx-overlay' + (leaving ? ' out' : '')} onClick={close}>
      <aside className="sx-drawer" role="dialog" aria-modal="true" aria-label="Your order" onClick={(e) => e.stopPropagation()}>
        <div className="sx-dtop">
          <h2>{step === 'done' ? 'Order placed' : step === 'checkout' ? 'Checkout' : 'Your order'}</h2>
          <button type="button" className="sx-x" aria-label="Close" onClick={close}>×</button>
        </div>

        {step === 'cart' && (
          <>
            {cart.length === 0 ? <p className="sx-empty">Nothing here yet. Pick a pie, a size and a pickup time and it shows up here.</p> : (
              <ul className="sx-lines or-lines">
                {cart.map((c) => (
                  <li key={c.key}>
                    <span className="or-mini"><PieArt tone={(pre.items.find((i) => i.id === c.id) || {}).tone} /></span>
                    <span className="sx-ln"><b>{c.n}{unsized(c)}</b><small>{money(c.p)} each</small>
                      <select aria-label={`Pickup for ${c.n}`} value={c.slot} onChange={(e) => reslot(c.key, e.target.value)}>
                        {slotsFor(pre, c.menu).map((s) => <option key={s.id} value={s.id}>{slotLabel(s)}</option>)}
                      </select>
                    </span>
                    <span className="sx-q"><button type="button" aria-label={`One less ${c.n}`} onClick={() => qty(c.key, -1)}>−</button><b>{c.q}</b><button type="button" aria-label={`One more ${c.n}`} onClick={() => qty(c.key, 1)}>+</button></span>
                  </li>
                ))}
              </ul>
            )}
            {groups.length > 1 && <p className="or-split">{groups.length} pickup times. We pack each one separately.</p>}
            {cart.length > 0 && (
              <div className="sx-foot">
                <span><small>{count} {count === 1 ? 'item' : 'items'}</small><b>{money(total)}</b></span>
                <button type="button" className="sx-cta" onClick={() => setStep('checkout')}>Checkout</button>
              </div>
            )}
          </>
        )}

        {step === 'checkout' && (
          <>
            <button type="button" className="sx-back" onClick={() => setStep('cart')}>‹ Back to your order</button>
            <div className="sx-form">
              <label>Name<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} autoComplete="name" /></label>
              <label>Mobile<input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} inputMode="tel" autoComplete="tel" placeholder="808 555 0123" /></label>
              <label>Email<input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} type="email" autoComplete="email" placeholder="For your receipt" /></label>
              <label>Note for the kitchen<input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Optional" /></label>
            </div>
            <h3 className="sx-h3">Pickup</h3>
            <ul className="or-pick">{groups.map((g) => { const s = slotOf(g[0].slot); return <li key={s.id}><b>{dayLabel(s.m, s.d, true)}</b><span>{LOCATIONS[s.loc].long}, {slotWindow(s)}</span><small>{LOCATIONS[s.loc].address}</small></li>; })}</ul>
            <h3 className="sx-h3">Payment</h3>
            <div className="sx-days">
              <button type="button" aria-pressed={f.pay === 'now'} onClick={() => setF({ ...f, pay: 'now' })}>Pay now</button>
              <button type="button" aria-pressed={f.pay === 'later'} onClick={() => setF({ ...f, pay: 'later' })}>Pay at pickup</button>
            </div>
            {f.pay === 'now' && (
              <div className="sx-card">
                <label>Card number<input value={f.card} inputMode="numeric" placeholder="4242 4242 4242 4242" onChange={(e) => setF({ ...f, card: e.target.value.replace(/[^\d ]/g, '').slice(0, 19) })} /></label>
                <p>Demo checkout. No card is charged. Real card payments are switched on during setup.</p>
              </div>
            )}
            <div className="sx-foot">
              <span><small>{f.pay === 'now' ? 'Pay now' : 'Due at pickup'}</small><b>{money(total)}</b></span>
              <button type="button" className={'sx-cta' + (busy ? ' busy' : '')} disabled={!ok} onClick={place}>{busy ? 'Placing order' : 'Place order'}</button>
            </div>
          </>
        )}

        {step === 'done' && (
          <div className="sx-done">
            <svg viewBox="0 0 52 52" className="sx-check" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg>
            <p className="sx-big">Thank you, {f.name.split(' ')[0]}!</p>
            <p>Your pre-order is in{f.email ? `, and a receipt is on its way to ${f.email}` : ''}. Here is where to find us:</p>
            <ul className="or-pick" style={{ textAlign: 'left', width: '100%' }}>{placed.map(({ slot: s, lines }) => <li key={s.id}><b>{dayLabel(s.m, s.d, true)}, {slotWindow(s)}</b><span>{LOCATIONS[s.loc].long}</span><small>{LOCATIONS[s.loc].address} · {lines.reduce((a, l) => a + l.q, 0)} items</small></li>)}</ul>
            <button type="button" className="sx-cta" onClick={close}>Done</button>
          </div>
        )}
      </aside>
    </div>
  );
}

/* ---------- Weekly order form: the same questions as the Google Form, on the site ---------- */
export function WeeklyForm({ pre }) {
  const items = pre.items.filter((i) => i.menu === 'weekly' && i.on);
  const slots = slotsFor(pre, 'weekly');
  const [q, setQ] = useState({});
  const [f, setF] = useState({ email: '', name: '', phone: '', slot: '', note: '', deliver: '', copy: false });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const total = items.reduce((a, i) => a + (q[i.id] || 0) * i.sizes[0].p, 0);
  const count = Object.values(q).reduce((a, n) => a + n, 0);
  const bad = { email: !!f.email.trim() && !/\S+@\S+\.\S+/.test(f.email), name: !f.name.trim(), phone: digits(f.phone).length < 7, items: count === 0, slot: !f.slot };
  const send = (e) => {
    e.preventDefault(); setTried(true);
    if (Object.values(bad).some(Boolean) || busy) return;
    setBusy(true);
    setTimeout(() => {
      const s = slots.find((x) => x.id === f.slot);
      const lines = items.filter((i) => q[i.id] > 0).map((i) => ({ n: i.n, size: i.sizes[0].l, q: q[i.id], p: i.sizes[0].p }));
      push({ type: 'preorder', kind: 'weekly', name: f.name.trim(), phone: f.phone, email: f.email, note: (f.deliver.trim() ? `DELIVERY REQUEST: ${f.deliver.trim()}. ` : '') + f.note, slot: s.id, m: s.m, d: s.d, loc: s.loc, from: s.from, to: s.to, lines, total, paid: false });
      setDone({ s, lines, copy: f.copy, email: f.email, total }); setBusy(false);
    }, 700);
  };
  if (!items.length) return <p className="sx-empty">The weekly menu is not posted yet. Check back soon, or text 808-282-0234.</p>;
  if (done) {
    return (
      <div className="wk-done" role="status">
        <svg viewBox="0 0 52 52" className="sx-check" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg>
        <h3>ORDER SUBMISSION COMPLETE</h3>
        <p>Thanks, {f.name.split(' ')[0]}. We will confirm your order by text or email.{done.copy ? ` A copy of your responses is going to ${done.email}.` : ''}</p>
        <ul className="or-pick"><li><b>{dayLabel(done.s.m, done.s.d, true)}, {slotWindow(done.s)}</b><span>{LOCATIONS[done.s.loc].long}</span><small>{LOCATIONS[done.s.loc].address}</small></li></ul>
        <ul className="wk-sum">{done.lines.map((l) => <li key={l.n}><span>{l.q} × {l.n}</span><b>{money(l.p * l.q)}</b></li>)}<li className="t"><span>Pay at pickup</span><b>{money(done.total)}</b></li></ul>
        <button type="button" className="or-ghost" onClick={() => { setDone(null); setQ({}); setTried(false); }}>Send another order</button>
      </div>
    );
  }
  const err = (k, t) => (tried && bad[k] ? <em className="wk-err" role="alert">{t}</em> : null);
  return (
    <form className="wk-form" onSubmit={send} noValidate>
      <div className="wk-card">
        <h3>Customer information</h3>
        <p className="wk-req">* Indicates required question</p>
        <label className={tried && bad.email ? 'bad' : ''}>Email (optional)<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="Your email" autoComplete="email" />{err('email', 'Enter an email so we can confirm.')}</label>
        <label>Delivery address (optional)<input value={f.deliver} onChange={(e) => setF({ ...f, deliver: e.target.value })} placeholder="Honolulu area only, 5 pie minimum" /><small>Delivery is curbside, we call when we are nearby. Kathy confirms every delivery.</small></label>
        <label className={tried && bad.name ? 'bad' : ''}>Name *<input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Your name" autoComplete="name" />{err('name', 'We need a name for the pickup.')}</label>
        <label className={tried && bad.phone ? 'bad' : ''}>Mobile *<input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} inputMode="tel" placeholder="808 555 0123" autoComplete="tel" />{err('phone', 'Add a number we can text.')}</label>
      </div>
      <div className="wk-card">
        <h3>This week's menu</h3>
        <p className="wk-req">Orders close {pre.weeklyCutoff}.</p>
        <ul className="wk-items">
          {items.map((i) => {
            const l = left(i), out = l <= 0;
            return (
              <li key={i.id} className={out ? 'out' : ''}>
                <span className="or-mini"><PieArt tone={i.tone} /></span>
                <span className="sx-ln"><b>{i.n}</b><small>{money(i.sizes[0].p)}{out ? ', sold out' : l <= 5 ? `, only ${l} left` : ''}{i.note ? ` · ${i.note}` : ''}</small></span>
                {!out && <span className="sx-q"><button type="button" aria-label={`One less ${i.n}`} onClick={() => setQ({ ...q, [i.id]: Math.max(0, (q[i.id] || 0) - 1) })}>−</button><b>{q[i.id] || 0}</b><button type="button" aria-label={`One more ${i.n}`} onClick={() => setQ({ ...q, [i.id]: Math.min(l, (q[i.id] || 0) + 1) })}>+</button></span>}
              </li>
            );
          })}
        </ul>
        {err('items', 'Pick at least one pie.')}
      </div>
      <div className="wk-card">
        <h3>Pickup *</h3>
        <div className="wk-slots" role="radiogroup" aria-label="Pickup">
          {slots.map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={f.slot === s.id} onClick={() => setF({ ...f, slot: s.id })}>
              <b>{dayLabel(s.m, s.d)}</b><span>{LOCATIONS[s.loc].name}</span><small>{slotWindow(s)}</small>
            </button>
          ))}
        </div>
        {err('slot', 'Choose where and when to pick up.')}
        <label style={{ marginTop: 14 }}>Notes<input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Anything we should know?" /></label>
        <label className="wk-check"><input type="checkbox" checked={f.copy} onChange={(e) => setF({ ...f, copy: e.target.checked })} /> Send me a copy of my responses</label>
      </div>
      <div className="wk-foot">
        <span><small>Pay at pickup</small><b>{money(total)}</b></span>
        <button type="submit" className={'sx-cta' + (busy ? ' busy' : '')}>{busy ? 'Sending' : 'Submit order'}</button>
      </div>
    </form>
  );
}

export function Legal({ which, onClose }) {
  const [leaving, close] = useClosable(onClose);
  return (
    <div className={'sx-overlay center' + (leaving ? ' out' : '')} onClick={close}>
      <div className="sx-modal" role="dialog" aria-modal="true" aria-label={which === 'privacy' ? 'Privacy policy' : 'Terms'} onClick={(e) => e.stopPropagation()}>
        <div className="sx-dtop"><h2>{which === 'privacy' ? 'Privacy' : 'Terms of ordering'}</h2><button type="button" className="sx-x" aria-label="Close" onClick={close}>×</button></div>
        {which === 'privacy' ? (
          <div className="sx-legal">
            <p>We collect your name, phone and email, plus what you order and where you will pick it up, so we can bake and hand it over. We never sell your information.</p>
            <p>Texts and emails are about your order. Reply STOP to any text to opt out.</p>
            <p>Card payments are handled by our payment provider. We never see or store your full card number.</p>
            <p>Want your details deleted? Call or text 808-282-0234 and we will remove them.</p>
          </div>
        ) : (
          <div className="sx-legal">
            <p>Everything is baked to order. Please pick up at the day, place and time you chose.</p>
            <p>Need to change or cancel an order? Call or text 808-282-0234 as early as you can.</p>
            <p>Tell us about allergies before you order. Our kitchen handles nuts, dairy, eggs and gluten.</p>
            <p className="or-draft">Draft wording. Kathy to confirm cancellation and refund policy before launch.</p>
          </div>
        )}
      </div>
    </div>
  );
}

/* Reveal on scroll, with each group choosing its own motion and timing (see .reveal rules in styles.css). */
export function watchReveal() {
  const els = document.querySelectorAll('.reveal:not(.in)');
  if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { els.forEach((e) => e.classList.add('in')); return () => {}; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
  els.forEach((e) => io.observe(e));
  return () => io.disconnect();
}

/* Website chat: messages go to the Inbox in the owner dashboard, replies come back here. */
const LOCAL = 'sr-chat-local';
const QUICK = [
  ['Pickup spots', 'spots'],
  ['How pre-orders work', 'how'],
  ['Weekly orders', 'weekly'],
  ['Allergies', 'allergy']
];
const nowT = () => new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });

export function ChatWidget({ site }) {
  const saved = (() => { try { return JSON.parse(localStorage.getItem(LOCAL) || 'null'); } catch (e) { return null; } })();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [sid] = useState(() => saved?.sid || 'v' + Date.now().toString(36));
  const [who, setWho] = useState(saved?.who || { name: '', contact: '' });
  const [msgs, setMsgs] = useState(saved?.msgs || []);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const [unread, setUnread] = useState(0);
  const [askWho, setAskWho] = useState(false);
  const pending = useRef(null);
  const seenRef = useRef(saved?.seen || []);
  const end = useRef(null);
  useEffect(() => { try { localStorage.setItem(LOCAL, JSON.stringify({ sid, who, msgs, seen: seenRef.current })); } catch (e) { /* ignore */ } }, [who, msgs]);
  useEffect(() => { end.current && end.current.scrollIntoView({ block: 'end' }); }, [msgs.length, open, typing, askWho]);
  useEffect(() => {
    const pull = () => {
      const all = [...(read(KEYS.chatOut, []) || []), ...(read(KEYS.chatIn, []) || [])];
      const seen = seenRef.current;
      const mine = all.filter((r, i) => r.sid === sid && !seen.includes(r.ts) && all.findIndex((y) => y.ts === r.ts && y.sid === r.sid) === i);
      if (!mine.length) return;
      seenRef.current = [...seen, ...mine.map((r) => r.ts)];
      try { const c = JSON.parse(localStorage.getItem(LOCAL) || '{}'); localStorage.setItem(LOCAL, JSON.stringify({ ...c, sid, seen: seenRef.current })); } catch (e) { /* ignore */ }
      setTyping(true);
      setTimeout(() => {
        setTyping(false);
        setMsgs((m) => [...m, ...mine.map((r) => ({ from: 'shop', body: r.body, at: nowT() }))]);
        setUnread((u) => (open ? 0 : u + mine.length));
      }, 700);
    };
    pull();
    return subscribe((k) => { if (!k || k === KEYS.chatOut || k === KEYS.chatIn) pull(); });
  }, [open]);
  const close = () => { setLeaving(true); setTimeout(() => { setOpen(false); setLeaving(false); }, 200); };
  const auto = (q) => {
    const a = {
      spots: 'We pick up at the Kitchen on Robello Lane (979 Robello Ln), at Kaiser Mapunapuna (2828 Paa St) and at the Blaisdell Farmers Market (777 Ward Ave). Each pre-order shows the day and time for every spot.',
      how: 'Pick a pie, choose a size and a pickup time, then add it to your order and check out. You can mix pickup times in one order and we split it for the kitchen.',
      weekly: 'For regular weeks, use the weekly order form on this page. Pick from this week\'s menu and a pickup spot. We confirm by text or email.',
      allergy: `Everything is baked to order, so ask before you order. Call or text ${site.phone} and Kathy will talk it through. Our kitchen handles nuts, dairy, eggs and gluten.`
    }[q];
    setMsgs((m) => [...m, { from: 'me', body: QUICK.find((x) => x[1] === q)[0], at: nowT() }]);
    setTyping(true);
    setTimeout(() => { setTyping(false); setMsgs((m) => [...m, { from: 'bot', body: a, at: nowT(), link: q === 'weekly' ? '#weekly' : q === 'how' ? '#order' : null }]); }, 650);
  };
  const deliver = (body, w) => { push({ type: 'chat', sid, name: w.name.trim(), contact: w.contact.trim(), body }); setMsgs((m) => [...m, { from: 'note', body: `Sent to Sweet Revenge. Kathy will reply right here${w.contact ? ` and by text or email at ${w.contact}` : ''}.` }]); };
  const send = () => {
    const b = text.trim(); if (!b) return;
    setMsgs((m) => [...m, { from: 'me', body: b, at: nowT() }]); setText('');
    if (!who.name.trim()) { pending.current = b; setAskWho(true); return; }
    deliver(b, who);
  };
  const saveWho = () => { if (!who.name.trim()) return; setAskWho(false); if (pending.current) { deliver(pending.current, who); pending.current = null; } };
  return (
    <>
      {open && (
        <div className={'sx-chat' + (leaving ? ' out' : '')} role="dialog" aria-label="Chat with Sweet Revenge">
          <header>
            <span className="sx-chav">SR</span>
            <span style={{ flex: 1 }}><b>Sweet Revenge</b><small><i />Usually replies within an hour</small></span>
            <button type="button" className="sx-x" aria-label="Close chat" onClick={close}>×</button>
          </header>
          <div className="sx-chbody">
            <div className="sx-cm shop"><p>Hi! Ask us anything about pies, pickup times or this week's menu, and we will get back to you here.</p></div>
            {msgs.length === 0 && <div className="sx-chq">{QUICK.map(([l, k]) => <button key={k} type="button" onClick={() => auto(k)}>{l}</button>)}</div>}
            {msgs.map((m, i) => m.from === 'note' ? <p key={i} className="sx-cnote">{m.body}</p> : (
              <div key={i} className={'sx-cm ' + (m.from === 'me' ? 'me' : 'shop')}>
                <p>{m.body}</p>
                {m.link && <a href={m.link} onClick={close}>Take me there</a>}
                {m.at && <small>{m.from === 'bot' ? 'Instant answer · ' : ''}{m.at}</small>}
              </div>
            ))}
            {askWho && (
              <div className="sx-cwho">
                <p>So we know who we are talking to:</p>
                <input placeholder="Your name" value={who.name} onChange={(e) => setWho({ ...who, name: e.target.value })} autoFocus />
                <input placeholder="Mobile or email (optional)" value={who.contact} onChange={(e) => setWho({ ...who, contact: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && saveWho()} />
                <button type="button" className="sx-cta" onClick={saveWho} disabled={!who.name.trim()}>Send</button>
              </div>
            )}
            {typing && <div className="sx-cm shop sx-typing" aria-label="Typing"><span /><span /><span /></div>}
            <div ref={end} />
          </div>
          {msgs.length > 0 && !askWho && <div className="sx-chq tight">{QUICK.map(([l, k]) => <button key={k} type="button" onClick={() => auto(k)}>{l}</button>)}</div>}
          <form className="sx-chin" onSubmit={(e) => { e.preventDefault(); send(); }}>
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" aria-label="Message" disabled={askWho} />
            <button type="submit" aria-label="Send" disabled={!text.trim()}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" /></svg>
            </button>
          </form>
        </div>
      )}
      <button type="button" className={'sx-chbtn' + (open ? ' on' : '')} aria-label={open ? 'Close chat' : 'Chat with Sweet Revenge'} onClick={() => { if (open) close(); else { setOpen(true); setUnread(0); } }}>
        {open ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          : <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z" /><path d="M8 9.5h8M8 12.5h5" /></svg>}
        {!open && unread > 0 && <span>{unread}</span>}
      </button>
    </>
  );
}
