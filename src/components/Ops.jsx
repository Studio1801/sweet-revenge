import React, { useEffect, useMemo, useRef, useState } from 'react';
import { KEYS, read, write, subscribe } from '../store.js';
import { GOOGLE_REVIEWS, reviewState, saveReviews } from '../reviews.js';
import { money, cents, first, initials, ST, Dot, Ring, Num, BusyButton, shortDate, MONTHS, DOW, TODAY, isPast, sortKey, mdLabel, addDays, sameDay, Switch, useExit, groupSlots, piecesOf } from './Dashboard.jsx';
import { LOCATIONS, dayLabel } from '../menu.js';

/* ======================================================================
   INBOX: email, texts and Facebook in one place, per order
   ====================================================================== */
const PH = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#FBE1EF"/><circle cx="60" cy="62" r="30" fill="#F2BFDF"/><circle cx="60" cy="62" r="30" fill="none" stroke="#C22A8E" stroke-width="4"/><path d="M40 60q10-12 20 0t20 0" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/></svg>');
const CH = { email: ['Email', '#9E1F74'], text: ['Text', '#2E7D4F'], ig: ['Facebook', '#B7791F'], chat: ['Website chat', '#1D6E7A'] };
const QUICK = ['Yes, I can do that!', 'Confirmed, see you at the pickup.', 'What time will you come by?', 'Your pies are ready for pickup.', 'Mahalo!'];

export function Inbox({ orders, update: updOrder, setOpen, setComposeFor, setToast, chats = [], setChats, setShowNew }) {
  const chatOs = chats.map((c) => ({ id: 'c:' + c.id, sid: c.id, chat: true, name: c.name || 'Website visitor', item: 'Website chat', phone: c.contact || '', mail: c.msgs, status: 'request', m: 12, d: 7 }));
  const all = [...orders, ...chatOs];
  const update = (id, fn) => { if (String(id).startsWith('c:')) { const sid = id.slice(2); setChats((cs) => cs.map((c) => (c.id === sid ? { ...c, msgs: (typeof fn === 'function' ? fn({ mail: c.msgs }) : fn).mail || c.msgs } : c))); } else updOrder(id, fn); };
  const threads = all.filter((o) => (o.mail || []).length).map((o) => {
    const last = o.mail[o.mail.length - 1];
    return { o, last, ts: Math.max(...o.mail.map((m) => m.ts || 0)), unread: o.mail.filter((m) => m.dir === 'in' && m.unread).length };
  }).sort((a, b) => b.ts - a.ts);
  const [ch, setCh] = useState('all');
  const [q, setQ] = useState('');
  const list = threads.filter((t) => (ch === 'all' || (ch === 'unread' ? t.unread : t.o.mail.some((m) => (m.ch || 'email') === ch))) && (t.o.name + t.o.item).toLowerCase().includes(q.toLowerCase()));
  const [sel, setSel] = useState(() => (threads[0] ? threads[0].o.id : null));
  const cur = all.find((o) => o.id === sel);
  const lastIn = cur ? [...cur.mail].reverse().find((m) => m.dir === 'in') : null;
  const [rch, setRch] = useState('text');
  const [body, setBody] = useState('');
  const endRef = useRef(null);
  useEffect(() => { if (cur && cur.mail.some((m) => m.unread)) update(cur.id, (x) => ({ mail: x.mail.map((m) => ({ ...m, unread: false })) })); if (lastIn) setRch(lastIn.ch || 'email'); }, [sel]);
  useEffect(() => { endRef.current && endRef.current.scrollIntoView({ block: 'end', behavior: 'smooth' }); }, [sel, cur && cur.mail.length]);
  const send = () => {
    if (!body.trim() || !cur) return;
    const ts = Date.now();
    if (cur.chat) {
      update(cur.id, (x) => ({ mail: [...x.mail, { id: 'i' + ts, ts, ch: 'chat', dir: 'out', at: 'Just now', st: 'Delivered', body: body.trim() }] }));
      write(KEYS.chatOut, [...(read(KEYS.chatOut, []) || []), { sid: cur.sid, body: body.trim(), ts }].slice(-200));
      setBody(''); return;
    }
    update(cur.id, (x) => ({ mail: [...x.mail, { id: 'i' + ts, ts, ch: rch, dir: 'out', at: 'Just now', st: 'Delivered', subj: rch === 'email' ? `Re: your pies for ${shortDate(x)}` : '', body: body.trim() }] }));
    setBody('');
    if (rch !== 'email') setTimeout(() => update(cur.id, (x) => ({ mail: [...x.mail, { id: 'r' + Date.now(), ts: Date.now(), ch: rch, dir: 'in', at: 'Just now', st: 'New', unread: sel !== cur.id, body: rch === 'ig' ? 'Amazing, thank you!!' : 'Perfect, mahalo Kathy!' }] })), 4200);
  };
  return (
    <div className="fd-fade">
      <div className="fd-head">
        <div><h1 className="fd-h1">Inbox</h1><p className="fd-sub">Website chat, email, texts and Facebook, filed under the order they belong to.</p></div>
        <input className="fd-search" placeholder="Search messages" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search messages" />
      </div>
      <div className="fd-inbox">
        <aside className="fd-ilist">
          <div className="fd-seg fd-seg-tight" style={{ margin: '0 0 10px' }}>{[['all', 'All'], ['unread', 'Unread'], ['chat', 'Chat'], ['text', 'Text'], ['ig', 'Facebook'], ['email', 'Email']].map(([k, l]) => <button key={k} type="button" aria-pressed={ch === k} onClick={() => setCh(k)}>{l}</button>)}</div>
          {list.length === 0 && <p className="fd-note">Nothing here.</p>}
          {list.map(({ o, last, unread }) => (
            <button key={o.id} type="button" className={'fd-ithread' + (sel === o.id ? ' on' : '')} onClick={() => setSel(o.id)}>
              <span className="fd-av">{initials(o.name)}</span>
              <span className="tx"><b>{o.name}{unread > 0 && <i className="fd-unread">{unread}</i>}</b><small>{(last.dir === 'out' ? 'You: ' : '') + last.body.replace(/\n+/g, ' ').slice(0, 64)}</small></span>
              <span className="meta"><em>{last.at.replace(/^Dec \d+, /, '')}</em><span className="fd-chdot" style={{ background: CH[last.ch || 'email'][1] }} title={CH[last.ch || 'email'][0]} /></span>
            </button>
          ))}
        </aside>
        <section className="fd-ichat">
          {cur ? (
            <>
              <header className="fd-ihead">
                <span style={{ minWidth: 0 }}><b>{cur.name}</b>{cur.chat ? <small>Website chat{cur.phone ? ` · ${cur.phone}` : ''}</small> : <small>{cur.item.split(',')[0]} · {shortDate(cur)} · <Dot status={cur.status} /></small>}</span>
                <span style={{ display: 'flex', gap: 8 }}>{cur.chat ? <button type="button" className="fd-btn sm primary" onClick={() => setShowNew(true)}>Make it an order</button> : <button type="button" className="fd-btn sm" onClick={() => setOpen(cur.id)}>Open order</button>}{cur.phone && /\d{7}/.test(cur.phone.replace(/\D/g, '')) && <a className="fd-btn sm" href={`tel:${cur.phone.replace(/[^\d]/g, '')}`}>Call</a>}</span>
              </header>
              <div className="fd-ibody">
                {cur.mail.map((m) => (
                  <div key={m.id} className={'fd-bub ' + m.dir}>
                    <span className="fd-bch" style={{ color: CH[m.ch || 'email'][1] }}>{CH[m.ch || 'email'][0]}{m.auto ? ', sent for you' : ''} · {m.at}</span>
                    {m.subj && (m.ch || 'email') === 'email' && <b className="subj">{m.subj}</b>}
                    <p>{m.body}</p>
                    {m.dir === 'out' && <span className="fd-bst">{m.st}</span>}
                  </div>
                ))}
                <div ref={endRef} />
              </div>
              <div className="fd-ireply">
                <div className="fd-pchips" style={{ marginBottom: 8 }}>{QUICK.map((t) => <button key={t} type="button" onClick={() => setBody(t)}>{t}</button>)}</div>
                <div className="fd-icompose">
                  {cur.chat ? <span className="fd-chsel" style={{ color: '#1D6E7A', fontWeight: 700 }}>Chat</span> : <select className="fd-chsel" value={rch} onChange={(e) => setRch(e.target.value)} aria-label="Send as">{Object.entries(CH).filter(([k]) => k !== 'chat').map(([k, [l]]) => <option key={k} value={k}>{l}</option>)}</select>}
                  <textarea rows={2} value={body} placeholder={cur.chat ? `Reply to ${first(cur.name)} in the website chat` : `Reply to ${first(cur.name)} by ${CH[rch][0].toLowerCase()}`} onChange={(e) => setBody(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send(); }} />
                  <button type="button" className="fd-btn primary" onClick={send} disabled={!body.trim()} style={{ opacity: body.trim() ? 1 : 0.5 }}>Send</button>
                </div>
                <p className="fd-note" style={{ margin: '6px 0 0' }}>⌘ Enter to send. <button type="button" className="fd-linkbtn" style={{ fontSize: 13 }} onClick={() => { setOpen(cur.id); setComposeFor({ id: cur.id, k: 'ask' }); }}>Use an email template</button>. Texts go out from the shop number. Facebook replies sync once your page is connected in Settings.</p>
              </div>
            </>
          ) : <div className="fd-empty" style={{ margin: 20 }}><p className="fd-serif" style={{ fontSize: 24, margin: 0 }}>Pick a conversation</p></div>}
        </section>
      </div>
    </div>
  );
}

/* ======================================================================
   KITCHEN: bake list and kitchen board
   ====================================================================== */
const RANGES = [['today', 'Today', 0, 0], ['three', 'Next 3 days', 0, 2], ['week', 'Next 7 days', 0, 6], ['two', 'Next 2 weeks', 0, 13], ['month', 'This month', 0, 29]];
const sizeText = (l) => (l.size && l.size !== 'Each' ? ` (${l.size})` : '');

export function BakePlan({ orders, setOpen }) {
  const [r, setR] = useState('two');
  const [, , a, b] = RANGES.find((x) => x[0] === r);
  const today = new Date(2026, 11, TODAY.d);
  const dates = Array.from({ length: b - a + 1 }, (_, i) => addDays(today, a + i));
  const live = orders.filter((o) => !o.declined && dates.some((d) => sameDay(o, d)));
  const list = live.filter((o) => ['baking', 'ready'].includes(o.status)).sort((x, y) => sortKey(x) - sortKey(y));
  const unconfirmed = live.filter((o) => o.status === 'request');
  const slots = groupSlots(list);
  const totals = {};
  list.forEach((o) => o.lines.forEach((l) => { const k = l.n + sizeText(l); totals[k] = (totals[k] || 0) + l.q; }));
  const pies = piecesOf(list);
  const kinds = Object.keys(totals).length;
  return (
    <div className="fd-fade">
      <div className="fd-head">
        <div><h1 className="fd-h1">Bake list</h1><p className="fd-sub">How many of each pie to make, and for which pickup. Built from your confirmed orders by itself.</p></div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <div className="fd-seg" style={{ flex: 'none' }}>{RANGES.map(([k, l]) => <button key={k} type="button" aria-pressed={r === k} onClick={() => setR(k)}>{l}</button>)}</div>
          <button type="button" className="fd-btn primary" onClick={() => window.print()}>Print bake sheet</button>
        </div>
      </div>
      <div className="fd-tiles">
        {[['#C22A8E', 'Orders', list.length, `${unconfirmed.length} still to confirm`], ['#4F1439', 'Pies to bake', pies, `${kinds} different pies`], ['#B7791F', 'Pickups', slots.length, 'Days and places'], ['#2E7D4F', 'Boxed already', list.filter((o) => o.status === 'ready').length, 'Marked ready']].map(([c, t, v, s]) => (
          <div className="fd-tile" key={t}><span className="fd-dot" style={{ color: '#4A1F3B' }}><i style={{ background: c }} />{t}</span><span className="fd-serif" style={{ fontSize: 32, lineHeight: 1.2 }}><Num v={v} /></span><small>{s}</small></div>
        ))}
      </div>
      <div className="fd-split" style={{ marginTop: 16, alignItems: 'start' }}>
        <section className="fd-box">
          <h2 className="fd-serif fd-h2">By pickup <small>What goes in the boxes</small></h2>
          {slots.length === 0 && <p className="fd-note">Nothing to bake in this window.</p>}
          {slots.map((s) => {
            const tot = {}; s.orders.forEach((o) => o.lines.forEach((l) => { const k = l.n + sizeText(l); tot[k] = (tot[k] || 0) + l.q; }));
            return (
              <div key={s.key} className="fd-pday">
                <h3>{s.m === TODAY.m && s.d === TODAY.d ? 'Today' : dayLabel(s.m, s.d, true)} · {LOCATIONS[s.loc].name} · {s.to ? `${s.time} to ${s.to}` : s.time}</h3>
                <p className="fd-note" style={{ margin: '0 0 6px' }}>{Object.entries(tot).map(([k, n]) => `${n} ${k}`).join(', ')}</p>
                {s.orders.map((o) => (
                  <button type="button" key={o.id} className="fd-ptask" onClick={() => setOpen(o.id)}>
                    <span className="fd-chk" aria-hidden="true" /><span><b>{o.name}</b><small>{o.item}</small></span><Dot status={o.status} />
                  </button>
                ))}
              </div>
            );
          })}
        </section>
        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <section className="fd-box">
            <h2 className="fd-serif fd-h2">Pies to bake</h2>
            {Object.keys(totals).length === 0 && <p className="fd-note">None in this window.</p>}
            {Object.entries(totals).sort((x, y) => y[1] - x[1]).map(([k, n]) => (
              <div className="fd-row" key={k}><span><b>{k}</b></span><span className="fd-count">{n}×</span></div>
            ))}
          </section>
          <section className="fd-box">
            <h2 className="fd-serif fd-h2">Not confirmed yet</h2>
            {unconfirmed.map((o) => (
              <button key={o.id} type="button" className="fd-row fd-rowbtn" onClick={() => setOpen(o.id)}>
                <span><b>{o.name}</b><small>{o.item}</small></span><span style={{ fontSize: 13, color: '#B7791F', fontWeight: 700 }}>{dayLabel(o.m, o.d)}</span>
              </button>
            ))}
            {unconfirmed.length === 0 && <p className="fd-note">Everything is confirmed.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}

const STAGES = [['bake', 'To bake'], ['baked', 'Baked, cooling'], ['boxed', 'Boxed']];

export function Board({ orders, update, advance, setOpen, setToast }) {
  const [over, setOver] = useState(null);
  const today = new Date(2026, 11, TODAY.d);
  const days = Array.from({ length: 14 }, (_, i) => addDays(today, i));
  const list = orders.filter((o) => ['baking', 'ready'].includes(o.status) && !o.declined && days.some((d) => sameDay(o, d))).sort((a, b) => sortKey(a) - sortKey(b));
  const stageOf = (o) => o.stage || (o.status === 'ready' ? 'boxed' : 'bake');
  const move = (o, st) => {
    if (stageOf(o) === st) return;
    update(o.id, { stage: st });
    if (st === 'boxed' && o.status === 'baking') advance(o);
    else if (st !== 'boxed' && o.status === 'ready') update(o.id, { status: 'baking' });
    else setToast(`${first(o.name)}: ${STAGES.find((s) => s[0] === st)[1].toLowerCase()}.`);
  };
  const when = (o) => { const d = dateOfO(o); const diff = Math.round((d - today) / 864e5); return diff === 0 ? 'Today' : diff === 1 ? 'Tomorrow' : dayLabel(o.m, o.d); };
  return (
    <div className="fd-fade">
      <div className="fd-head">
        <div><h1 className="fd-h1">Kitchen board</h1><p className="fd-sub">Every confirmed order for the next two weeks, from oven to box. Drag a card, or tap the arrow to move it along.</p></div>
      </div>
      <div className="fd-kb">
        {STAGES.map(([k, l], si) => {
          const col = list.filter((o) => stageOf(o) === k);
          return (
            <section key={k} className={'fd-kcol' + (over === k ? ' over' : '')} onDragOver={(e) => { e.preventDefault(); setOver(k); }} onDragLeave={() => setOver(null)} onDrop={(e) => { e.preventDefault(); setOver(null); const o = orders.find((x) => String(x.id) === e.dataTransfer.getData('text/plain')); if (o) move(o, k); }}>
              <h2><span>{l}</span><i>{col.length}</i></h2>
              {col.length === 0 && <p className="fd-kempty">Drop an order here</p>}
              {col.map((o) => (
                <article key={o.id} className="fd-kcard" draggable onDragStart={(e) => e.dataTransfer.setData('text/plain', String(o.id))}>
                  <header><span className={'fd-when' + (when(o) === 'Today' ? ' hot' : '')}>{when(o)}, {o.time}</span></header>
                  <button type="button" className="fd-kname" onClick={() => setOpen(o.id)}>{o.name}</button>
                  <p>{o.item}</p>
                  <ul className="fd-kdet">
                    <li>{LOCATIONS[o.loc].name}</li>
                    <li>{o.paid ? 'Paid' : `${money(o.total)} due at pickup`}</li>
                  </ul>
                  <footer>
                    {si > 0 && <button type="button" aria-label={`Move back to ${STAGES[si - 1][1]}`} onClick={() => move(o, STAGES[si - 1][0])}>‹</button>}
                    {si < STAGES.length - 1 && <button type="button" className="fwd" onClick={() => move(o, STAGES[si + 1][0])}>{STAGES[si + 1][1]} ›</button>}
                  </footer>
                </article>
              ))}
            </section>
          );
        })}
      </div>
    </div>
  );
}
const dateOfO = (o) => new Date(o.m <= 6 ? 2027 : 2026, o.m - 1, o.d);


/* ======================================================================
   COUNTER: register, today's pickups, catalog
   ====================================================================== */
function PayModal({ amount, title, onDone, onClose }) {
  const [out, close] = useExit(onClose);
  const [m, setM] = useState(null);
  const [st, setSt] = useState('pick');
  const [given, setGiven] = useState('');
  const card = () => { setM('card'); setSt('wait'); setTimeout(() => setSt('ok'), 1700); };
  const g = Number(given) || 0;
  return (
    <div className={'fd-overlay center' + (out ? ' out' : '')} onClick={close}>
      <div className="fd-modal" role="dialog" aria-modal="true" aria-label="Take payment" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="fd-round sm" aria-label="Close" style={{ float: 'right' }} onClick={close}>×</button>
        <p style={{ margin: 0, fontSize: 13.5, fontWeight: 700, color: '#C22A8E' }}>{title}</p>
        <p className="fd-serif" style={{ margin: '4px 0 14px', fontSize: 48, lineHeight: 1 }}>{cents(amount)}</p>
        {st === 'pick' && (
          <div className="fd-paygrid">
            <button type="button" onClick={card}><b>Card</b><small>Tap, insert or swipe</small></button>
            <button type="button" onClick={() => { setM('cash'); setSt('cash'); }}><b>Cash</b><small>Work out the change</small></button>
            <button type="button" onClick={() => { setM('zelle'); setSt('zelle'); }}><b>Zelle or Cash App</b><small>Show the shop code</small></button>
          </div>
        )}
        {st === 'wait' && <div className="fd-reader"><span className="pulse" /><b>Waiting for the card</b><small>Ask them to tap or insert. Works with Stripe Terminal or Tap to Pay on iPhone, set up during onboarding.</small></div>}
        {st === 'cash' && (
          <div>
            <div className="fd-pchips">{[amount, 20, 50, 100].filter((x, i) => i === 0 || x > amount).map((x) => <button key={x} type="button" aria-pressed={g === x} onClick={() => setGiven(String(x))}>{x === amount ? 'Exact' : '$' + x}</button>)}</div>
            <label className="fd-price" style={{ marginTop: 10, width: 'fit-content' }}><span aria-hidden="true">$</span><input inputMode="decimal" value={given} placeholder="Cash given" onChange={(e) => setGiven(e.target.value.replace(/[^\d.]/g, ''))} style={{ width: 140 }} /></label>
            <p style={{ fontSize: 18, margin: '12px 0' }}>{g >= amount ? <>Change due <b className="fd-serif" style={{ fontSize: 28, fontWeight: 400 }}>{cents(Math.round((g - amount) * 100) / 100)}</b></> : <span className="muted">Enter what they hand you.</span>}</p>
            <button type="button" className="fd-btn primary" disabled={g < amount} style={{ opacity: g >= amount ? 1 : 0.5 }} onClick={() => setSt('ok')}>Done, cash in drawer</button>
          </div>
        )}
        {st === 'zelle' && (
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="fd-qr" aria-hidden="true">{Array.from({ length: 49 }, (_, i) => <i key={i} style={{ opacity: (i * 7 + (i % 5) * 3) % 3 ? 1 : 0 }} />)}</div>
            <div style={{ flex: 1, minWidth: 180 }}><p style={{ margin: '0 0 10px', fontSize: 14.5 }}>Have them scan to pay the shop, then check your phone for the payment.</p><button type="button" className="fd-btn primary" onClick={() => setSt('ok')}>Payment received</button></div>
          </div>
        )}
        {st === 'ok' && (
          <div className="fd-paid">
            <svg viewBox="0 0 52 52" className="fd-check" aria-hidden="true"><circle cx="26" cy="26" r="24" /><path d="M15 27l7 7 15-16" /></svg>
            <p className="fd-serif" style={{ fontSize: 26, margin: '8px 0 4px' }}>Paid{m === 'card' ? ' by card' : m === 'cash' ? ' in cash' : ''}</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center', marginTop: 12 }}>
              <button type="button" className="fd-btn" onClick={() => onDone(m, 'text')}>Text receipt</button>
              <button type="button" className="fd-btn" onClick={() => onDone(m, 'email')}>Email receipt</button>
              <button type="button" className="fd-btn primary" onClick={() => onDone(m, null)}>No receipt</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function Register({ catalog, setCatalog, sales, setSales, setToast }) {
  const items = catalog.filter((c) => c.pos);
  const cats = ['All', ...Array.from(new Set(items.map((c) => c.cat)))];
  const [cat, setCat] = useState('All');
  const [q, setQ] = useState('');
  const [cart, setCart] = useState([]);
  const [disc, setDisc] = useState(0);
  const [tax, setTax] = useState(false);
  const [pay, setPay] = useState(false);
  const [pop, setPop] = useState(null);
  const shown = items.filter((c) => (cat === 'All' || c.cat === cat) && c.n.toLowerCase().includes(q.toLowerCase()));
  const add = (c) => { if (c.stock <= 0) { setToast(`${c.n} is out of stock.`); return; } const inCart = (cart.find((x) => x.id === c.id) || { q: 0 }).q; if (inCart >= c.stock) { setToast(`Only ${c.stock} ${c.n} left.`); return; } setCart(inCart ? cart.map((x) => (x.id === c.id ? { ...x, q: x.q + 1 } : x)) : [...cart, { id: c.id, n: c.n, p: c.p, q: 1 }]); setPop(c.id); setTimeout(() => setPop(null), 280); };
  const sub = cart.reduce((a, c) => a + c.p * c.q, 0);
  const off = Math.round(sub * disc) / 100;
  const tx = tax ? Math.round((sub - off) * 8.875) / 100 : 0;
  const total = Math.round((sub - off + tx) * 100) / 100;
  const todays = sales.filter((s) => s.day === TODAY.d && s.m === TODAY.m);
  const done = (method, receipt) => {
    setSales([{ id: 's' + Date.now(), m: TODAY.m, day: TODAY.d, at: new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }), items: cart.map((c) => [c.n, c.q]), total, method, kind: 'Register' }, ...sales]);
    setCatalog(catalog.map((c) => { const l = cart.find((x) => x.id === c.id); return l ? { ...c, stock: Math.max(0, c.stock - l.q) } : c; }));
    setCart([]); setDisc(0); setPay(false);
    setToast(`Sale saved, ${cents(total)}.${receipt ? ` Receipt ${receipt === 'text' ? 'texted' : 'emailed'}.` : ''}`);
  };
  return (
    <div className="fd-fade">
      <div className="fd-head">
        <div><h1 className="fd-h1">Register</h1><p className="fd-sub">Ring up walk-ins. Same items and stock as your online shop.</p></div>
        <div className="fd-strip"><span><small>Today</small><b><Num v={todays.length} /> sales</b></span><span><small>Taken in</small><b><Num v={todays.reduce((a, s) => a + s.total, 0)} f={cents} /></b></span></div>
      </div>
      <div className="fd-pos">
        <section>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
            <input className="fd-search" placeholder="Search items" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search items" />
            <div className="fd-pchips">{cats.map((c) => <button key={c} type="button" aria-pressed={cat === c} onClick={() => setCat(c)}>{c}</button>)}</div>
          </div>
          <div className="fd-tiles2">
            {shown.map((c) => (
              <button key={c.id} type="button" className={'fd-item' + (c.stock <= 0 ? ' out' : '') + (pop === c.id ? ' pop' : '')} onClick={() => add(c)}>
                {c.img ? <img src={PH} alt="" /> : <span className="ph">{initials(c.n)}</span>}
                <b>{c.n}</b>
                <span><em>{cents(c.p)}</em><small>{c.stock <= 0 ? 'Out' : `${c.stock} left`}</small></span>
              </button>
            ))}
          </div>
        </section>
        <aside className="fd-ticket">
          <h2 className="fd-serif" style={{ margin: 0, fontSize: 24 }}>Current sale</h2>
          {cart.length === 0 ? <p className="fd-note">Tap items to add them.</p> : (
            <ul>
              {cart.map((c) => (
                <li key={c.id} className="fd-tline">
                  <span><b>{c.n}</b><small>{cents(c.p)} each</small></span>
                  <span className="fd-pm"><button type="button" aria-label={`One less ${c.n}`} onClick={() => setCart(cart.map((x) => (x.id === c.id ? { ...x, q: x.q - 1 } : x)).filter((x) => x.q > 0))}>−</button><b style={{ minWidth: 22, textAlign: 'center', alignSelf: 'center', fontSize: 14 }}>{c.q}</b><button type="button" aria-label={`One more ${c.n}`} onClick={() => add(catalog.find((x) => x.id === c.id))}>+</button></span>
                  <b className="amt">{cents(Math.round(c.p * c.q * 100) / 100)}</b>
                </li>
              ))}
            </ul>
          )}
          <div className="fd-pchips" style={{ marginTop: 10 }}>{[0, 10, 15].map((d) => <button key={d} type="button" aria-pressed={disc === d} onClick={() => setDisc(d)}>{d ? `${d}% off` : 'No discount'}</button>)}<button type="button" aria-pressed={tax} onClick={() => setTax(!tax)}>Sales tax 8.875%</button></div>
          <div className="fd-sum">
            <div><span>Subtotal</span><b>{cents(sub)}</b></div>
            {off > 0 && <div><span>Discount</span><b>−{cents(off)}</b></div>}
            {tax && <div><span>Tax</span><b>{cents(tx)}</b></div>}
            <div className="tot"><span>Total</span><b className="fd-serif"><Num v={total} f={cents} /></b></div>
          </div>
          <button type="button" className="fd-btn primary fd-charge" disabled={!cart.length} onClick={() => setPay(true)}>Charge {cents(total)}</button>
          {cart.length > 0 && <button type="button" className="fd-linkbtn" style={{ marginTop: 6 }} onClick={() => setCart([])}>Clear sale</button>}
          {todays.length > 0 && (
            <>
              <h3 className="fd-ed-h">Today's sales</h3>
              {todays.slice(0, 5).map((s) => <div key={s.id} className="fd-row"><span><b>{s.items.map(([n, q]) => `${q} ${n}`).join(', ')}</b><small>{s.at}, {s.method}</small></span><b>{cents(s.total)}</b></div>)}
            </>
          )}
        </aside>
      </div>
      {cart.length > 0 && <button type="button" className="fd-mcharge" onClick={() => setPay(true)}><span>{cart.reduce((x, c) => x + c.q, 0)} items</span><b>Charge {cents(total)}</b></button>}
      {pay && <PayModal amount={total} title="Walk-in sale" onClose={() => setPay(false)} onDone={done} />}
    </div>
  );
}

export function Pickups({ orders, update, setOpen, setToast }) {
  const [pay, setPay] = useState(null);
  const confirmed = orders.filter((o) => ['baking', 'ready', 'done'].includes(o.status) && !o.declined && !isPast(o));
  const dates = [...new Set(confirmed.map((o) => `${o.m}-${o.d}`))].sort((a, b) => sortKey({ m: +a.split('-')[0], d: +a.split('-')[1] }) - sortKey({ m: +b.split('-')[0], d: +b.split('-')[1] })).slice(0, 4);
  const bal = (o) => (o.paid ? 0 : o.total);
  const hand = (o, m) => { update(o.id, (x) => ({ status: 'done', paid: true, log: [...(x.log || []), [`Picked up${m ? `, paid ${cents(x.total)} by ${m}` : ''}`, `Dec ${TODAY.d}`]] })); setPay(null); setToast(`${first(o.name)} has their pies. Thank you note goes out tomorrow.`); };
  return (
    <div className="fd-fade">
      <div className="fd-head"><div><h1 className="fd-h1">Pickups</h1><p className="fd-sub">The next pickup days, by spot. Collect what's left, hand it over, done.</p></div></div>
      {dates.length === 0 && <p className="fd-note" style={{ marginTop: 22 }}>No confirmed pickups coming up.</p>}
      {dates.map((k) => {
        const [m, d] = k.split('-').map(Number);
        const ls = confirmed.filter((o) => o.m === m && o.d === d);
        return (
          <section key={k} style={{ marginTop: 22 }}>
            <h2 className="fd-serif" style={{ margin: '0 0 10px', fontSize: 26 }}>{m === TODAY.m && d === TODAY.d ? 'Today' : dayLabel(m, d, true)} <span style={{ fontFamily: "'Hanken Grotesk', sans-serif", fontSize: 14, color: '#8A446E' }}>{ls.length} handover{ls.length === 1 ? '' : 's'}</span></h2>
            {groupSlots(ls).map((s) => (
              <div key={s.key} style={{ marginBottom: 14 }}>
                <p className="fd-note" style={{ margin: '0 0 6px', fontWeight: 700, color: '#7A3C63' }}>{LOCATIONS[s.loc].long}, {s.to ? `${s.time} to ${s.to}` : s.time}</p>
                <div className="fd-plist">
                  {s.orders.map((o) => {
                    const b = bal(o), dn = o.status === 'done';
                    return (
                      <div key={o.id} className={'fd-pick' + (dn ? ' done' : '')}>
                        <span className="time fd-serif">{piecesOf([o])} pie{piecesOf([o]) === 1 ? '' : 's'}</span>
                        <button type="button" className="who" onClick={() => setOpen(o.id)}><b>{o.name}</b><small>{o.item}</small></button>
                        <span className="how">{o.phone}</span>
                        <Dot status={o.status} />
                        <span className="due">{dn ? 'Paid' : b > 0 ? <b style={{ color: '#B7791F' }}>{cents(b)} due</b> : <b style={{ color: '#2E7D4F' }}>Paid</b>}</span>
                        {!dn && (b > 0 ? <button type="button" className="fd-btn sm gold" onClick={() => setPay(o)}>Collect {cents(b)}</button> : <button type="button" className="fd-btn sm green" onClick={() => hand(o)}>Hand over</button>)}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </section>
        );
      })}
      {pay && <PayModal amount={bal(pay)} title={`Payment from ${pay.name}`} onClose={() => setPay(null)} onDone={(m) => hand(pay, m)} />}
    </div>
  );
}

export function Catalog({ catalog, setCatalog, setToast }) {
  const [add, setAdd] = useState({ n: '', cat: 'Sweet', p: '' });
  const set = (id, patch) => setCatalog(catalog.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const cats = Array.from(new Set(catalog.map((c) => c.cat)));
  return (
    <div className="fd-fade">
      <div className="fd-head"><div><h1 className="fd-h1">Catalog</h1><p className="fd-sub">The pies you sell at the counter at pickups and the farmers market. Stock goes down with every sale you ring up.</p></div></div>
      <div className="fd-tablewrap" style={{ marginTop: 20 }}>
        <table className="fd-table">
          <thead><tr><th>Item</th><th>Category</th><th className="r">Price</th><th>Stock</th><th>Register</th></tr></thead>
          <tbody>
            {catalog.map((c) => (
              <tr key={c.id} style={{ cursor: 'default' }}>
                <td><span style={{ display: 'flex', alignItems: 'center', gap: 10 }}>{c.img ? <img src={PH} alt="" style={{ width: 38, height: 38, borderRadius: 9, objectFit: 'cover' }} /> : <span className="fd-av" style={{ borderRadius: 9, width: 38, height: 38 }}>{initials(c.n)}</span>}<input className="fd-qlabel" style={{ margin: 0 }} value={c.n} aria-label="Item name" onChange={(e) => set(c.id, { n: e.target.value })} /></span></td>
                <td>{c.cat}</td>
                <td className="r"><label className="fd-mini">$<input value={c.p} aria-label={`Price of ${c.n}`} onChange={(e) => set(c.id, { p: Number(e.target.value.replace(/[^\d.]/g, '')) || 0 })} /></label></td>
                <td><span className="fd-pm" style={{ alignItems: 'center' }}><button type="button" aria-label="Less stock" onClick={() => set(c.id, { stock: Math.max(0, c.stock - 1) })}>−</button><b style={{ minWidth: 30, textAlign: 'center', fontSize: 14, color: c.stock <= 0 ? '#C22A8E' : c.stock <= 3 ? '#B7791F' : undefined }}>{c.stock}</b><button type="button" aria-label="More stock" onClick={() => set(c.id, { stock: c.stock + 1 })}>+</button></span></td>
                <td><Switch on={c.pos} label={`${c.n} on the register`} onClick={() => set(c.id, { pos: !c.pos })} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <form className="fd-box fd-addrow" onSubmit={(e) => { e.preventDefault(); if (!add.n.trim() || !Number(add.p)) return; setCatalog([...catalog, { id: 'c' + Date.now(), n: add.n.trim(), cat: add.cat, p: Number(add.p), stock: 10, pos: true, online: false, img: null }]); setAdd({ n: '', cat: add.cat, p: '' }); setToast('Item added to the register.'); }}>
        <b>Add an item</b>
        <input className="fd-in" placeholder="Name" value={add.n} onChange={(e) => setAdd({ ...add, n: e.target.value })} />
        <select className="fd-in" value={add.cat} onChange={(e) => setAdd({ ...add, cat: e.target.value })}>{cats.map((c) => <option key={c}>{c}</option>)}</select>
        <input className="fd-in" placeholder="Price" inputMode="decimal" value={add.p} onChange={(e) => setAdd({ ...add, p: e.target.value.replace(/[^\d.]/g, '') })} />
        <button type="submit" className="fd-btn primary">Add</button>
      </form>
    </div>
  );
}

/* ======================================================================
   PAYMENTS
   ====================================================================== */
export function Payments({ orders, update, sales, setOpen, setToast }) {
  const [filter, setFilter] = useState('all');
  const [refund, setRefund] = useState(null);
  const [link, setLink] = useState({ amt: '', what: '', who: '' });
  const [made, setMade] = useState(null);
  const tx = useMemo(() => {
    const t = [];
    orders.forEach((o) => {
      if (o.declined || o.status === 'request' || !o.paid || !o.total) return;
      t.push({ id: 'o' + o.id, d: o.status === 'done' ? o.d : Math.max(1, TODAY.d - 1), m: o.status === 'done' ? o.m : TODAY.m, who: o.name, kind: o.kind === 'weekly' ? 'Weekly' : 'Holiday', how: o.via === 'At a pickup' || o.status === 'done' && !o.mail?.length && o.kind === 'weekly' ? 'Cash or card' : 'Card', amt: o.total, oid: o.id, ref: o.refunded });
    });
    sales.forEach((s) => t.push({ id: s.id, d: s.day, m: s.m, who: 'Walk-up', kind: 'Register', how: s.method === 'card' ? 'Card' : s.method === 'cash' ? 'Cash' : 'Zelle', amt: s.total }));
    return t.sort((a, b) => b.m - a.m || b.d - a.d);
  }, [orders, sales]);
  const dec = tx.filter((t) => t.m === 12 && !t.ref);
  const collected = dec.reduce((a, t) => a + t.amt, 0);
  const upcoming = orders.filter((o) => ['baking', 'ready'].includes(o.status) && !o.declined && o.total);
  const prepaid = upcoming.filter((o) => o.paid);
  const toCollect = upcoming.filter((o) => !o.paid);
  const fees = Math.round(dec.filter((t) => t.how === 'Card').reduce((a, t) => a + t.amt * 0.029 + 0.3, 0) * 100) / 100;
  const shown = tx.filter((t) => filter === 'all' || (filter === 'refunds' ? t.ref : t.kind === filter));
  return (
    <div className="fd-fade">
      <div className="fd-head">
        <div><h1 className="fd-h1">Payments</h1><p className="fd-sub">Online pre-orders, pay-at-pickup and register sales in one place.</p></div>
        <div className="fd-stripe"><i />Card payments <small>Demo only. Real card processing is set up during launch.</small></div>
      </div>
      <div className="fd-tiles">
        {[['#2E7D4F', 'Collected in December', collected, `${dec.length} payments, ${cents(fees)} in card fees`], ['#4F1439', 'Paid, waiting for pickup', prepaid.reduce((a, o) => a + o.total, 0), `${prepaid.length} orders`], ['#B7791F', 'To collect at pickup', toCollect.reduce((a, o) => a + o.total, 0), `${toCollect.length} orders`], ['#1D6E7A', 'Sample payout', Math.round(collected * 0.18), 'Shown for the demo']].map(([c, t, v, s]) => (
          <div className="fd-tile" key={t}><span className="fd-dot" style={{ color: '#4A1F3B' }}><i style={{ background: c }} />{t}</span><span className="fd-serif" style={{ fontSize: 32, lineHeight: 1.2 }}><Num v={v} f={money} /></span><small>{s}</small></div>
        ))}
      </div>
      <div className="fd-split" style={{ marginTop: 16, alignItems: 'start' }}>
        <section className="fd-box">
          <h2 className="fd-serif fd-h2">To collect at pickup <small>Orders that haven't paid yet</small></h2>
          {toCollect.sort((a, b) => sortKey(a) - sortKey(b)).map((o) => (
            <div className="fd-row" key={o.id}>
              <button type="button" className="fd-rowbtn" style={{ flex: 1, textAlign: 'left' }} onClick={() => setOpen(o.id)}><b>{o.name}</b><small>{shortDate(o)} · {LOCATIONS[o.loc].name}</small></button>
              <b style={{ minWidth: 70, textAlign: 'right' }}>{cents(o.total)}</b>
              <button type="button" className="fd-btn sm" onClick={() => { update(o.id, (x) => ({ paid: true, log: [...(x.log || []), ['Marked paid', `Dec ${TODAY.d}`]] })); setToast(`${first(o.name)}'s order marked paid.`); }}>Mark paid</button>
            </div>
          ))}
          {toCollect.length === 0 && <p className="fd-note">Everyone has paid.</p>}
        </section>
        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <section className="fd-box">
            <h2 className="fd-serif fd-h2">Payment link</h2>
            <p className="fd-note" style={{ marginTop: 0 }}>For a text order, a last minute extra, or anything off the form.</p>
            {made ? (
              <div className="fd-linkout">
                <code>{made}</code>
                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <button type="button" className="fd-btn sm primary" onClick={() => { navigator.clipboard?.writeText(made); setToast('Link copied.'); }}>Copy</button>
                  <button type="button" className="fd-btn sm" onClick={() => setToast(`Link texted${link.who ? ' to ' + link.who : ''}.`)}>Text it</button>
                  <button type="button" className="fd-btn sm" onClick={() => { setMade(null); setLink({ amt: '', what: '', who: '' }); }}>New link</button>
                </div>
              </div>
            ) : (
              <div className="fd-form2" style={{ marginTop: 0 }}>
                <label>Amount<input className="fd-in" inputMode="decimal" placeholder="$" value={link.amt} onChange={(e) => setLink({ ...link, amt: e.target.value.replace(/[^\d.]/g, '') })} /></label>
                <label>For<input className="fd-in" placeholder="Name" value={link.who} onChange={(e) => setLink({ ...link, who: e.target.value })} /></label>
                <label className="span2">What it's for<input className="fd-in" placeholder="2 pot pies for Wednesday at Blaisdell" value={link.what} onChange={(e) => setLink({ ...link, what: e.target.value })} /></label>
                <div className="span2"><BusyButton className="fd-btn primary" disabled={!Number(link.amt)} onClick={() => setMade(`pay.example.com/${Math.random().toString(36).slice(2, 8)}`)}>Create {Number(link.amt) ? cents(Number(link.amt)) + ' ' : ''}link</BusyButton></div>
              </div>
            )}
            <p className="fd-note">Sample link. It becomes real once card payments are connected.</p>
          </section>
        </div>
      </div>
      <div className="fd-head" style={{ marginTop: 28 }}><h2 className="fd-serif" style={{ margin: 0, fontSize: 28 }}>Transactions</h2></div>
      <div className="fd-subtabs">{[['all', 'All'], ['Holiday', 'Holiday'], ['Weekly', 'Weekly'], ['Register', 'Register'], ['refunds', 'Refunds']].map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l} <span>{tx.filter((t) => k === 'all' || (k === 'refunds' ? t.ref : t.kind === k)).length}</span></button>)}</div>
      <div className="fd-tablewrap">
        <table className="fd-table">
          <thead><tr><th>Date</th><th>Customer</th><th>Type</th><th>Paid by</th><th className="r">Amount</th><th>Status</th><th /></tr></thead>
          <tbody>
            {shown.slice(0, 40).map((t) => (
              <tr key={t.id} style={{ cursor: t.oid ? 'pointer' : 'default' }} onClick={() => t.oid && setOpen(t.oid)}>
                <td>{MONTHS[t.m - 1]} {t.d}</td><td><b>{t.who}</b></td><td>{t.kind}</td><td>{t.how}</td><td className="r">{cents(Math.round(t.amt * 100) / 100)}</td>
                <td>{t.ref ? <span className="fd-dot" style={{ color: '#9E1F74' }}><i style={{ background: '#9E1F74' }} />Refunded</span> : <span className="fd-dot" style={{ color: '#2E7D4F' }}><i style={{ background: '#2E7D4F' }} />Paid</span>}</td>
                <td onClick={(e) => e.stopPropagation()}>{t.oid && !t.ref && <button type="button" className="fd-linkbtn" onClick={() => setRefund(t)}>Refund</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {refund && <RefundModal t={refund} onClose={() => setRefund(null)} onDone={(amt) => { update(refund.oid, (x) => ({ refunded: true, log: [...(x.log || []), [`Refunded ${cents(amt)}`, `Dec ${TODAY.d}`]] })); setRefund(null); setToast(`Refund of ${cents(amt)} on its way. It lands in 5 to 10 days.`); }} />}
    </div>
  );
}

function RefundModal({ t, onClose, onDone }) {
  const [out, close] = useExit(onClose);
  const [amt, setAmt] = useState(String(t.amt));
  const [why, setWhy] = useState('Customer cancelled');
  return (
    <div className={'fd-overlay center' + (out ? ' out' : '')} onClick={close}>
      <div className="fd-modal" role="dialog" aria-modal="true" aria-label="Refund" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="fd-round sm" aria-label="Close" style={{ float: 'right' }} onClick={close}>×</button>
        <h2 className="fd-serif" style={{ margin: 0, fontSize: 30 }}>Refund {t.who}</h2>
        <p className="fd-note">{t.kind} of {cents(t.amt)} on {MONTHS[t.m - 1]} {t.d}, paid by {t.how.toLowerCase()}.</p>
        <div className="fd-form2">
          <label>Amount<input className="fd-in" value={amt} inputMode="decimal" onChange={(e) => setAmt(e.target.value.replace(/[^\d.]/g, ''))} /></label>
          <label>Reason<select className="fd-in" value={why} onChange={(e) => setWhy(e.target.value)}>{['Customer cancelled', 'Changed the date', 'Something went wrong', 'Other'].map((x) => <option key={x}>{x}</option>)}</select></label>
        </div>
        <div className="fd-warn">Refunds can't be undone. Card fees from the original payment aren't returned.</div>
        <div style={{ display: 'flex', gap: 10, marginTop: 14 }}>
          <BusyButton className="fd-btn danger" disabled={!(Number(amt) > 0 && Number(amt) <= t.amt)} onClick={() => onDone(Number(amt))}>Refund {Number(amt) ? cents(Number(amt)) : ''}</BusyButton>
          <button type="button" className="fd-btn" onClick={close}>Keep it</button>
        </div>
      </div>
    </div>
  );
}

/* ======================================================================
   MARKETING: reviews, campaigns, Google
   ====================================================================== */

const RV_TONES = [['#FBE1EF', '#9E1F74'], ['#E9E1F7', '#5B3E96'], ['#FCEBD6', '#8A4A16'], ['#DDEFE4', '#2F6A45'], ['#E1ECF7', '#2E5A86']];
const RV_MONTHS = [['Jul', 2], ['Aug', 3], ['Sep', 4], ['Oct', 3], ['Nov', 5], ['Dec', 9]];
function Stars({ n, size = 15 }) {
  return (
    <span className="rv-stars" aria-label={`${n} out of 5 stars`}>
      {[0, 1, 2, 3, 4].map((i) => (
        <svg key={i} width={size} height={size} viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.6l2.5 5.3 5.8.7-4.3 4 1.1 5.8L10 14.5l-5.1 2.9 1.1-5.8-4.3-4 5.8-.7z" fill={i < n ? '#E3A72F' : '#EAD9E4'} /></svg>
      ))}
    </span>
  );
}

export function Reviews({ auto, setAuto, setToast }) {
  const [st, setSt] = useState(reviewState);
  useEffect(() => subscribe((k) => { if (!k || k === KEYS.reviews) setSt(reviewState()); }), []);
  const save = (next) => { setSt(next); saveReviews(next); };
  const [reply, setReply] = useState(null);
  const [filter, setFilter] = useState('all');
  const rs = GOOGLE_REVIEWS.map((r) => ({ ...r, reply: st.replies[r.id] || null, on: !st.hidden.includes(r.id), pin: st.pinned === r.id }));
  const setReplyText = (id, v) => save({ ...st, replies: { ...st.replies, [id]: v } });
  const toggleShow = (r) => { save({ ...st, hidden: r.on ? [...st.hidden, r.id] : st.hidden.filter((x) => x !== r.id), pinned: r.on && r.pin ? null : st.pinned }); setToast(r.on ? `${r.name.split(' ')[0]}'s review is off your website.` : `${r.name.split(' ')[0]}'s review is on your website now.`); };
  const pin = (r) => { save({ ...st, pinned: r.id, hidden: st.hidden.filter((x) => x !== r.id) }); setToast(`${r.name.split(' ')[0]}'s review now leads the review wall on your website.`); };
  const dist = [[5, 79], [4, 6], [3, 1], [2, 0], [1, 1]];
  const sent = 31, left = 14, pct = Math.round((left / sent) * 100);
  const R = 46, C = 2 * Math.PI * R;
  const maxM = Math.max(...RV_MONTHS.map((m) => m[1]));
  const needs = rs.filter((r) => !r.reply).length;
  const onSite = rs.filter((r) => r.on).length;
  const shown = rs.filter((r) => filter === 'all' || (filter === 'reply' ? !r.reply : filter === 'on' ? r.on : !r.on));
  const feat = rs.find((r) => r.pin) || rs.find((r) => r.on) || rs[0];
  return (
    <div className="fd-fade">
      <div className="fd-head"><div><h1 className="fd-h1">Reviews</h1><p className="fd-sub">Your Google reviews, and the thank you notes that ask for them.</p></div>
        <button type="button" className="fd-btn" onClick={() => { navigator.clipboard?.writeText('g.page/r/sweetrevenge/review'); setToast('Review link copied. Put it on your receipts and Facebook.'); }}>Copy review link</button></div>

      <div className="rv-top">
        <section className="rv-score" aria-label="Google rating">
          <div className="rv-big">
            <p className="rv-num"><Num v={4.9} f={(n) => n.toFixed(1)} /></p>
            <Stars n={5} size={20} />
            <p className="rv-count">87 reviews on Google</p>
          </div>
          <div className="rv-dist">
            {dist.map(([st, n]) => (
              <div key={st} className="rv-bar"><span>{st}</span><i><b style={{ width: `${Math.max(n ? 2 : 0, (n / 87) * 100)}%` }} /></i><em>{n}</em></div>
            ))}
          </div>
          <div className="rv-months" aria-label="New reviews per month">
            <p className="rv-kick">New reviews by month</p>
            <div className="rv-mcols">
              {RV_MONTHS.map(([m, n], i) => (
                <div key={m} className={'rv-col' + (i === RV_MONTHS.length - 1 ? ' now' : '')}><em>{n}</em><i style={{ height: `${(n / maxM) * 100}%` }} /><span>{m}</span></div>
              ))}
            </div>
            <p className="rv-note"><b>+9 in December</b>, three times October. Most came from the thank you note after pickup.</p>
          </div>
        </section>

        <section className="rv-ask">
          <h2 className="fd-serif fd-h2">Asking for reviews</h2>
          <div className="rv-ring">
            <svg width="118" height="118" viewBox="0 0 118 118" aria-hidden="true">
              <circle cx="59" cy="59" r={R} fill="none" stroke="#F6E3EF" strokeWidth="11" />
              <circle cx="59" cy="59" r={R} fill="none" stroke="#C22A8E" strokeWidth="11" strokeLinecap="round" strokeDasharray={`${(C * pct) / 100} ${C}`} transform="rotate(-90 59 59)" />
            </svg>
            <div className="rv-ringtxt"><b>{pct}%</b><span>left a review</span></div>
            <ul className="rv-funnel">
              <li><b>{sent}</b> thank you notes sent in November</li>
              <li><b>{left}</b> turned into reviews</li>
              <li><b>Same day</b> is the usual wait</li>
            </ul>
          </div>
          <div className="fd-row" style={{ marginTop: 6 }}><span><b>Ask after every pickup</b><small>Thank you note with your review link, the next morning.</small></span><Switch on={!!auto.thx} label="Ask after every pickup" onClick={() => setAuto({ ...auto, thx: !auto.thx })} /></div>
          <div className="fd-row"><span><b>Only ask happy customers</b><small>Skip anyone who had a refund or a complaint.</small></span><Switch on label="Only ask happy customers" onClick={() => setToast('Kept on. You can change this during setup.')} /></div>
        </section>
      </div>

      <figure className="rv-feat">
        <img src={PH} alt="" />
        <div>
          <p className="rv-kick">Leads your website's review wall</p>
          <blockquote className="fd-serif">“{feat.text.length > 170 ? feat.text.slice(0, feat.text.lastIndexOf(' ', 165)) + '…' : feat.text}”</blockquote>
          <figcaption><Stars n={feat.stars} /> <b>{feat.name}</b> · {feat.when} on Google · <span>Pick another with the pin on any review below</span></figcaption>
        </div>
      </figure>

      <div className="rv-listhead">
        <h2 className="fd-serif" style={{ margin: 0, fontSize: 30 }}>Latest reviews</h2>
        <div className="fd-seg" style={{ flex: 'none' }}>
          {[['all', 'All'], ['on', `On website · ${onSite}`], ['off', `Hidden · ${rs.length - onSite}`], ['reply', `Needs a reply${needs ? ' · ' + needs : ''}`]].map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
        </div>
      </div>
      <div className="rv-sitebar">
        <span><b>Show your replies on the website</b><small>Your reply appears under the review on the homepage, like it does on Google.</small></span>
        <Switch on={st.showReplies} label="Show your replies on the website" onClick={() => save({ ...st, showReplies: !st.showReplies })} />
        <a className="rv-sitelink" href="/#reviews" target="_blank" rel="noreferrer">See it on your site ↗</a>
      </div>
      <div className="rv-list">
        {shown.map((rv, i) => {
          const tone = RV_TONES[GOOGLE_REVIEWS.indexOf(GOOGLE_REVIEWS.find((g) => g.id === rv.id)) % RV_TONES.length];
          const editing = reply === rv.id;
          return (
            <article key={rv.id} className={'rv-card' + (!rv.reply ? ' open' : '') + (!rv.on ? ' off' : '')}>
              <header>
                <span className="rv-av" style={{ background: tone[0], color: tone[1] }}>{initials(rv.name)}</span>
                <span className="rv-who"><b>{rv.name}</b><small>{rv.when} on Google{rv.tag ? ' · ' + rv.tag : ''}</small></span>
                {rv.isNew && !rv.on ? <span className="rv-flag new">New</span> : !rv.reply && <span className="rv-flag">Needs a reply</span>}
              </header>
              <Stars n={rv.stars} />
              <p className="rv-text">{rv.text}</p>
              {editing ? (
                <div style={{ marginTop: 12 }}>
                  <textarea className="fd-in" rows={3} defaultValue={rv.reply || `Thank you so much, ${rv.name.split(' ')[0]}! It was a joy to make. See you for the next one.`} id={'rv-' + rv.id} autoFocus />
                  <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                    <BusyButton className="fd-btn sm primary" onClick={() => { const v = document.getElementById('rv-' + rv.id).value.trim(); setReplyText(rv.id, v || null); setReply(null); setToast(v ? (rv.reply ? 'Reply updated on Google and your website.' : 'Reply posted to Google.') : 'Reply removed.'); }}>{rv.reply ? 'Save reply' : 'Post reply'}</BusyButton>
                    <button type="button" className="fd-btn sm" onClick={() => setReply(null)}>Cancel</button>
                    {rv.reply && <button type="button" className="fd-btn sm" style={{ marginLeft: 'auto' }} onClick={() => { setReplyText(rv.id, null); setReply(null); setToast('Reply removed from Google and your website.'); }}>Delete reply</button>}
                  </div>
                </div>
              ) : rv.reply ? (
                <div className="rv-bubble"><small>Your reply</small>{rv.reply}<button type="button" className="rv-edit" onClick={() => setReply(rv.id)}>Edit</button></div>
              ) : <button type="button" className="rv-replybtn" onClick={() => setReply(rv.id)}>Write a reply →</button>}
              <footer className="rv-foot">
                <label className="rv-show"><Switch on={rv.on} label={`Show ${rv.name} on the website`} onClick={() => toggleShow(rv)} /><span>{rv.on ? 'On your website' : 'Hidden from website'}</span></label>
                <button type="button" className={'rv-pin' + (rv.pin ? ' on' : '')} aria-pressed={rv.pin} title={rv.pin ? 'Leads the review wall' : 'Put this first on the website'} onClick={() => !rv.pin && pin(rv)}>
                  <svg width="14" height="14" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.6l2.5 5.3 5.8.7-4.3 4 1.1 5.8L10 14.5l-5.1 2.9 1.1-5.8-4.3-4 5.8-.7z" fill={rv.pin ? '#C22A8E' : 'none'} stroke="#C22A8E" strokeWidth="1.6" strokeLinejoin="round" /></svg>
                  {rv.pin ? 'Shown first' : 'Show first'}
                </button>
              </footer>
            </article>
          );
        })}
        {!shown.length && <p className="rv-empty fd-serif">Nothing here right now.</p>}
      </div>
    </div>
  );
}

const AUD = [['all', 'Everyone', 58], ['regulars', 'Weekly regulars', 22], ['holiday', 'Ordered for the holidays', 17], ['quiet', 'Quiet for 2+ months', 9]];
const START_CAMPAIGNS = [
  { id: 1, name: 'Holiday pre-orders are open', ch: 'Email and text', aud: 'Everyone', st: 'Sent', when: 'Dec 1', sent: 58, open: 41, orders: 9, rev: 640, msg: 'Holiday pre-orders are open. Pick up Dec 23, 24, 30 and 31.' },
  { id: 2, name: 'Weekly menu reminder', ch: 'Text', aud: 'Weekly regulars', st: 'Automatic', when: 'Every Friday, 9am', sent: 22, open: 22, orders: 11, rev: 420, msg: 'Hi {first}! This week\'s pies are up. Order by Monday noon for a Wednesday pickup.' },
  { id: 3, name: 'We miss you', ch: 'Email', aud: 'Quiet for 2+ months', st: 'Scheduled', when: 'Sat, Dec 12, 10am', sent: 0, open: 0, orders: 0, rev: 0, msg: "It's been a while! Here's what's on the weekly menu." },
  { id: 4, name: 'New Year pre-orders', ch: 'Email and text', aud: 'Everyone', st: 'Draft', when: 'Not scheduled', sent: 0, open: 0, orders: 0, rev: 0, msg: 'New Year pies are ready to pre-order. Pick up Dec 30 or 31.' }
];
const IDEAS = [
  ['ph', 'Valentine\'s Day', 'Feb 14', 'Send by Feb 1', 'Hi {first}! Valentine\'s Day pies are coming. Pre-order for pickup the week of Feb 14.'],
  ['ph', 'Pi Day', 'Mar 14', 'Send by Mar 7', 'Hi {first}! Pi Day is Mar 14. Pre-order your pies from Sweet Revenge.'],
  ['ph', 'Mother\'s Day', 'May 10', 'Send by Apr 28', 'Hi {first}! Mother\'s Day is May 10. Pre-order a pie for mom.'],
  ['ph', 'New pie', 'Any time', 'When it launches', 'Hi {first}! A new pie just hit the weekly menu. Order by Monday noon.']
];
const CH_ICON = { Email: 'M3 6.5h14v9H3z M3 7l7 5 7-5', Text: 'M4 5h12a1 1 0 0 1 1 1v7a1 1 0 0 1-1 1H9l-4 3v-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z' };
function ChIcons({ ch }) {
  return <span className="cp-ch">{['Email', 'Text'].filter((k) => ch.includes(k)).map((k) => <svg key={k} width="15" height="15" viewBox="0 0 20 20" aria-label={k}><path d={CH_ICON[k]} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" /></svg>)}{ch}</span>;
}

export function Campaigns({ setToast }) {
  const [cs, setCs] = useState(START_CAMPAIGNS);
  const [mk, setMk] = useState(null);
  const done = cs.filter((c) => c.sent > 0);
  const rev = done.reduce((a, c) => a + c.rev, 0), ords = done.reduce((a, c) => a + c.orders, 0);
  const maxRev = Math.max(...done.map((c) => c.rev), 1);
  const upcoming = [
    ...cs.filter((c) => c.st === 'Scheduled').map((c) => ['Dec', '12', c.name, 'Email to ' + c.aud.toLowerCase(), c]),
    ['Dec', '18', 'Weekly menu reminder', 'Automatic text to weekly regulars', null],
    ...cs.filter((c) => c.st === 'Draft').slice(0, 1).map((c) => ['Jan', '27', c.name, 'Draft. Best sent 2 weeks before', c])
  ];
  return (
    <div className="fd-fade">
      <div className="fd-head"><div><h1 className="fd-h1">Campaigns</h1><p className="fd-sub">Bring people back for holidays, weekly menus and new pies. Sent from Sweet Revenge.</p></div>
        <button type="button" className="fd-btn primary" onClick={() => setMk({ name: '', aud: 'regulars', ch: 'text', msg: 'Hi {first}! New pies are on the weekly menu at Sweet Revenge. Order by Monday noon.', when: 'now' })}>New campaign</button></div>

      <div className="rv-top">
        <section className="rv-score cp-hero">
          <div className="cp-big">
            <p className="rv-kick">Sales from campaigns since October</p>
            <p className="rv-num cp-money"><Num v={rev + 0} f={money} /></p>
            <div className="cp-mini">
              <span><b>{ords}</b>orders</span><span><b>71%</b>opened</span><span><b>1</b>unsubscribed</span>
            </div>
          </div>
          <div className="cp-bars">
            <p className="rv-kick">What each one brought in</p>
            {done.map((c) => (
              <div key={c.id} className="cp-bar">
                <span>{c.name}<small>{c.orders} orders</small></span>
                <i><b style={{ width: `${(c.rev / maxRev) * 100}%` }} /></i>
                <em>{money(c.rev)}</em>
              </div>
            ))}
            <p className="rv-note" style={{ marginTop: 14 }}>The birthday text pays for itself every month. It runs on its own.</p>
          </div>
        </section>
        <section className="rv-ask">
          <h2 className="fd-serif fd-h2">Coming up</h2>
          <ol className="cp-cal">
            {upcoming.map(([m, d, t, sub, c], i) => (
              <li key={i}>
                <span className="cp-date"><small>{m}</small><b>{d}</b></span>
                <span className="cp-what"><b>{t}</b><small>{sub}</small></span>
                {c && c.st === 'Draft' && <button type="button" className="rv-replybtn" style={{ margin: 0 }} onClick={() => setMk({ name: c.name, aud: 'all', ch: 'both', msg: "Hi {first}! New Year pies are ready to pre-order.", when: 'later', id: c.id })}>Finish →</button>}
              </li>
            ))}
          </ol>
        </section>
      </div>

      <div className="rv-listhead"><h2 className="fd-serif" style={{ margin: 0, fontSize: 30 }}>Your campaigns</h2></div>
      <div className="cp-grid">
        {cs.map((c) => {
          const pct = c.sent ? Math.round((c.open / c.sent) * 100) : 0;
          return (
            <article key={c.id} className={'cp-card ' + c.st.toLowerCase()}>
              <div className="cp-img"><img src={PH} alt="" /><span className={'fd-cst ' + c.st.toLowerCase()}>{c.st}</span></div>
              <div className="cp-body">
                <ChIcons ch={c.ch} />
                <h3 className="fd-serif">{c.name}</h3>
                <p className="cp-when">{c.st === 'Sent' ? 'Sent ' : ''}{c.when} · {c.aud}</p>
                {c.msg && <p className="cp-msg">{c.msg.replace('{first}', 'Sumbo')}</p>}
                {c.sent > 0 ? (
                  <div className="cp-stats">
                    <div className="cp-open"><span>{pct}% {c.ch === 'Text' ? 'delivered' : 'opened'}</span><i><b style={{ width: pct + '%' }} /></i></div>
                    <span><b>{c.sent}</b>sent</span><span><b>{c.orders}</b>orders</span><span><b>{money(c.rev)}</b>sales</span>
                  </div>
                ) : (
                  <div className="cp-actions">
                    {c.st === 'Draft' && <button type="button" className="fd-btn sm primary" onClick={() => setMk({ name: c.name, aud: 'all', ch: 'both', msg: "Hi {first}! New Year pies are ready to pre-order.", when: 'later', id: c.id })}>Finish and send</button>}
                    {c.st === 'Scheduled' && <button type="button" className="fd-btn sm" onClick={() => { setCs(cs.map((x) => (x.id === c.id ? { ...x, st: 'Draft', when: 'Not scheduled' } : x))); setToast('Unscheduled. Saved as a draft.'); }}>Unschedule</button>}
                    {c.st === 'Scheduled' && <span className="cp-reach">Goes to 9 people</span>}
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>

      <div className="rv-listhead"><h2 className="fd-serif" style={{ margin: 0, fontSize: 30 }}>Ideas for next</h2><small className="fd-note">Tap one to start with the message written</small></div>
      <div className="cp-ideas">
        {IDEAS.map(([img, t, d, by, msg]) => (
          <button key={t} type="button" className="cp-idea" onClick={() => setMk({ name: t, aud: 'all', ch: 'both', msg, when: 'later' })}>
            <img src={PH} alt="" />
            <span><b className="fd-serif">{t}</b><small>{d} · {by}</small></span>
          </button>
        ))}
      </div>
      {mk && <CampaignModal c={mk} onClose={() => setMk(null)} onSend={(c) => { const a = AUD.find((x) => x[0] === c.aud); const idea = IDEAS.find((x) => x[1] === c.name); const old = cs.find((x) => x.id === c.id); const row = { id: c.id || Date.now(), name: c.name || 'New campaign', ch: c.ch === 'both' ? 'Email and text' : c.ch === 'text' ? 'Text' : 'Email', aud: a[1], st: c.when === 'now' ? 'Sent' : 'Scheduled', when: c.when === 'now' ? `Dec ${TODAY.d}` : 'Sat, Dec 12, 10am', sent: c.when === 'now' ? a[2] : 0, open: 0, orders: 0, rev: 0, img: (old && old.img) || (idea && idea[0]) || 'tasting-box', msg: c.msg }; setCs(c.id ? cs.map((x) => (x.id === c.id ? row : x)) : [row, ...cs]); setMk(null); setToast(c.when === 'now' ? `Sent to ${a[2]} people.` : 'Scheduled for Saturday at 10am.'); }} />}
    </div>
  );
}

function CampaignModal({ c: c0, onClose, onSend }) {
  const [out, close] = useExit(onClose);
  const [c, setC] = useState(c0);
  const a = AUD.find((x) => x[0] === c.aud);
  const preview = c.msg.replace('{first}', 'Sumbo');
  return (
    <div className={'fd-overlay center' + (out ? ' out' : '')} onClick={close}>
      <div className="fd-modal wide" role="dialog" aria-modal="true" aria-label="New campaign" onClick={(e) => e.stopPropagation()}>
        <button type="button" className="fd-round sm" aria-label="Close" style={{ float: 'right' }} onClick={close}>×</button>
        <h2 className="fd-serif" style={{ margin: 0, fontSize: 30 }}>{c.id ? c.name : 'New campaign'}</h2>
        <div className="fd-cmk">
          <div>
            <label className="fd-lab">Name<input className="fd-in" value={c.name} placeholder="Valentine's pies" onChange={(e) => setC({ ...c, name: e.target.value })} /></label>
            <p className="fd-lab">Who gets it</p>
            <div className="fd-pchips">{AUD.map(([k, l, n]) => <button key={k} type="button" aria-pressed={c.aud === k} onClick={() => setC({ ...c, aud: k })}>{l} <small>{n}</small></button>)}</div>
            <p className="fd-lab">Send by</p>
            <div className="fd-seg">{[['text', 'Text'], ['email', 'Email'], ['both', 'Both']].map(([k, l]) => <button key={k} type="button" aria-pressed={c.ch === k} onClick={() => setC({ ...c, ch: k })}>{l}</button>)}</div>
            <label className="fd-lab">Message<textarea className="fd-in" rows={5} value={c.msg} onChange={(e) => setC({ ...c, msg: e.target.value })} /></label>
            <p className="fd-note" style={{ margin: '4px 0 0' }}>{'{first}'} fills in each first name. {c.msg.length} characters{c.ch !== 'email' && c.msg.length > 160 ? ', sends as 2 texts' : ''}. Texts include "Reply STOP to opt out".</p>
            <p className="fd-lab">When</p>
            <div className="fd-seg">{[['now', 'Send now'], ['later', 'Saturday 10am']].map(([k, l]) => <button key={k} type="button" aria-pressed={c.when === k} onClick={() => setC({ ...c, when: k })}>{l}</button>)}</div>
          </div>
          <div className="fd-phone" aria-label="Preview">
            <span className="notch" />
            <p className="from">Sweet Revenge Honolulu</p>
            <div className="bub">{preview}<br /><small>Reply STOP to opt out</small></div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, marginTop: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          <BusyButton className="fd-btn primary" onClick={() => onSend(c)}>{c.when === 'now' ? `Send to ${a[2]} people` : 'Schedule'}</BusyButton>
          <button type="button" className="fd-btn" onClick={close}>Save as draft</button>
        </div>
      </div>
    </div>
  );
}

const G_STATS = [['Profile views', 2940, 12, [38, 42, 40, 47, 51, 49, 58]], ['Website clicks', 214, 18, [20, 22, 25, 24, 28, 31, 34]], ['Calls', 96, 9, [10, 12, 11, 13, 14, 13, 16]], ['Directions', 131, -4, [22, 21, 20, 19, 20, 18, 17]]];
function Spark({ pts, up }) {
  const mx = Math.max(...pts), mn = Math.min(...pts), w = 84, h = 28;
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${(i / (pts.length - 1)) * w} ${h - 3 - ((v - mn) / (mx - mn || 1)) * (h - 6)}`).join(' ');
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true"><path d={d} fill="none" stroke={up ? '#F2C766' : '#F3C9E3'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}

export function Google({ setToast }) {
  const [chk, setChk] = useState({ hours: true, photos: true, site: true, xmas: false, products: false, posts: false });
  const ITEMS = [['hours', 'Opening hours', 'Pickup days and times'], ['photos', 'Photos', 'Add a new pie photo every week'], ['site', 'Website and order link', 'sweetrevengehonolulu.com'], ['xmas', 'Christmas hours', 'Dec 24 until 2pm, closed Dec 25'], ['products', 'Products', 'Show pies, tasting box and sugar flowers on Google'], ['posts', 'Weekly post', 'Keeps your profile active']];
  const done = Object.values(chk).filter(Boolean).length;
  const [post, setPost] = useState('Holiday pies are ready to pre-order. Pickup Dec 23, 24, 30 and 31 in Honolulu.');
  const [pimg, setPimg] = useState('ph');
  const TERMS = [['pie shop honolulu', 0, 0], ['pot pie honolulu', 0, 0], ['holiday pies oahu', 0, 0], ['pie wagon hawaii', 0, 0], ['lilikoi chiffon pie', 0, 0]];
  const pct = Math.round((done / ITEMS.length) * 100);
  return (
    <div className="fd-fade">
      <div className="fd-head"><div><h1 className="fd-h1">Google and search</h1><p className="fd-sub">How people find you on Google Maps and Search, and what to fix next.</p></div><span className="fd-stripe"><i />Google profile verified <small>Demo data</small></span></div>

      <section className="rv-score gg-stats" aria-label="Last 28 days on Google">
        <p className="rv-kick" style={{ gridColumn: '1/-1' }}>Last 28 days on Google</p>
        {G_STATS.map(([t, v, d, pts]) => (
          <div key={t} className="gg-stat">
            <small>{t}</small>
            <b className="fd-serif"><Num v={v} /></b>
            <span className={d >= 0 ? 'up' : 'down'}>{d >= 0 ? '▲' : '▼'} {Math.abs(d)}%</span>
            <Spark pts={pts} up={d >= 0} />
          </div>
        ))}
      </section>

      <div className="gg-row">
        <section className="gg-maps" aria-label="How you look on Google Maps">
          <p className="rv-kick" style={{ color: '#C22A8E' }}>How you look on Google Maps</p>
          <div className="gg-card">
            <div className="gg-photos"><img src={PH} alt="" /><img src={PH} alt="" /><img src={PH} alt="" /></div>
            <div className="gg-info">
              <h3>Sweet Revenge Honolulu</h3>
              <p className="gg-rate"><b>Sample</b> <Stars n={5} size={13} /> <span>(your rating)</span></p>
              <p>Pie shop · Honolulu, HI</p>
              <p><span className="gg-open">Open</span> · Pickup days only</p>
              <div className="gg-btns">{['Directions', 'Call', 'Website', 'Order'].map((b, i) => <span key={b} className={i === 3 ? 'on' : ''}>{b}</span>)}</div>
            </div>
          </div>
          <p className="gg-note">The <b>Order</b> button opens your pre-order page. Numbers appear here once Google is connected.</p>
        </section>
        <section className="rv-ask gg-strength">
          <div style={{ display: 'flex', gap: 18, alignItems: 'center' }}>
            <Ring pct={done / ITEMS.length} size={104} stroke={11}><span className="fd-serif" style={{ fontSize: 28 }}>{pct}%</span></Ring>
            <div><h2 className="fd-serif" style={{ margin: 0, fontSize: 28 }}>Profile strength</h2><p className="fd-note" style={{ margin: '4px 0 0' }}>{ITEMS.length - done ? `${ITEMS.length - done} things left. Complete profiles show up more on Maps.` : 'All done. Keep posting weekly.'}</p></div>
          </div>
          <div className="gg-checks">
            {ITEMS.map(([k, t, s]) => (
              <div className={'gg-check' + (chk[k] ? ' on' : '')} key={k}>
                <span className="gg-tick" aria-hidden="true">{chk[k] ? <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.5 6.3l2.2 2.2 4.8-5" fill="none" stroke="#fff" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}</span>
                <span><b>{t}</b><small>{s}</small></span>
                {!chk[k] && <BusyButton className="fd-btn sm primary" onClick={() => { setChk({ ...chk, [k]: true }); setToast(`${t} updated on Google.`); }}>Fix it</BusyButton>}
              </div>
            ))}
          </div>
        </section>
      </div>

      <div className="gg-row two">
        <section className="rv-ask">
          <h2 className="fd-serif fd-h2" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>Where you rank <small className="fd-note">Last 28 days</small></h2>
          <div className="gg-ranks">
            {TERMS.map(([t, r, d]) => (
              <div className="gg-rank" key={t}>
                <span className={'gg-pos' + (r <= 3 ? ' top' : r <= 10 ? ' mid' : '')}>{r}</span>
                <span className="gg-term"><b>{t}</b><i><b style={{ left: `${Math.min(100, ((r - 1) / 19) * 100)}%` }} /></i></span>
                <small className={d > 0 ? 'up' : d < 0 ? 'down' : ''}>{d > 0 ? `▲ ${d}` : d < 0 ? `▼ ${-d}` : 'Same'}</small>
              </div>
            ))}
          </div>
          <p className="fd-note" style={{ margin: '12px 0 0' }}>Gold means top 3, the spots people actually tap.</p>
        </section>
        <section className="rv-ask">
          <h2 className="fd-serif fd-h2">Post to Google</h2>
          <div className="gg-post">
            <img src={PH} alt="" />
            <div>
              <p className="gg-from"><span className="gg-logo" />Sweet Revenge Honolulu <small>· Just now</small></p>
              <textarea className="gg-ta" rows={4} value={post} onChange={(e) => setPost(e.target.value)} aria-label="Post text" />
              <span className="gg-cta">Order online</span>
            </div>
          </div>
          <div className="gg-pick">
            {['ph'].map((im) => <button key={im} type="button" aria-pressed={pimg === im} aria-label={im.replace(/-/g, ' ')} onClick={() => setPimg(im)}><img src={PH} alt="" /></button>)}
            <BusyButton className="fd-btn primary sm" style={{ marginLeft: 'auto' }} onClick={() => { setChk({ ...chk, posts: true }); setToast('Posted to your Google profile.'); }}>Post</BusyButton>
          </div>
          <div className="gg-health">
            {[['Speed on phones', 96, '96/100'], ['Pages on Google', 100, '6 of 6'], ['Visits this month', 78, '1,284 · up 18%']].map(([t, v, l]) => (
              <div key={t}><small>{t}</small><b>{l}</b><i><b style={{ width: v + '%' }} /></i></div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ======================================================================
   SETTINGS
   ====================================================================== */
const INTEG = [
  ['stripe', 'Stripe', 'Card payments and payouts', true],
  ['google', 'Google Business', 'Reviews, hours and posts', true],
  ['ig', 'Facebook', 'Messages in your Inbox, post new pies', false],
  ['qb', 'QuickBooks', 'Send sales and fees to your books', false],
  ['square', 'Square', 'Bring over past customers and items', false],
  ['gcal', 'Google Calendar', 'Pickups and deliveries on your phone calendar', false],
  ['resend', 'Email sending', 'Emails go out from orders@sweetrevengehonolulu.com', false]
];

export function Settings({ setToast, auto, setAuto }) {
  const [team, setTeam] = useState([['Owner', 'Owner', 'Everything']]);
  const [inv, setInv] = useState('');
  const [con, setCon] = useState(Object.fromEntries(INTEG.map((i) => [i[0], i[3] ? 'on' : 'off'])));
  const [modal, setModal] = useState(null);
  const [notif, setNotif] = useState({ req: true, pay: true, sum: true, low: false });
  return (
    <div className="fd-fade">
      <div className="fd-head"><div><h1 className="fd-h1">Settings</h1><p className="fd-sub">Your shop, your team, and the apps it talks to.</p></div></div>
      <div className="fd-split" style={{ marginTop: 20, alignItems: 'start' }}>
        <div style={{ display: 'grid', gap: 16 }}>
          <section className="fd-box">
            <h2 className="fd-serif fd-h2">Connected apps</h2>
            <div className="fd-integ">
              {INTEG.map(([k, n, d]) => (
                <div key={k} className="fd-ig">
                  <span className="lg">{n[0]}</span>
                  <span style={{ flex: 1, minWidth: 0 }}><b>{n}</b><small>{d}</small></span>
                  {con[k] === 'on' ? <span className="fd-dot" style={{ color: '#2E7D4F' }}><i style={{ background: '#2E7D4F' }} />Connected</span> : con[k] === 'req' ? <span className="fd-dot" style={{ color: '#B7791F' }}><i style={{ background: '#B7791F' }} />Setting up</span> : <button type="button" className="fd-btn sm" onClick={() => setModal([k, n, d])}>Connect</button>}
                </div>
              ))}
            </div>
          </section>
          <section className="fd-box">
            <h2 className="fd-serif fd-h2">Team</h2>
            {team.map(([n, r, a], i) => (
              <div className="fd-row" key={n + i}><span style={{ display: 'flex', gap: 10, alignItems: 'center' }}><span className="fd-av">{initials(n)}</span><span><b>{n}</b><small>{r}. Sees: {a}</small></span></span>{i > 0 && <button type="button" className="fd-linkbtn" onClick={() => { setTeam(team.filter((_, j) => j !== i)); setToast(`${n} removed.`); }}>Remove</button>}</div>
            ))}
            <form style={{ display: 'flex', gap: 8, marginTop: 10 }} onSubmit={(e) => { e.preventDefault(); if (!/.+@.+\..+/.test(inv)) return; setTeam([...team, [inv.split('@')[0], 'Invited', 'Kitchen and register']]); setInv(''); setToast('Invite sent.'); }}>
              <input className="fd-in" placeholder="Email to invite a helper" value={inv} onChange={(e) => setInv(e.target.value)} />
              <button type="submit" className="fd-btn primary">Invite</button>
            </form>
          </section>
        </div>
        <div style={{ display: 'grid', gap: 16, alignContent: 'start' }}>
          <section className="fd-box">
            <h2 className="fd-serif fd-h2">Text me when</h2>
            {[['req', 'A new weekly order comes in'], ['pay', 'A payment lands'], ['sum', 'Tomorrow\'s list, every night at 8pm'], ['low', 'A pie sells out']].map(([k, l]) => <div className="fd-row" key={k}><span><b>{l}</b></span><Switch on={notif[k]} label={l} onClick={() => setNotif({ ...notif, [k]: !notif[k] })} /></div>)}
          </section>
          <section className="fd-box">
            <h2 className="fd-serif fd-h2">Automatic messages</h2>
            <p className="fd-note" style={{ marginTop: 0 }}>{Object.values(auto).filter(Boolean).length} of {Object.keys(auto).length} on. Change them from This week.</p>
          </section>
          <section className="fd-box">
            <h2 className="fd-serif fd-h2">Your data</h2>
            <div className="fd-row"><span><b>Orders and customers</b><small>Download everything as a spreadsheet, any time.</small></span><button type="button" className="fd-btn sm" onClick={() => setToast('Use Download sheet in All orders for now. Full export comes with setup.')}>Export</button></div>
            <div className="fd-row"><span><b>Help</b><small>Questions or changes? Text your web team.</small></span><a className="fd-btn sm" href="sms:15102299053">Text us</a></div>
          </section>
        </div>
      </div>
      {modal && <ConnectModal it={modal} onClose={() => setModal(null)} onReq={() => { setCon({ ...con, [modal[0]]: 'req' }); setModal(null); setToast(`${modal[1]} setup requested. We'll finish it with you.`); }} />}
    </div>
  );
}

function ConnectModal({ it, onClose, onReq }) {
  const [out, close] = useExit(onClose);
  const what = { ig: ['Read and answer messages from the Inbox', 'Match messages to orders by name and phone', 'Post new pies in two taps'], qb: ['Daily sales, deposits and refunds go to QuickBooks', 'Card fees recorded on their own', 'No more copying numbers'], square: ['Bring over customers and past orders', 'Copy your item list and prices', 'Keep using your Square reader if you like'], gcal: ['Every pickup and delivery on your phone calendar', 'Changes update by themselves', 'Share with your team'], resend: ['Emails go out from your own address', 'Replies land in your inbox and here', 'Delivered and opened status on every email'] }[it[0]] || ['Connects in a few minutes', 'Nothing changes for your customers', 'Turn it off any time'];
  return (
    <div className={'fd-overlay center' + (out ? ' out' : '')} onClick={close}>
      <div className="fd-modal" role="dialog" aria-modal="true" aria-label={`Connect ${it[1]}`} onClick={(e) => e.stopPropagation()}>
        <button type="button" className="fd-round sm" aria-label="Close" style={{ float: 'right' }} onClick={close}>×</button>
        <span className="fd-ig" style={{ border: 0, padding: 0 }}><span className="lg big">{it[1][0]}</span></span>
        <h2 className="fd-serif" style={{ margin: '12px 0 0', fontSize: 30 }}>Connect {it[1]}</h2>
        <p className="fd-note" style={{ marginTop: 4 }}>{it[2]}.</p>
        <ul className="fd-what">{what.map((w) => <li key={w}>{w}</li>)}</ul>
        <p className="fd-note">This one needs your login, so we connect it with you on a short call. It takes about 10 minutes.</p>
        <div style={{ display: 'flex', gap: 10, marginTop: 12 }}><BusyButton className="fd-btn primary" onClick={onReq}>Set it up with us</BusyButton><button type="button" className="fd-btn" onClick={close}>Not now</button></div>
      </div>
    </div>
  );
}
