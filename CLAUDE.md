# takura-site

TAKüRA's public DJ site (takura.live). Static single-file site, no build step.

## Architecture
- `index.html` is self-contained (inline CSS/JS/base64 images) and holds the
  FALLBACK content. `content-loader.js` hydrates music/releases/dates from
  `content.json` at runtime; if content.json is missing or invalid the
  hardcoded HTML stays visible. Never let the two drift far apart.
- `content.json` is the editing surface for mixes, releases, and dates.
  Array order = display order. `updated_at` must be YYYY-MM-DD.
- All SoundCloud URLs must be full `https://soundcloud.com/takuura/...`
  URLs. Shortlinks (on.soundcloud.com) are banned: there is a ghost
  profile risk. Playlist slugs spelled "takuera" are intentional.
- Run `node validate-content.js` after ANY change to content.json.
  CI (validate-content.yml) runs it too and will fail the push.

## Deploy
- Netlify project "takura", production = main branch, deploys to
  https://takura.live. Merging to main deploys automatically.
  `_headers` keeps content.json on a 60s cache; `_redirects` holds
  short URLs used on printed/social media, do not delete old
  redirect slugs.

## Editing rules
- Content updates (new mix, gig, release) belong in content.json, not
  index.html. When a release supersedes the "latest", also update the
  meta description and About copy in index.html (they are hardcoded).
- Brand: TAKüRA (u-umlaut), label Inner Moto, contact
  bookings@takura.live. Credential: WSET Level 2 Award in Wines,
  never write Level 3. No em dashes in new site copy.
- Never commit secrets or .env files; this repo is public.
- Keep changes small and human-reviewable; this site is a brand asset
  for the 2028 residency goal.

## Facts and sources (added 10 Dec 2026)
- Every factual claim (gig, venue, date, billing, length, gear, credit)
  needs a primary source before it is published or repeated: Tak's own
  words, his own uploads (SoundCloud, Spotify for Artists) or a provider
  record. Earlier AI-written copy in this repo is never evidence.
- Never copy a venue's newsletter billing onto Tak's gig. Tak never
  performed for "Fi Woodfire"; never list it. His 24 Jan 2026 set is
  "Members' Club Evening Set" at 67 Pall Mall Singapore.
- No superlatives or private-event claims without a source.
- /listen (listen.html) is the links page for the Instagram bio: avatar
  and wordmark, then the gold button that plays the newest released
  single on Spotify ("Play Zambezi on Spotify", a track link), then
  "Latest Radar mix on SoundCloud" (href /radar, a 302 line in _redirects
  that is repointed to the newest Radar mix each week), the next-release
  card, then YouTube, SoundCloud, Boomplay and International bookings.
  On release day change the track in three places together (KIND and ID
  in the head script, the button and the fallback link) with the
  next-release card. Every browser sees it. In in-app browsers
  (Instagram, Facebook, TikTok) the Spotify button opens the Spotify app
  (Android intent, iOS spotify: link); do not change that logic without
  a phone test. It is noindex, sets no cookies and runs no analytics.
  The links carry data-ev names for future click counting, which needs
  an account owned by Tak first. The artist ID is 1iq9yDMpLxNUPaKEHcXd7o
  (release pages still use it).
- Boomplay links use the phone page, boomplay.com/share/artist/... and
  boomplay.com/share/playlist/..., never /artists/ or /playlists/: the
  /artists/ page showed "No songs in artist" on Tak's phone, 30 Dec 2026.
- Release link pages (first one: /no-gravity, no-gravity.html) are the
  one link for a release, in place of a distributor smart link. Shared
  template: release.js builds the page and release.css styles it. Each
  page file holds only its facts (the release-data JSON block), date-free
  meta tags for link previews and a small static fallback. Three states,
  in the visitor's time zone: before release_date (follow on Spotify, a
  calendar reminder from the .ics file and a Google Calendar link, and
  the newest released song from content.json, shown with its small cover
  when releases[0] has a "cover" path such as /img/zambezi.jpg, 240 px);
  from release_date with no
  spotify_url (no "Out now" claim, button opens the artist profile); from
  release_date with spotify_url ("Out now", Listen on Spotify). Put the
  track link in spotify_url only after the track plays on Spotify. To add
  a release: copy the newest page, change the facts, meta tags and
  fallback, add the cover to /img (1000 px JPEG), the .ics file and one
  200 line in _redirects. Same in-app Spotify logic as /listen: do not
  change it without a phone test. noindex, no cookies, no analytics.
  No AI line on these pages: AI is declared where a platform, form or its
  terms ask or require it, not volunteered elsewhere (Tak, 13 Dec 2026).
- 404.html is the branded not-found page (Netlify serves it for unknown paths; no catch-all redirect).
- On release day the /listen "Out 8 January" card flips manually, together with the release page.
- Every /listen row carries a small square picture (img/tile-*.jpg, 160 px JPEG, shown at 48 px on the three
  music rows and 40 px on the four link rows). One left edge for all rows; never ship a row without its tile.
  Weekly: replace img/tile-radar.jpg with the newest Radar cover in the same change that repoints /radar.
  Release day: replace img/tile-zambezi.jpg and img/tile-no-gravity.jpg along with the button text and links.
