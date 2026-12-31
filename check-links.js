/* External link liveness check for content.json, _redirects and every page.
   Run locally with: node check-links.js
   Also run by the GitHub Action (check-links.yml) on push and weekly.
   Collects every https URL from content.json (recursively), every redirect
   target in _redirects and every link written inside the pages, then requests
   each one. A page that is gone (404, 410) or does not respond fails the check.
   Some sites refuse robots (401, 403, 405, 429, 999): those are listed as
   NOT CHECKED, open them by hand. Spotify answers 200 even for a deleted
   playlist, so Spotify links are asked through its public oEmbed address,
   which answers 404 when the item is gone or private. */
const fs = require('fs');

function collectUrls(value, out) {
  if (typeof value === 'string') {
    if (value.startsWith('https://')) out.add(value);
  } else if (Array.isArray(value)) {
    value.forEach((v) => collectUrls(v, out));
  } else if (value && typeof value === 'object') {
    Object.values(value).forEach((v) => collectUrls(v, out));
  }
}

const urls = new Set();

collectUrls(JSON.parse(fs.readFileSync('content.json', 'utf8')), urls);

fs.readFileSync('_redirects', 'utf8').split('\n').forEach((line) => {
  const trimmed = line.trim();
  if (!trimmed || trimmed.startsWith('#')) return;
  trimmed.split(/\s+/).forEach((token) => {
    if (token.startsWith('https://')) urls.add(token);
  });
});

fs.readdirSync('.').filter((f) => f.endsWith('.html')).forEach((f) => {
  const html = fs.readFileSync(f, 'utf8');
  for (const m of html.matchAll(/<a\b[^>]*\bhref="(https:\/\/[^"]+)"/g)) {
    urls.add(m[1].replace(/&amp;/g, '&'));
  }
});

const REFUSED = [401, 403, 405, 429, 999];
function target(url) {
  return /^https:\/\/open\.spotify\.com\/(track|album|playlist|artist)\//.test(url)
    ? 'https://open.spotify.com/oembed?url=' + encodeURIComponent(url) : url;
}

/* SoundCloud and ditto.fm sometimes reject HEAD, so fall back to GET.
   A browser-ish User-Agent avoids trivial bot blocks. */
const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (compatible; takura-site-link-check)',
  'Accept': 'text/html,application/xhtml+xml,*/*',
};

async function check(url) {
  for (const method of ['HEAD', 'GET']) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const res = await fetch(target(url), {
        method,
        headers: HEADERS,
        redirect: 'follow',
        signal: controller.signal,
      });
      if (res.ok) return { url, ok: true, status: res.status };
      if (method === 'GET') return { url, ok: false, refused: REFUSED.includes(res.status), status: res.status };
      /* HEAD not ok: retry with GET */
    } catch (e) {
      if (method === 'GET') return { url, ok: false, error: e.message };
    } finally {
      clearTimeout(timer);
    }
  }
  return { url, ok: false, error: 'unreachable' };
}

(async () => {
  const list = [...urls].sort();
  console.log('Checking ' + list.length + ' unique URL(s)...');
  const results = await Promise.all(list.map(check));
  let failed = 0;
  for (const r of results) {
    if (r.ok) {
      console.log('  OK   ' + r.url);
    } else if (r.refused) {
      console.log('  NOT CHECKED ' + r.url + ' (' + r.status + ')');
    } else {
      failed++;
      console.error('  DEAD ' + r.url + ' (' + (r.status || r.error) + ')');
    }
  }
  if (failed > 0) {
    console.error('FAIL: ' + failed + ' dead link(s)');
    process.exit(1);
  }
  const skipped = results.filter((r) => r.refused).length;
  console.log((skipped ? 'PARTIAL: ' : 'OK: ') + (list.length - skipped) + ' live, ' + skipped + ' not checked, 0 dead');
})();
