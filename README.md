# Shutter & Sound

A slow-rotating wall mixing Indian art (Met Museum), calm/serene art more
broadly (Wikimedia Commons — landscapes, gardens, moonlight, portraits), and
classic Bollywood posters — real title, real artist/culture credit, on a
museum-style plaque — with a playlist quietly running alongside it.

No build step, no API keys, no backend. Three files.

```
shutter-and-sound/
├── index.html
├── css/style.css
└── js/app.js
```

## Run it

Just open `index.html` in a browser. Because it fetches images over the
network, you'll want an internet connection — it'll fall back to
[Lorem Picsum](https://picsum.photos) automatically if the Met API is
unreachable, so it never sits on a blank screen.

## Customize it

Everything you'd want to change lives at the top of `js/app.js`, in the
`CONFIG` object:

| Setting | What it does |
|---|---|
| `rotationSeconds` | How long each photograph stays up before the next one fades in. |
| `metSearchTerms` | List of search terms hitting the Met's Asian Art department — each queue refill picks one at random. Defaults to Indian painting styles (Mughal, Rajput, Pahari, Company, Deccani, Kalighat, miniature). Only CC0 objects with images are shown. |
| `metDepartmentId` | The Met department to search within. Defaults to `6` (Asian Art). See the [departments endpoint](https://collectionapi.metmuseum.org/public/collection/v1/departments) for others. |
| `calmSearchTerms` | Search terms hitting Wikimedia Commons' full-text file search (not the Met) — calm/serene themes, nature/scenery, Indian folk styles (Madhubani, Warli, Pattachitra, Gond), and named painters (Ravi Varma, Rembrandt, Vermeer, Botticelli, Renoir, Bouguereau, Van Gogh, Da Vinci, etc.). Each queue refill picks one at random (never the same term as the previous refill). Only public-domain / CC0 / CC-BY(-SA) *image* results are shown — book-scan PDFs, TIFFs, and videos are filtered out even if the title matches. |
| `coupletFrequency` | Fraction (0–1) of wall turns whose plaque also shows a couplet below the credit line. |
| `couplets` | Hand-picked `{ text, author }` Urdu/Hindi couplets — all from poets dead 100+ years (Ghalib, Mir, Iqbal, Zafar, Amir Khusrau, Daag Dehlvi, Momin Khan Momin), each chosen for confidence in accurate quoting over breadth. Deliberately not scraped or generated — misquoting these would be worse than a shorter list. |
| `bollywoodPosters` | Hand-curated, individually license-verified classic Hindi film posters (`{ title, credit, url }`), all pre-1951 and confirmed "Public domain" on Commons. There's no reliable bulk source for these — Commons has no umbrella poster category. |
| `posterFrequency` | Fraction (0–1) of wall turns that show a Bollywood poster instead of art. Kept low since there are only a handful of posters. |
| `metFrequency` | Of the non-poster turns, the fraction that pull from the Met (Indian art) vs. Commons (calm/serene, broader). |
| `batchSize` | How many candidate objects to fetch per search query before reshuffling. Kept fairly low on purpose — a bigger batch means more turns showing images from the same search term before it rotates, which is most of what made the wall feel repetitive. |
| `spotifyPlaylistId` | The ID from a Spotify playlist share link: `open.spotify.com/playlist/`**`<this part>`**`?si=...`. Swap in your own playlist any time. |
| `weatherFallback` | `{ lat, lon, label: { en, hi } }` used for the header's weather readout when the visitor declines the geolocation prompt. |
| `fmStations` | List of `{ name, nameHi, uuid }` FM stations, identified by their [Radio Browser](https://www.radio-browser.info/) station UUID. Stream URLs are resolved fresh at play time, not hardcoded. |
| `unsplashAccessKey` | Free [Unsplash](https://unsplash.com/developers) demo-tier Access Key powering "curated aesthetic mode" (settings panel toggle) — a vintage/lo-fi photo wall instead of the usual rotation. It's meant to be used client-side (unlike a secret key), but demo tier is capped at 50 requests/hour; heavy use falls back to Picsum gracefully. |
| `pexelsApiKey` | Free [Pexels](https://www.pexels.com/api/) API key, alternated with Unsplash in curated aesthetic mode — 200 requests/hour on their free tier, so between the two there's real headroom. Leave both keys empty to hide the toggle entirely. |
| `curatedAestheticSearchTerms` | Search terms for curated aesthetic mode (shared by Unsplash and Pexels) — concrete nouns (vinyl record, cassette tape, polaroid camera) work far better than abstract mood phrases like "lofi aesthetic room", which returned weak/unrelated matches in testing. |

Colors, type, and layout live in `css/style.css` as CSS custom properties at
the top of the file (`--ink`, `--brass`, `--rust`, etc.) if you want to
retheme it.

## Controls

- The header clock shows day + 12-hour IST time (e.g. "Sun 08:42:02 PM IST").
  The **हिं / EN** pill next to it switches the whole site — mark, sound
  panel, FM station names, plaque labels ("Plate No.", source), every
  aria-label, `<html lang>`, and the tab title — between English and Hindi.
  Artwork titles/credits stay as the Met provides them either way, since
  those are real external data, not our own chrome.
- The small pause button on the plaque (or **Space**) pauses/resumes the
  wall rotation.
- Some turns, the plaque also shows a couplet below the artwork credit —
  a quiet aside, not a claim about the artwork itself. Stays fixed
  regardless of the language toggle, since it's quoting original-language
  poetry rather than translating UI chrome.
- **← / →** — jump to the next photograph (keyboard only)
- The pill in the top right opens the sound panel — **Playlist** (Spotify) or
  **FM** (Indian radio), picked via tabs. The Spotify embed loads on first
  click, not on page load.
- The bottom-right arrows/play button are music transport for FM: previous
  station, play/pause, next station. Switching to the FM tab stops Spotify
  (and vice versa) so only one plays at a time.
- FM starts playing the default station automatically on the visitor's
  first interaction anywhere on the page — browsers block real page-load
  autoplay without a user gesture, so this is the closest equivalent to
  "plays on visit" that actually works reliably.
- The gear icon next to the language pill opens **Settings**:
  - **Curated aesthetic mode** — swaps the whole wall to Unsplash/Pexels
    photography (vinyl, cassettes, vintage radios, film cameras) instead
    of the Met/Commons/poster rotation. Real photographer credit, linked
    back to their profile and to Unsplash/Pexels, on every plate.
  - **Lorem Picsum mode** — just the offline-fallback placeholder photos,
    on purpose. No search, no credits, pure random.
  Both persist across visits via localStorage and are mutually exclusive
  (turning one on turns the other off). The curated toggle is hidden if
  neither `unsplashAccessKey` nor `pexelsApiKey` is set.

## Host it

It's a static site — any of these work with zero configuration:

- **GitHub Pages** — push the folder to a repo, enable Pages on the `main`
  branch
- **Netlify / Vercel** — drag the folder into their dashboard, or connect
  the repo
- Any static file host, or even just a local `python -m http.server`

## Notes on the sources

- Indian art comes from the [Met Open Access
  API](https://metmuseum.github.io/), which is free to use without a key.
  Only objects flagged `isPublicDomain` (CC0) are shown. Repeated search
  terms pull a random window of the results rather than always the same
  top-relevance slice, so re-hitting a term doesn't just replay the same set.
- A session-wide "already shown" set (capped at 400, then cleared) backs
  every source — even with random result windows and many search terms,
  the same term can still get re-picked within a session and hand back a
  mostly-overlapping batch. Anything already displayed this session is
  skipped in favor of the next candidate.
- Calm/serene art comes from a Wikimedia Commons full-text file search
  (public, no key). Results are filtered to a clearly free license
  (public domain / CC0 / CC-BY / CC-BY-SA) and sanity-checked for garbled
  metadata (some scanned book pages have a whole preface paragraph in the
  "Artist" field; some captions carry raw Wikidata markup) before showing.
  The Art Institute of Chicago's API was tried first — great data (the
  actual Monet *Water Lilies*), but their IIIF image server sends
  `cross-origin-resource-policy: same-origin` plus a Cloudflare
  bot-challenge on the image bytes, which blocks hotlinking outright, so it
  couldn't be used from a static site.
- Bollywood posters have no reliable bulk source (no umbrella Commons
  category, and Wikidata's per-film image data is too noisy — mixed in
  red-carpet photos, unrelated films, stills), so they're a small
  hand-curated, individually-verified list instead.
- The plaque always displays the real title and artist/culture credit
  pulled straight from the source's own record.
- Each photograph's fit (`cover` vs `contain`) is picked at load time based
  on its aspect ratio vs. the viewport's — a narrow portrait on a wide
  desktop screen (or a wide landscape on a tall phone) would otherwise get
  `cover`-cropped into an unrecognizable close-up. Below a visible-fraction
  threshold it switches to `contain` (letterboxed against the dark `--ink`
  background) so the full composition stays visible.
- Music plays through Spotify's own official embedded player (an `<iframe>`
  pointed at `open.spotify.com/embed/...`) — this project doesn't host or
  stream any audio itself.
- FM stations stream directly from each broadcaster's own server via a plain
  `<audio>` tag; [Radio Browser](https://www.radio-browser.info/) is only
  used to resolve the current live URL for a station's UUID, not to proxy
  the audio.
- Curated aesthetic mode alternates between the [Unsplash
  API](https://unsplash.com/developers) and the [Pexels
  API](https://www.pexels.com/api/) — both free, both require a visible
  link back to the photographer and the platform (the plaque's source and
  credit fields become real `<a>` links whenever one is available). Every
  Unsplash photo also fires the required download-tracking ping per their
  API guidelines. An Unsplash "Illustrations" tab exists on their website
  with a closer match to a Pinterest-style vibe board, but it isn't
  exposed through the public API, and several of those thumbnails are
  Unsplash+ (paid-subscription-only) anyway — so this uses their regular
  free Photos search, same as Pexels.
