/* TAKüRA content loader v4
   Fills the homepage from /content.json: the Radar mixes, the songs shelf
   and the two main buttons. Past sets are written in the HTML.
   Fails safe by design: if content.json is missing, invalid, or fails a
   check, this script changes nothing and the HTML already in index.html
   stays visible. Array order in content.json is the display order;
   releases[0] is the newest single and drives the main button.
   Keep these checks the same as validate-content.js. */
(function () {
  'use strict';

  function isTakuraSc(u) {
    try {
      var p = new URL(u);
      return p.protocol === 'https:' && p.hostname === 'soundcloud.com' &&
        (p.pathname === '/takuura' || p.pathname.indexOf('/takuura/') === 0);
    } catch (e) { return false; }
  }
  function isImg(u) { return typeof u === 'string' && /^\/img\/[A-Za-z0-9._-]+$/.test(u); }
  function text(v) { return typeof v === 'string' && v.length > 0; }
  function el(tag, cls, words) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (words) { n.textContent = words; }
    return n;
  }
  function spotify(rel) {
    var l = (rel.links || []).filter(function (x) { return x.text === 'Spotify'; })[0];
    return l && /^https:\/\/open\.spotify\.com\/(track|album)\/[A-Za-z0-9]{22}$/.test(l.url) ? l.url : '';
  }
  function need(ok, why) { if (!ok) { throw new Error(why); } }

  fetch('/content.json')
    .then(function (r) { need(r.ok, 'HTTP ' + r.status); return r.json(); })
    .then(function (c) {
      need(c && Array.isArray(c.radar) && Array.isArray(c.releases), 'wrong shape');
      need(isTakuraSc(c.weekly_playlist_url), 'weekly_playlist_url');
      need(c.radar.length > 0 && c.releases.length > 0, 'an empty list');
      c.radar.forEach(function (m) {
        need(text(m.title) && text(m.number) && /^[\w-]{11}$/.test(m.youtube || ''), 'radar item');
      });
      need(isImg(c.radar[0].image), 'the newest Radar mix needs a picture');
      c.releases.forEach(function (r) {
        need(text(r.title) && isImg(r.cover) && spotify(r), 'release item');
      });

      /* The Radar: the newest mix is the big picture, the next two are rows. */
      var big = document.querySelector('#radar .play');
      if (big) {
        big.href = 'https://www.youtube.com/watch?v=' + c.radar[0].youtube;
        big.setAttribute('data-yt', c.radar[0].youtube);
        big.setAttribute('data-title', c.radar[0].title);
        var pic = big.querySelector('img');
        pic.src = c.radar[0].image;
        pic.alt = 'Play ' + c.radar[0].title + (c.radar[0].note ? ', ' + c.radar[0].note : '');
      }
      var mix = document.getElementById('playMix');
      if (mix) {
        mix.href = 'https://www.youtube.com/watch?v=' + c.radar[0].youtube;
        mix.setAttribute('data-yt', c.radar[0].youtube);
        mix.setAttribute('data-title', c.radar[0].title);
        var tile = mix.querySelector('img');
        if (tile && isImg(c.radar[0].tile)) { tile.src = c.radar[0].tile; }
      }
      var rows = document.querySelectorAll('#radar .rows .row[data-yt]');
      Array.prototype.forEach.call(rows, function (row, i) {
        var m = c.radar[i + 1];
        if (!m) { row.hidden = true; return; }
        row.href = 'https://www.youtube.com/watch?v=' + m.youtube;
        row.setAttribute('data-yt', m.youtube);
        row.setAttribute('data-title', m.title);
        row.querySelector('b').textContent = m.number;
        var s = row.querySelector('span');
        s.textContent = '';
        s.appendChild(el('strong', '', m.title));
        s.appendChild(document.createTextNode(m.note || ''));
      });

      var all = document.getElementById('allMixes');
      if (all) { all.href = c.weekly_playlist_url; }

      /* Songs: cover, title, meaning, one tap to Spotify. */
      var shelf = document.querySelector('.releases-wrap');
      if (shelf) {
        shelf.textContent = '';
        c.releases.forEach(function (r) {
          var li = el('li'), a = el('a'), im = el('img');
          a.href = spotify(r); a.target = '_blank'; a.rel = 'noopener';
          im.src = r.cover; im.alt = ''; im.width = 480; im.height = 480; im.loading = 'lazy';
          a.appendChild(im);
          a.appendChild(el('p', 'release-title', r.title));
          if (r.meaning) { a.appendChild(el('p', 'm', r.meaning)); }
          li.appendChild(a); shelf.appendChild(li);
        });
      }

      /* Main button: the newest single. */
      var play = document.getElementById('playNow');
      if (play) {
        play.href = spotify(c.releases[0]);
        play.querySelector('img').src = c.releases[0].cover;
        play.lastChild.textContent = 'Play ' + c.releases[0].title.replace(/\s*\(.*\)$/, '') + ' on Spotify';
      }
      document.body.setAttribute('data-content-source', 'json');
    })
    .catch(function (e) {
      document.body.setAttribute('data-content-source', 'fallback');
      console.warn('content.json not applied, using built-in content:', e.message);
    });
})();
