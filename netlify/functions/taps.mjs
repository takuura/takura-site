/* Counts taps on the marked buttons of /listen, /no-gravity and the homepage.
   One empty entry per tap: day, page, button, the app it came from and a random
   tap number, so a tap that is sent twice is stored once.
   No cookies, no IP address, no device details and nothing about the person.
   POST /t      body "page|button|app|tap"   adds one
   GET  /t      totals per day, with "Authorization: Bearer <read key>" (add ?days=1 to 62).
   The key never goes in the address, because addresses are kept in request logs. */
import { getStore } from '@netlify/blobs';
import { createHash } from 'node:crypto';

const PAGES = new Set(['home', 'listen', 'no-gravity']);
const BUTTONS = new Set(['view', 'spotify', 'spotify-web', 'listen', 'latest', 'follow', 'radar', 'next-release', 'bookings', 'zim', 'youtube', 'soundcloud', 'boomplay', 'home', 'brand', 'more', 'link', 'remind', 'cal-google', 'cal-ics']);
const APPS = new Set(['ig', 'tt', 'fb', 'web']);
const READ_KEY_SHA256 = '3a90674fa7364b52996938fdc93cfd117d2a747690cd412590df933aac3e2d0c';

const LIMIT = 64;

// Reads at most LIMIT bytes, so a long body is dropped without being read.
async function shortBody(req) {
  if (Number(req.headers.get('content-length') || 0) > LIMIT) return null;
  if (!req.body) return '';
  const reader = req.body.getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > LIMIT) { await reader.cancel().catch(() => {}); return null; }
    parts.push(value);
  }
  return Buffer.concat(parts).toString('utf8');
}

function sameSite(origin, host) {
  try { return new URL(origin).host === host; } catch { return false; }
}

const singaporeDay = (ms) => new Date(ms + 8 * 3600e3).toISOString().slice(0, 10);
const reply = (status, body, type) => new Response(body ?? null, { status, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...(type ? { 'content-type': type } : {}) } });

export default async (req, context) => {
  const url = new URL(req.url);
  const store = getStore(context?.deploy?.context === 'production' ? 'taps' : 'taps-preview');

  if (req.method === 'POST') {
    if (!sameSite(req.headers.get('origin'), url.host)) return reply(403);
    const body = await shortBody(req);
    if (body === null) return reply(413);
    const [page, button, app, tap, extra] = body.split('|');
    if (extra !== undefined || !PAGES.has(page) || !BUTTONS.has(button) || !APPS.has(app) || !/^[a-z0-9]{10}$/.test(tap || '')) return reply(400);
    await store.set([singaporeDay(Date.now()), page, button, app, tap].join('/'), '1');
    return reply(204);
  }

  const key = (req.headers.get('authorization') || '').replace(/^Bearer /, '');
  if (createHash('sha256').update(key).digest('hex') !== READ_KEY_SHA256) return reply(404);
  const days = Math.min(62, Math.max(1, Number(url.searchParams.get('days')) || 7));
  const out = {};
  for (let i = 0; i < days; i++) {
    const day = singaporeDay(Date.now() - i * 864e5);
    const { blobs } = await store.list({ prefix: day + '/' });
    const t = {};
    for (const { key: k } of blobs) { const n = k.split('/').slice(1, 4).join(' '); t[n] = (t[n] || 0) + 1; }
    out[day] = t;
  }
  return reply(200, JSON.stringify(out, null, 1), 'application/json');
};

export const config = {
  path: '/t',
  method: ['GET', 'POST'],
  rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
