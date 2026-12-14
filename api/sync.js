// GET  /api/sync?v=<version>&e=<epoch>  -> the shared state, or { same: true } if nothing changed
// POST /api/sync { ops: [...] }          -> apply changes and return the new state
// One private JSON file in Vercel Blob holds everything the site and the dashboard share:
// homepage content, menu, shop catalog, holiday menu, the order book, chat replies,
// and a queue of new requests, shop orders, preorders and chats waiting for the dashboard.
import { get, put, BlobPreconditionFailedError } from '@vercel/blob';

const FILE = 'sweetrevenge/state.json';
const KEYS = ['sr-site', 'sr-menu', 'sr-catalog', 'sr-holiday-v2', 'sr-chat-out', 'sr-studio-v4', 'sr-rewards'];
const TYPES = ['request', 'shop', 'holiday', 'chat'];
const PUBLIC = ['sr-site', 'sr-menu', 'sr-catalog', 'sr-holiday-v2'];
// The public site gets only what the homepage shows plus its own chat replies.
function view(doc, q) {
  if (q.scope !== 'site') return doc;
  const keys = {};
  PUBLIC.forEach((k) => { if (k in doc.keys) keys[k] = doc.keys[k]; });
  keys['sr-chat-out'] = (doc.keys['sr-chat-out'] || []).filter((r) => q.sid && r.sid === q.sid);
  return { epoch: doc.epoch, v: doc.v, keys, queue: [] };
}
const fresh = () => ({ epoch: Math.random().toString(36).slice(2, 10), v: 1, keys: {}, queue: [] });
const ready = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);

let memo = { etag: null, doc: null };
async function load() {
  const r = await get(FILE, { access: 'private', useCache: false, ifNoneMatch: memo.etag || undefined });
  if (!r) return { doc: fresh(), etag: null };
  if (r.statusCode === 304 && memo.doc) return { doc: memo.doc, etag: memo.etag };
  const doc = JSON.parse(await new Response(r.stream).text());
  memo = { etag: r.blob.etag, doc };
  return { doc, etag: r.blob.etag };
}

function apply(doc, ops) {
  const d = { ...doc, keys: { ...doc.keys }, queue: [...doc.queue] };
  for (const op of ops) {
    if (op.reset) { Object.assign(d, fresh(), { v: doc.v }); continue; }
    if (op.set && KEYS.includes(op.set[0])) d.keys[op.set[0]] = op.set[1];
    if (op.push && TYPES.includes(op.push.type) && typeof op.push.uid === 'string' && !d.queue.some((x) => x.uid === op.push.uid)) d.queue.push(op.push);
    if (Array.isArray(op.drain)) d.queue = d.queue.filter((x) => !op.drain.includes(x.uid));
  }
  d.queue = d.queue.slice(-300);
  d.v = doc.v + 1;
  return d;
}

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (!ready()) return res.status(503).json({ off: true, error: 'Sync storage is not connected yet.' });
  try {
    if (req.method === 'GET') {
      let { doc, etag } = await load();
      if (!etag) { const r = await put(FILE, JSON.stringify(doc), { access: 'private', allowOverwrite: false, addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60 }).catch(() => null); if (r) memo = { etag: r.etag || null, doc }; else ({ doc } = await load()); }
      if (String(doc.v) === String(req.query.v) && doc.epoch === req.query.e) return res.status(200).json({ same: true, v: doc.v });
      return res.status(200).json(view(doc, req.query));
    }
    if (req.method !== 'POST') { res.setHeader('Allow', 'GET, POST'); return res.status(405).json({ error: 'Use GET or POST.' }); }
    const ops = (req.body && req.body.ops) || [];
    if (!Array.isArray(ops) || !ops.length || ops.length > 60) return res.status(400).json({ error: 'Send 1 to 60 changes.' });
    if (JSON.stringify(ops).length > 1500000) return res.status(413).json({ error: 'Too big.' });
    for (let tries = 0; tries < 5; tries++) {
      const { doc, etag } = await load();
      const next = apply(doc, ops);
      try {
        const r = await put(FILE, JSON.stringify(next), { access: 'private', allowOverwrite: true, addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60, ifMatch: etag || undefined });
        memo = { etag: r.etag || null, doc: next };
        return res.status(200).json(view(next, req.query));
      } catch (e) {
        if (!(e instanceof BlobPreconditionFailedError)) throw e;
        memo = { etag: null, doc: null };
      }
    }
    return res.status(409).json({ error: 'Busy, try again.' });
  } catch (e) {
    return res.status(500).json({ error: 'Sync failed.' });
  }
}
