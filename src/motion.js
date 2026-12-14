// One motion layer for the website and the dashboard.
// 1. Every button, tab and link-button gets a soft press and a spring release.
// 2. Every one-of-many control (segmented buttons, tabs, chips, filters) gets a selection
//    that glides between options instead of jumping.
// Both work from the DOM, so new screens get them without extra code.

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
const LINEAR_OK = typeof CSS !== 'undefined' && CSS.supports('transition-timing-function', 'linear(0, 1)');
export const SPRING = LINEAR_OK
  ? 'linear(0, 0.034 1.1%, 0.141 2.4%, 0.53 6.1%, 0.75 8.6%, 0.906 11.2%, 1.016 14%, 1.078 16.8%, 1.103 19.7%, 1.104 22.1%, 1.087 25%, 1.033 31.6%, 1.007 36.9%, 0.993 43.4%, 0.991 50.6%, 0.998 66%, 1)'
  : 'cubic-bezier(.34,1.56,.64,1)';
document.documentElement.style.setProperty('--spring-soft', SPRING);

/* ---------- press ---------- */
const PRESSABLE = 'button, [role=button], [role=tab], [role=switch], a.fd-btn, a.pill, a[class*="btn"], a[class*="cta"], .fd-card, .fd-item, label.fd-switch, summary';
const live = new WeakMap();
function pressable(t) {
  const el = t && t.closest && t.closest(PRESSABLE);
  if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true' || el.closest('[data-nopress]')) return null;
  return el;
}
function down(el) {
  if (reduce.matches || !el.animate) return;
  const w = el.offsetWidth || 1, h = el.offsetHeight || 1;
  const s = Math.max(0.94, 1 - Math.min(5 / w, 4 / h, 0.06));
  const prev = live.get(el); if (prev) prev.cancel();
  live.set(el, el.animate([{ scale: '1' }, { scale: String(s) }], { duration: 160, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }));
}
function up(el) {
  const prev = live.get(el);
  if (!prev) return;
  const from = getComputedStyle(el).scale;
  prev.cancel();
  const a = el.animate([{ scale: from === 'none' ? '1' : from }, { scale: '1' }], { duration: 560, easing: SPRING });
  live.set(el, null);
  a.onfinish = () => {};
}
document.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  const el = pressable(e.target);
  if (!el) return;
  down(el);
  const end = () => { up(el); window.removeEventListener('pointerup', end); window.removeEventListener('pointercancel', end); window.removeEventListener('dragstart', end); };
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end); window.addEventListener('dragstart', end);
}, { passive: true, capture: true });
document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { const el = pressable(document.activeElement); if (el && el === e.target) down(el); } }, true);
document.addEventListener('keyup', (e) => { if (e.key === 'Enter' || e.key === ' ') { const el = pressable(document.activeElement); if (el) up(el); } }, true);

/* ---------- gliding selection ---------- */
const ATTRS = ['aria-pressed', 'aria-selected', 'aria-checked'];
const SEL = ATTRS.map((a) => `:scope > [${a}]`).join(',');
const isOn = (b) => ATTRS.some((a) => b.getAttribute(a) === 'true');
const ready = new WeakSet();
const tracked = new Set();
function look(el) {
  const c = getComputedStyle(el);
  return { ul: c.textDecorationLine.includes('underline') && c.textDecorationColor !== 'rgba(0, 0, 0, 0)', ulc: c.textDecorationColor, ult: c.textDecorationThickness, ulo: c.textUnderlineOffset, bg: c.backgroundColor, img: c.backgroundImage, sh: c.boxShadow, bc: c.borderTopColor, bw: c.borderTopWidth, bbc: c.borderBottomColor, bbw: c.borderBottomWidth, r: c.borderRadius };
}
function sync(box) {
  if (!box.isConnected) { tracked.delete(box); return; }
  if (box.closest('[data-noslide]') || box.querySelector(':scope > .fd-ind')) return;
  const kids = [...box.querySelectorAll(SEL)];
  const on = kids.filter(isOn);
  if (kids.length < 2 || on.length !== 1) { box.removeAttribute('data-slide-on'); box.style.setProperty('--so', '0'); return; }
  const act = on[0];
  const rest = kids.filter((k) => k !== act && !k.matches(':hover'));
  if (!rest.length) return;
  const other = rest[0];
  // Read the settled look: no running transitions, no gliding override.
  box.setAttribute('data-slide-measure', '');
  box.removeAttribute('data-slide-on');
  const A = look(act), B = look(other);
  const same = rest.every((k) => { const L = look(k); return L.bg === B.bg && L.img === B.img; });
  const bgDiff = A.bg !== B.bg || A.img !== B.img || A.sh !== B.sh;
  const bdDiff = A.bc !== B.bc && parseFloat(A.bw) > 0;
  const lineDiff = !bgDiff && A.bbc !== B.bbc && parseFloat(A.bbw) > 0;
  const ulDiff = !bgDiff && !lineDiff && A.ul && !B.ul;
  const settle = () => { getComputedStyle(act).backgroundColor; box.removeAttribute('data-slide-measure'); };
  if ((!bgDiff && !lineDiff && !bdDiff && !ulDiff) || !same) { box.removeAttribute('data-slide'); settle(); return; }
  if (getComputedStyle(box).position === 'static') box.style.position = 'relative';
  const br = box.getBoundingClientRect();
  let ar = act.getBoundingClientRect();
  if (ulDiff) {
    // underline under the words, not the button box
    const rg = document.createRange(); rg.selectNodeContents(act);
    const tr = rg.getBoundingClientRect();
    const fs = parseFloat(getComputedStyle(act).fontSize) || 16;
    const off = parseFloat(A.ulo) || 3, th = parseFloat(A.ult) || 1;
    const base = tr.bottom - fs * 0.22;
    ar = { left: tr.left, top: tr.top, width: tr.width, height: base + off + th - tr.top };
  }
  const s = box.style;
  s.setProperty('--sx', `${ar.left - br.left - box.clientLeft + box.scrollLeft}px`);
  s.setProperty('--sy', `${ar.top - br.top - box.clientTop + box.scrollTop}px`);
  s.setProperty('--sw', `${ar.width}px`);
  s.setProperty('--sh', `${ar.height}px`);
  s.setProperty('--sbg', bgDiff ? A.bg : 'transparent');
  s.setProperty('--simg', bgDiff ? A.img : 'none');
  s.setProperty('--sshadow', bgDiff ? A.sh : 'none');
  s.setProperty('--sr', A.r);
  s.setProperty('--sbd', bdDiff ? `${A.bw} solid ${A.bc}` : '0 solid transparent');
  s.setProperty('--sline', lineDiff ? `${A.bbw} solid ${A.bbc}` : ulDiff ? `${parseFloat(A.ult) || 1}px solid ${A.ulc}` : '0 solid transparent');
  s.setProperty('--so', '1');
  box.setAttribute('data-slide', ulDiff ? 'ul' : lineDiff ? 'line' : bdDiff && !bgDiff ? 'border' : 'bg');
  box.setAttribute('data-slide-on', '');
  settle();
  if (!ready.has(box)) { ready.add(box); requestAnimationFrame(() => requestAnimationFrame(() => box.setAttribute('data-slide-ready', ''))); }
}
let queued = false;
function scan() {
  queued = false;
  const seen = new Set();
  document.querySelectorAll(ATTRS.map((a) => `[${a}]`).join(',')).forEach((b) => { if (b.parentElement) seen.add(b.parentElement); });
  seen.forEach((b) => tracked.add(b));
  tracked.forEach(sync);
}
const later = () => { if (!queued) { queued = true; requestAnimationFrame(scan); } };
new MutationObserver(later).observe(document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: [...ATTRS, 'class'] });
window.addEventListener('resize', later);
document.fonts && document.fonts.ready.then(later);
later();
