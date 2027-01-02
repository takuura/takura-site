/* Counts taps on the marked buttons of /listen, /no-gravity and the homepage.
   One empty entry per tap: day, page, button and the app it came from.
   No cookies, no IP address, no device details and nothing about the person.
   POST /t      body "page|button|app"   adds one
   GET  /t?key= totals per day, for the weekly read (add &days=1 to 62) */
import { getStore } from '@netlify/blobs';
import { createHash, randomUUID } from 'node:crypto';

const PAGES = new Set(['home', 'listen', 'no-gravity']);
const BUTTONS = new Set(['view', 'spotify', 'spotify-web', 'listen', 'latest', 'follow', 'radar', 'next-release', 'bookings', 'zim', 'youtube', 'soundcloud', 'boomplay', 'home', 'brand', 'more', 'link', 'remind', 'cal-google', 'cal-ics']);
const APPS = new Set(['ig', 'tt', 'fb', 'web']);
const READ_KEY_SHA256 = '3a90674fa7364b52996938fdc93cfd117d2a747690cd412590df933aac3e2d0c';

const singaporeDay = (ms) => new Date(ms + 8 * 3600e3).toISOString().slice(0, 10);
const reply = (status, body, type) => new Response(body ?? null, { status, headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex', ...(type ? { 'content-type': type } : {}) } });

export default async (req, context) => {
  const url = new URL(req.url);
  const store = getStore(context?.deploy?.context === 'production' ? 'taps' : 'taps-preview');

  if (req.method === 'POST') {
    const origin = req.headers.get('origin');
    if (!origin || new URL(origin).host !== url.host) return reply(403);
    if (Number(req.headers.get('content-length') || 0) > 64) return reply(413);
    const [page, button, app, extra] = (await req.text()).split('|');
    if (extra !== undefined || !PAGES.has(page) || !BUTTONS.has(button) || !APPS.has(app)) return reply(400);
    await store.set([singaporeDay(Date.now()), page, button, app, randomUUID()].join('/'), '1');
    return reply(204);
  }

  const key = url.searchParams.get('key') || '';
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
  rateLimit: { windowLimit: 40, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};
