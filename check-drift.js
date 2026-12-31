/* Drift check: content.json, the fallback HTML in index.html, and the
   meta description must all agree on the latest release title.
   Run locally with: node check-drift.js
   Also run by the GitHub Action (check-drift.yml) on every push touching
   content.json or index.html. releases[0] in content.json is canonical. */
const fs = require('fs');

function fail(msg) {
  console.error('FAIL: ' + msg);
  process.exit(1);
}

function decodeEntities(s) {
  return s
    .replace(/&uuml;/g, 'ü')
    .replace(/&middot;/g, '·')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
}

const content = JSON.parse(fs.readFileSync('content.json', 'utf8'));
const html = fs.readFileSync('index.html', 'utf8');

if (!Array.isArray(content.releases) || content.releases.length === 0) {
  fail('content.json has no releases');
}
const latest = content.releases[0].title;
if (typeof latest !== 'string' || latest.length === 0) {
  fail('content.json releases[0] has no title');
}

const metaMatch = html.match(/<meta name="description" content="([^"]*)"/);
if (!metaMatch) fail('index.html has no meta description');
const meta = decodeEntities(metaMatch[1]);
if (!meta.includes(latest)) {
  fail('meta description does not mention latest release "' + latest + '": ' + meta);
}

const fallbackMatch = html.match(/<p class="release-title">([^<]*)<\/p>/);
if (!fallbackMatch) fail('index.html fallback HTML has no release-title');
const fallbackTitle = decodeEntities(fallbackMatch[1]);
if (fallbackTitle !== latest) {
  fail('fallback HTML first release is "' + fallbackTitle + '" but content.json latest is "' + latest + '"');
}

/* The Links page, the /radar short link and the built-in homepage copy are
   written by hand: they must point at the same newest song and newest mix. */
const song = (content.releases[0].links.find((l) => l.text === 'Spotify') || {}).url || '';
const id = song.split('/').pop();
const listen = fs.readFileSync('listen.html', 'utf8');
const head = (listen.match(/var ID = '([^']+)'/) || [])[1];
const kind = (listen.match(/var KIND = '([^']+)'/) || [])[1];
if (head !== id || kind !== song.split('/')[3]) fail('listen.html plays ' + head + ' but content.json newest song is ' + id);
['spotify', 'web-fallback'].forEach((k) => {
  const tag = (listen.match(new RegExp('<a[^>]*id="' + k + '"[^>]*>')) || [''])[0];
  if (!tag.includes('href="' + song + '"')) fail('listen.html #' + k + ' does not link to the newest song');
});
if (!(html.match(/<a[^>]*id="playNow"[^>]*>/) || [''])[0].includes('href="' + song + '"')) fail('index.html main button does not link to the newest song');
const mix = content.radar[0];
if (!(html.match(/<a[^>]*id="playMix"[^>]*>/) || [''])[0].includes(mix.youtube)) fail('index.html Latest mix button is not Radar ' + mix.number);
const radar = (fs.readFileSync('_redirects', 'utf8').match(/^\/radar\s+(\S+)/m) || [])[1] || '';
if (radar !== mix.soundcloud) fail('/radar goes to ' + radar + ' but the newest mix is ' + mix.soundcloud);
if (!mix.soundcloud.includes(mix.number) || !mix.title.includes(mix.number)) fail('Radar ' + mix.number + ': its title or SoundCloud address names another mix');
const hero = (html.match(/<a\b[^>]*\bid="playMix"[^>]*>[\s\S]*?<\/a>/) || [''])[0];
['href="https://www.youtube.com/watch?v=' + mix.youtube + '"', 'data-yt="' + mix.youtube + '"', 'data-title="' + mix.title + '"', 'src="' + mix.tile + '"'].forEach((x) => {
  if (!hero.includes(x)) fail('index.html Latest mix button is missing ' + x);
});
const hub = (listen.match(/<a\b[^>]*\bdata-ev="radar"[^>]*>[\s\S]*?<\/a>/) || [''])[0];
if (!hub.includes('href="/radar"') || !hub.includes('src="' + mix.tile + '"')) fail('listen.html Radar row is stale');
if (!fs.existsSync('.' + mix.tile) || !fs.existsSync('.' + mix.image)) fail('a Radar picture is missing');

/* Release pages: a filled spotify_url must be a full track or album link and
   must not be the link of another song. */
const songs = {};
content.releases.forEach((r) => (r.links || []).forEach((l) => { if (l.text === 'Spotify') songs[l.url] = r.title; }));
fs.readdirSync('.').filter((f) => f.endsWith('.html')).forEach((f) => {
  const block = fs.readFileSync(f, 'utf8').match(/id="release-data">([\s\S]*?)<\/script>/);
  if (!block) return;
  const d = JSON.parse(block[1]);
  if (!d.spotify_url) return;
  const url = d.spotify_url.split('?')[0];
  if (!/^https:\/\/open\.spotify\.com\/(track|album)\/[A-Za-z0-9]{22}$/.test(url)) fail(f + ' spotify_url is not a full Spotify link: ' + url);
  if (songs[url] && songs[url] !== d.title) fail(f + ' is "' + d.title + '" but its Spotify link plays "' + songs[url] + '"');
});

console.log('OK: latest release "' + latest + '" agrees across content.json, fallback HTML, and meta description');
