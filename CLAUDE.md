# takura-site

TAKüRA's public DJ site (takura.live). Static single-file site, no build step.

## Architecture
- One look for the homepage, bookings and press kit: `site.css` (Poppins only,
  no serif, no divider lines, name lettering approved 25 December 2026 and
  frozen for 12 months). Release pages and /zim use `release.css`; /listen has
  its own small style block with the same colours.
- Colours: ink #12110E, cream #F8EFDA, gold #E0B040, indigo #40386A,
  terracotta #9C4A30. The name is `img/takura-name.svg` (inline symbol on the
  homepage), never typed letters.
- `index.html` holds the FALLBACK content. `content-loader.js` fills the Radar
  mixes, the songs shelf and the main button from `content.json`; if
  content.json is missing or invalid the HTML in index.html stays visible.
  Never let the two drift apart.
- `content.json` is the editing surface. Array order = display order.
  `radar[0]` is the newest mix and needs an image (960 x 540, img/radar-NNN.jpg);
  `releases[0]` is the newest single and drives the main button; every release
  needs a cover (480 px, img/cover-name.jpg), a Spotify link and a short
  `meaning`. `updated_at` must be YYYY-MM-DD.
- `radar[0]` also needs a `tile` (160 px square, img/tile-*.jpg): it is the small picture on the
  "Latest mix" button. `node check-drift.js` fails when the homepage, /listen and /radar do not all
  point at the newest song and newest mix.
- Films and mixes open in a player that loads nothing from YouTube until
  tapped (youtube-nocookie). `img/playing.mp4` is studio film by Boban James,
  12 March 2026, no sound; it loads only when it is on screen.
- `press/` holds the photos people may download from the press kit. Credit
  Boban James.
- All SoundCloud URLs must be full `https://soundcloud.com/takuura/...`
  URLs. Shortlinks (on.soundcloud.com) are banned: there is a ghost
  profile risk. Playlist slugs spelled "takuera" are intentional.
- Run `node validate-content.js` after ANY change to content.json.
  CI (validate-content.yml) runs it too and will fail the push.

## Deploy
- Netlify project "takura", production = main branch, deploys to
  https://takura.live. Merging to main deploys automatically.
  `_headers` makes every file re-check for a newer copy and carries `no-transform`, which stops
  Cloudflare adding its analytics script (keep it; the only counting is our own tap counter). `_redirects` holds
  short URLs used on printed/social media, do not delete old
  redirect slugs.

## Editing rules
- Content updates (new mix, gig, release) belong in content.json, not
  index.html. When a release supersedes the "latest", also update the
  meta description and the first song in index.html, and the release list in
  epk.html (they are hardcoded).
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
  performed for "Fi Woodfire"; never list it. His 67 Pall Mall Singapore
  sets are Saturday 24 January and Friday 20 March 2026 (his own calendar). The night After Pall Mall was recorded
  is not on record, so never tie it to a date.
- Andaz Gin Launch Party, 27 March 2026: the official flyer names him as the
  only act, "WITH DJ TAKURA". It never says headliner or featured.
- No superlatives or private-event claims without a source.
- /listen (listen.html) is the links page for the Instagram bio: avatar
  and wordmark, then the gold button that plays the newest released
  single on Spotify ("Play Zambezi on Spotify", a track link), then
  "Latest Radar mix on SoundCloud" (href /radar, a 302 line in _redirects
  that is repointed to the newest Radar mix each week), the next-release
  card, then Follow TAKüRA on Spotify, the Zim Afro House playlist, YouTube,
  SoundCloud, Boomplay and International bookings.
  On release day change the track in three places together (KIND and ID
  in the head script, the button and the fallback link) with the
  next-release card. Every browser sees it. In in-app browsers
  (Instagram, Facebook, TikTok) the Spotify button opens the Spotify app
  (Android intent, iOS spotify: link); do not change that logic without
  a phone test. It is noindex and sets no cookies.
  The links carry data-ev names for future click counting, which needs
  an account owned by Tak first. The artist ID is 1iq9yDMpLxNUPaKEHcXd7o
  (release pages still use it).
- Boomplay links use the phone page, boomplay.com/share/artist/... and
  boomplay.com/share/playlist/..., never /artists/ or /playlists/: the share
  links open the right page on a phone (checked on Tak's phone, 30 Dec 2026).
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
  change it without a phone test. noindex, no cookies.
  No AI line on these pages: AI is declared where a platform, form or its
  terms ask or require it, not volunteered elsewhere (Tak, 13 Dec 2026).
- 404.html is the branded not-found page (Netlify serves it for unknown paths; no catch-all redirect).
- On release day the /listen "Out 8 January" card flips manually, together with the release page.
- Every /listen row carries a small square picture (img/tile-*.jpg, 160 px JPEG, shown at 48 px on the three
  music rows and 40 px on the six link rows). One left edge for all rows; never ship a row without its tile.
  Weekly: replace img/tile-radar.jpg with the newest Radar cover in the same change that repoints /radar,
  and put the new mix at the top of `radar` in content.json with its img/radar-NNN.jpg picture.
  Release day: replace img/tile-zambezi.jpg and img/tile-no-gravity.jpg along with the button text and links.

## First screen: never cover his face
The first screen is laid out by screen SHAPE (aspect ratio), not by width, because an open foldable is almost square.
- Tall phones, under 0.56: `hero-phone.jpg`.
- Short phones, open foldables and tablets, 0.56 to 1.36: `hero-square.jpg`, face on top, words below.
- Wider than 1.36: `hero-wide.jpg`, words left, face right.
Before any change to the first screen, check that no word or button touches his face at 375x553, 390x844, 643x473 and 643x589 (OPPO Find N6 open), 768x712, 768x1024, 844x390, 1024x768, 1280x600 and 1440x900.
Check again with the phone text size at 130%: the photo stays one screen tall and the section grows, so bigger text moves down, never up.
The booking film stays full width until its column is wide enough (1024 px on bookings, 1366 px on the homepage): he moves from 33% to 84% of the frame, so a narrow column cuts his face.

## Checks before a merge (added 31 Dec 2026)
- Menu jumps: every heading must land below the fixed top bar (76 px).
- Bookings: the "Check a date" button must be on the first screen, also at 643x589 and 844x390.
- Never publish a length, date or billing copied from an older page: read the player, the calendar or the flyer.

## Tap counter (added 2 Jan 2027, on Tak's "Go Netlify counter")
- `count.js` sends page, button and app (Instagram, TikTok, Facebook, web) to
  `/t`, a Netlify Function (`netlify/functions/taps.mjs`) that stores one empty
  entry per tap in Netlify Blobs. No cookies, no IP address, nothing personal.
- A new button needs a `data-ev` name on the link and the same name in BUTTONS
  in taps.mjs. It never changes where a link goes.
- Each tap carries a random number, so a repeat of the same tap is stored once,
  and each button counts once per page load.
- Reading needs a key in the Authorization header, never in the address. Only
  its SHA-256 is in the code; never commit the key. The totals can also be read
  in the Netlify dashboard under Blobs.
- Previews write to a separate store, so tests never reach the real numbers.
- Netlify Free has 300 credits a month and a live deploy costs 15. At zero the
  site pauses, so keep live deploys under 15 a month.
