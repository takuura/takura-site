/* Release link pages (takura.live/<slug>): one shared template for every
   release. Each page holds only its facts, in <script type="application/json"
   id="release-data">, and this script builds the page from them.

   Three states, chosen in the visitor's own time zone:
   1. Before release_date: follow on Spotify, a calendar reminder, and the
      newest song that is already out (content.json releases[0], with its
      small cover when that entry has a "cover" path).
   2. From release_date while spotify_url is still empty: no "Out now" claim;
      the button opens the artist profile and a line says the song link is on
      its way.
   3. From release_date with spotify_url set: "Out now" and Listen on Spotify.
   Put the track link in spotify_url only after the track plays on Spotify.

   Instagram, Facebook and TikTok open links in their own in-app browser,
   where Spotify's web player asks people to log in. Inside an in-app browser
   the Spotify buttons open the Spotify app (Android intent, iOS spotify:
   link), exactly as /listen does. Do not change that logic without a phone
   test. No cookies, no analytics; data-ev names are for future counting. */
(function () {
  var ARTIST = '1iq9yDMpLxNUPaKEHcXd7o';
  var ARTIST_NAME = 'TAKüRA';
  var DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var ua = navigator.userAgent || '';
  var inApp = /Instagram|FBAN|FBAV|FB_IAB|FBIOS|TikTok|musical_ly|BytedanceWebview|Snapchat/i.test(ua);
  var android = /Android/i.test(ua);
  var ios = /iPhone|iPad|iPod/i.test(ua);

  function web(kind, id) { return 'https://open.spotify.com/' + kind + '/' + id; }
  function open(kind, id) {
    var w = web(kind, id);
    if (!inApp) return w;
    return android
      ? 'intent://open.spotify.com/' + kind + '/' + id + '#Intent;scheme=https;package=com.spotify.music;S.browser_fallback_url=' + encodeURIComponent(w) + ';end'
      : (ios ? 'spotify:' + kind + ':' + id : w);
  }
  function parse(u) {
    var m = /^https:\/\/open\.spotify\.com\/(track|album)\/([A-Za-z0-9]{22})(?:\?.*)?$/.exec(u || '');
    return m ? { kind: m[1], id: m[2] } : null;
  }
  function isHttps(u) { return /^https:\/\//.test(u || ''); }
  function isLocal(u) { return /^\/[A-Za-z0-9._\/-]*$/.test(u || ''); }
  function el(tag, cls, txt, attrs) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (txt) e.textContent = txt;
    for (var k in (attrs || {})) e.setAttribute(k, attrs[k]);
    return e;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(dt) { return dt.getFullYear() + pad(dt.getMonth() + 1) + pad(dt.getDate()); }

  var root = document.getElementById('release');
  var d;
  try { d = JSON.parse(document.getElementById('release-data').textContent); } catch (e) { return; }
  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((d && d.release_date) || '');
  if (!root || !d.title || !m) return;

  var rel = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  var dayMonth = rel.getDate() + ' ' + MONTHS[rel.getMonth()];
  var longDate = DAYS[rel.getDay()] + ' ' + dayMonth + ' ' + rel.getFullYear();
  var now = new Date();
  var reached = now.getTime() >= rel.getTime();
  var track = parse(d.spotify_url);
  var live = reached && !!track;
  var kind = d.kind || 'New release';
  var page = 'https://takura.live/' + (d.slug || '');

  if (inApp) document.documentElement.className = 'in-app';
  var frag = document.createDocumentFragment();
  function add(node, parent) { (parent || frag).appendChild(node); return node; }

  var brand = add(el('a', 'brand', '', { href: '/', 'data-ev': 'brand', 'aria-label': ARTIST_NAME + ', home' }));
  var mark = document.createElement('img'); mark.src = '/img/takura-name.svg'; mark.alt = 'TAKüRA'; mark.width = 116; mark.height = 28; brand.appendChild(mark);
  if (isLocal(d.cover)) add(el('img', 'cover', '', { src: d.cover, width: '1000', height: '1000', alt: d.cover_alt || (d.title + ' cover') }));
  add(el('p', 'eyebrow', kind + ' · ' + (live ? 'Out now' : (reached ? dayMonth + ' ' + rel.getFullYear() : 'Out ' + longDate))));
  add(el('h1', 'title', d.title));
  if (d.tagline) add(el('p', 'tagline', d.tagline));
  var meta = [];
  if (!reached) {
    var left = Math.ceil((rel.getTime() - now.getTime()) / 86400000);
    meta.push(left <= 1 ? 'Out tomorrow' : left + ' days to go');
  }
  if (d.versions) meta.push(d.versions);
  if (meta.length) add(el('p', 'meta', meta.join(' · ')));

  var box = add(el('div', 'actions'));
  function fallback(u) {
    var p = add(el('p', 'fallback', 'No Spotify app? '), box);
    p.appendChild(el('a', '', 'Continue in browser', { href: u, 'data-ev': 'spotify-web' }));
  }
  var HINT = 'Follow ' + ARTIST_NAME + ' on Spotify to discover new releases in your Release Radar.';

  if (live) {
    add(el('a', 'btn btn-main', 'Listen on Spotify', { href: open(track.kind, track.id), 'data-ev': 'listen' }), box);
    fallback(web(track.kind, track.id));
    (d.links || []).forEach(function (l) {
      if (!l || !l.text || !isHttps(l.url)) return;
      add(el('a', 'btn', l.text, { href: l.url, 'data-ev': l.ev || 'link' }), box);
    });
    add(el('a', 'btn', 'Follow ' + ARTIST_NAME + ' on Spotify', { href: open('artist', ARTIST), 'data-ev': 'follow' }), box);
  } else {
    add(el('a', 'btn btn-main', reached ? 'Open ' + ARTIST_NAME + ' on Spotify' : 'Follow on Spotify', { href: open('artist', ARTIST), 'data-ev': 'follow' }), box);
    if (reached) fallback(web('artist', ARTIST));
    if (reached) add(el('p', 'hint', 'The song link appears here as soon as it plays on Spotify.'), box);
    if (!reached) {
      var det = add(el('details', 'remind'), box);
      det.appendChild(el('summary', 'btn', 'Add to calendar: ' + dayMonth, { 'data-ev': 'remind' }));
      var next = new Date(rel.getFullYear(), rel.getMonth(), rel.getDate() + 1);
      var gcal = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(d.title + ' by ' + ARTIST_NAME + ' is out today') +
        '&dates=' + ymd(rel) + '/' + ymd(next) + '&details=' + encodeURIComponent('Listen: ' + page);
      var links = det.appendChild(el('p', 'remind-links'));
      links.appendChild(el('a', '', 'Google Calendar', { href: gcal, 'data-ev': 'cal-google' }));
      if (isLocal(d.ics)) links.appendChild(el('a', '', 'Apple or Outlook', { href: d.ics, 'data-ev': 'cal-ics' }));
      fallback(web('artist', ARTIST));
      add(el('p', 'hint', HINT), box);
      /* While people wait: the newest release that is already out
         (content.json releases[0]). Any failure leaves the card out. */
      var slot = add(el('div'), box);
      try {
        fetch('/content.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (c) {
          var r = c && c.releases && c.releases[0];
          var t = parse(r && r.links && r.links[0] && r.links[0].url);
          if (!r || !r.title || !t || r.title === d.title) return;
          var a = el('a', 'latest', '', { href: open(t.kind, t.id), 'data-ev': 'latest' });
          var txt = el('span', 'latest-text');
          txt.appendChild(el('span', 'latest-label', 'Out now'));
          txt.appendChild(el('span', 'latest-title', r.title));
          if (isLocal(r.cover)) {
            a.className = 'latest has-cover';
            a.appendChild(el('img', 'latest-cover', '', { src: r.cover, width: '48', height: '48', alt: '' }));
          }
          a.appendChild(txt);
          slot.appendChild(a);
        }).catch(function () {});
      } catch (e) {}
    }
  }
  add(el('a', 'more', 'More from ' + ARTIST_NAME, { href: '/listen', 'data-ev': 'more' }));

  while (root.firstChild) root.removeChild(root.firstChild);
  root.appendChild(frag);
})();
