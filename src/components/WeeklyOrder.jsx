import React, { useEffect, useMemo, useRef, useState } from 'react';
import { push } from '../store.js';
import { LOCATIONS, slotWindow, dayLabel, money, dateFor } from '../menu.js';
import { PieImg, slotsFor } from './SiteExtras.jsx';

/* Weekly order: pick pies, pick a pickup, add details. The pie box on the side
   fills up as you go. Orders land in the dashboard as "New order" for Kathy. */
const digits = (s) => s.replace(/\D/g, '');
const left = (it) => Math.max(0, (it.cap || 0) - (it.sold || 0));
const MIN_DELIVERY = 5;
const SLOTS_IN_BOX = 12;

function Thumb({ it }) {
  return <span className="wo-thumb"><PieImg it={it} /></span>;
}

export default function WeeklyOrder({ pre, phone }) {
  const items = pre.items.filter((i) => i.menu === 'weekly' && i.on);
  const slots = [...slotsFor(pre, 'weekly')].sort((a, b) => a.m - b.m || a.d - b.d || String(a.from).localeCompare(String(b.from)));
  const cats = ['All', ...Array.from(new Set(items.map((i) => i.cat)))];
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState({});
  const [how, setHow] = useState('pickup');
  const [f, setF] = useState({ name: '', phone: '', email: '', slot: '', address: '', note: '' });
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const [pop, setPop] = useState(null);
  const sideRef = useRef(null);
  const doneRef = useRef(null);
  // The confirmation is much shorter than the form it replaces: bring it to the top of the view.
  useEffect(() => {
    if (!done || !doneRef.current) return;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    doneRef.current.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
    doneRef.current.focus({ preventScroll: true });
  }, [done]);

  const lines = items.filter((i) => q[i.id] > 0).map((i) => ({ it: i, q: q[i.id] }));
  const count = lines.reduce((a, l) => a + l.q, 0);
  const total = lines.reduce((a, l) => a + l.q * l.it.sizes[0].p, 0);
  const slot = slots.find((s) => s.id === f.slot);
  const canDeliver = count >= MIN_DELIVERY;
  const delivering = how === 'deliver' && canDeliver;

  const need = [];
  if (!count) need.push('Add a pie');
  if (!slot) need.push(delivering ? 'Choose a delivery day' : 'Choose a pickup');
  if (delivering && !f.address.trim()) need.push('Add the delivery address');
  if (!f.name.trim()) need.push('Add your name');
  if (digits(f.phone).length < 7) need.push('Add your mobile');
  if (f.email.trim() && !/\S+@\S+\.\S+/.test(f.email)) need.push('Check your email');
  const ready = !need.length;
  const step = !count ? 1 : !slot ? 2 : 3;

  const pies = useMemo(() => lines.flatMap((l) => Array.from({ length: l.q }, (_, k) => ({ key: `${l.it.id}-${k}`, it: l.it }))), [q]);

  const add = (it, d) => {
    const n = Math.max(0, Math.min(left(it), (q[it.id] || 0) + d));
    setQ({ ...q, [it.id]: n });
    if (d > 0 && n > (q[it.id] || 0)) { setPop(it.id); setTimeout(() => setPop(null), 600); }
  };

  const send = () => {
    setTried(true);
    if (!ready || busy) { if (!ready && window.innerWidth < 980) document.getElementById('wo-steps')?.scrollIntoView({ behavior: 'smooth' }); return; }
    setBusy(true);
    setTimeout(() => {
      const out = lines.map((l) => ({ n: l.it.n, size: l.it.sizes[0].l, q: l.q, p: l.it.sizes[0].p }));
      const note = (delivering ? `DELIVERY REQUEST: ${f.address.trim()}. ` : '') + f.note.trim();
      push({ type: 'preorder', kind: 'weekly', name: f.name.trim(), phone: f.phone, email: f.email.trim(), note, slot: slot.id, m: slot.m, d: slot.d, loc: slot.loc, from: slot.from, to: slot.to, lines: out, total, paid: false });
      setDone({ slot, lines: out, total, delivering, name: f.name.trim().split(' ')[0] });
      setBusy(false);
    }, 900);
  };

  const reset = () => { setDone(null); setQ({}); setTried(false); setF({ ...f, slot: '', address: '', note: '' }); setHow('pickup'); };

  if (!items.length) return <p className="wo-empty">This week's menu is not posted yet. Check back soon, or text {phone}.</p>;

  if (done) {
    const L = LOCATIONS[done.slot.loc];
    return (
      <div className="wo-done" role="status" ref={doneRef} tabIndex={-1}>
        <svg className="wo-done-mark" width="52" height="52" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="25" /><path d="M16 27l7 7 13-15" /></svg>
        <p className="wo-kicker">Order sent</p>
        <h3>Mahalo, {done.name}!</h3>
        <p>Your pies are on Kathy's list. She will text you to confirm.</p>
        <div className="wo-done-card">
          <div><span>{done.delivering ? 'Delivery day' : 'Pickup'}</span><b>{dayLabel(done.slot.m, done.slot.d, true)}</b><small>{done.delivering ? 'We call when we are close' : `${L.long}, ${slotWindow(done.slot)}`}</small></div>
          <ul>{done.lines.map((l) => <li key={l.n}><span>{l.q} × {l.n}</span><b>{money(l.p * l.q)}</b></li>)}</ul>
          <div className="wo-done-total"><span>Pay at pickup</span><b>{money(done.total)}</b></div>
        </div>
        <button type="button" className="wo-ghost" onClick={reset}>Start another order</button>
      </div>
    );
  }

  return (
    <div className="wo">
      <div className="wo-main">
        <ol className="wo-steps" id="wo-steps" aria-label="Steps">
          {['Pick your pies', delivering ? 'Delivery day' : 'Pickup', 'Your details'].map((t, i) => (
            <li key={t} className={(step > i + 1 ? 'done ' : '') + (step === i + 1 ? 'on' : '')}><span>{step > i + 1 ? '✓' : i + 1}</span>{t}</li>
          ))}
        </ol>

        <section className="wo-block" aria-labelledby="wo-h1">
          <div className="wo-bh">
            <h3 id="wo-h1"><i>01</i>Pick your pies</h3>
            <div className="wo-cats" role="group" aria-label="Filter">{cats.map((c) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
          </div>
          <p className="wo-close">Orders close {pre.weeklyCutoff}.</p>
          <div className="wo-grid">
            {items.filter((i) => cat === 'All' || i.cat === cat).map((it) => {
              const n = q[it.id] || 0; const l = left(it); const out = l <= 0;
              return (
                <article key={it.id} className={'wo-card' + (n ? ' sel' : '') + (out ? ' out' : '') + (pop === it.id ? ' pop' : '')}>
                  <div className="wo-card-art"><PieImg it={it} />{n ? <span className="wo-badge">{n}</span> : null}</div>
                  <div className="wo-card-tx">
                    <h4>{it.n}</h4>
                    {it.note ? <p>{it.note}</p> : null}
                    <div className="wo-card-ft">
                      <b>{money(it.sizes[0].p)}</b>
                      {out ? <em>Sold out</em> : n ? (
                        <span className="wo-step"><button type="button" aria-label={`One less ${it.n}`} onClick={() => add(it, -1)}>−</button><b>{n}</b><button type="button" aria-label={`One more ${it.n}`} onClick={() => add(it, 1)} disabled={n >= l}>+</button></span>
                      ) : <button type="button" className="wo-add" onClick={() => add(it, 1)} aria-label={`Add ${it.n}`}>Add</button>}
                    </div>
                    {!out && l <= 5 ? <small className="wo-left">Only {l} left</small> : null}
                  </div>
                </article>
              );
            })}
          </div>
          {tried && !count ? <p className="wo-err" role="alert">Add at least one pie.</p> : null}
        </section>

        <section className="wo-block" aria-labelledby="wo-h2">
          <div className="wo-bh">
            <h3 id="wo-h2"><i>02</i>{delivering ? 'Delivery day' : 'Choose a pickup'}</h3>
            <div className="wo-how" role="radiogroup" aria-label="Pickup or delivery">
              <button type="button" role="radio" aria-checked={how === 'pickup'} onClick={() => setHow('pickup')}>Pick up</button>
              <button type="button" role="radio" aria-checked={how === 'deliver'} onClick={() => setHow('deliver')}>Delivery</button>
              <span className={'wo-how-pill' + (how === 'deliver' ? ' r' : '')} aria-hidden="true" />
            </div>
          </div>
          {how === 'deliver' && !canDeliver ? (
            <div className="wo-note warn">Friday delivery starts at {MIN_DELIVERY} pies, Honolulu only. Add {MIN_DELIVERY - count} more {MIN_DELIVERY - count === 1 ? 'pie' : 'pies'} to unlock it.<span className="wo-meter"><i style={{ width: `${(count / MIN_DELIVERY) * 100}%` }} /></span></div>
          ) : null}
          {delivering ? (
            <div className="wo-deliver">
              <label className="wo-field wide"><span>Delivery address</span><input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} placeholder="Street, unit, Honolulu" autoComplete="street-address" /></label>
              <p className="wo-note">Delivery is on Fridays and curbside. We call when we are nearby, someone meets us at the curb, and the driver does not carry change. We try to match a requested time but can't guarantee it.</p>
            </div>
          ) : null}
          <div className="wo-slots" role="radiogroup" aria-label="Pickup">
            {(delivering ? slots.filter((s, i) => dateFor(s.m, s.d).getDay() === 5 && slots.findIndex((x) => x.m === s.m && x.d === s.d) === i) : slots).map((s) => {
              const L = LOCATIONS[s.loc];
              return (
                <button key={s.id} type="button" role="radio" aria-checked={f.slot === s.id} className="wo-slot" onClick={() => setF({ ...f, slot: s.id })}>
                  <span className="wo-slot-d"><small>{dayLabel(s.m, s.d).split(' ')[0]}</small><b>{s.d}</b></span>
                  <span className="wo-slot-t"><b>{delivering ? 'Delivery' : L.name}</b><small>{delivering ? 'Honolulu, curbside' : slotWindow(s)}</small></span>
                  <span className="wo-radio" aria-hidden="true" />
                </button>
              );
            })}
          </div>
          {tried && !slot ? <p className="wo-err" role="alert">Choose a day.</p> : null}
        </section>

        <section className="wo-block" aria-labelledby="wo-h3">
          <div className="wo-bh"><h3 id="wo-h3"><i>03</i>Your details</h3></div>
          <div className="wo-fields">
            <label className={'wo-field' + (tried && !f.name.trim() ? ' bad' : '')}><span>Name</span><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Who is picking up?" autoComplete="name" /></label>
            <label className={'wo-field' + (tried && digits(f.phone).length < 7 ? ' bad' : '')}><span>Mobile</span><input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="808 555 0123" inputMode="tel" autoComplete="tel" /></label>
            <label className="wo-field"><span>Email <i>optional</i></span><input value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="For a copy of your order" type="email" autoComplete="email" /></label>
            <label className="wo-field"><span>Notes <i>optional</i></span><input value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Allergies, a birthday, a later time" /></label>
          </div>
        </section>
      </div>

      <aside className="wo-side" ref={sideRef} aria-label="Your pie box">
        <div className="wo-side-in">
          <div className="wo-side-h"><p>Your pie box</p><span>{count ? `${count} ${count === 1 ? 'pie' : 'pies'}` : 'Empty'}</span></div>
          <div className={'wo-box' + (count ? ' has' : '')} aria-hidden="true">
            <div className="wo-box-lid" />
            <div className="wo-box-in">
              {Array.from({ length: SLOTS_IN_BOX }, (_, i) => {
                const p = pies[i];
                return <span key={p ? p.key : 'e' + i} className={'wo-cell' + (p ? ' full' : '')}>{p ? <Thumb it={p.it} /> : null}</span>;
              })}
            </div>
            {pies.length > SLOTS_IN_BOX ? <span className="wo-more">+{pies.length - SLOTS_IN_BOX}</span> : null}
            {!count ? <p className="wo-box-empty">Add pies and watch your box fill up</p> : null}
          </div>

          {lines.length ? (
            <ul className="wo-lines">{lines.map((l) => (
              <li key={l.it.id}><span><b>{l.q}×</b> {l.it.n}</span><em>{money(l.q * l.it.sizes[0].p)}</em></li>
            ))}</ul>
          ) : null}

          <div className={'wo-when' + (slot ? ' on' : '')}>
            {slot ? (
              <>
                <span className="wo-when-d"><small>{dayLabel(slot.m, slot.d).split(' ')[0]}</small><b>{slot.d}</b></span>
                <span><b>{delivering ? 'Curbside delivery' : LOCATIONS[slot.loc].long}</b><small>{delivering ? (f.address.trim() || 'Add your address') : slotWindow(slot)}</small></span>
              </>
            ) : <span className="wo-when-e">{delivering ? 'No delivery day yet' : 'No pickup chosen yet'}</span>}
          </div>

          <div className="wo-total"><span>Pay at pickup</span><b key={total} className="tick">{money(total)}</b></div>
          <button type="button" className={'wo-send' + (busy ? ' busy' : '') + (ready ? ' ready' : '')} onClick={send} aria-disabled={!ready}>
            {busy ? 'Sending to Kathy' : ready ? 'Send my order' : need[0]}
          </button>
          <p className="wo-fine">Kathy confirms every order by text. Same-day? Call or text {phone} after you send.</p>
        </div>
      </aside>

      {count ? (
        <button type="button" className="wo-bar" onClick={() => sideRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
          <span className="wo-bar-pies">{pies.slice(0, 4).map((p) => <Thumb key={p.key} it={p.it} />)}</span>
          <span><b>{count} {count === 1 ? 'pie' : 'pies'}</b> · {money(total)}</span>
          <i>Review</i>
        </button>
      ) : null}
    </div>
  );
}
