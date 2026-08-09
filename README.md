# Shutter & Sound

A slow-rotating wall of Indian artwork pulled live from the Met Museum's
Open Access collection — real title, real artist/culture credit, on a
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
| `batchSize` | How many candidate objects to fetch per search query before reshuffling. |
| `spotifyPlaylistId` | The ID from a Spotify playlist share link: `open.spotify.com/playlist/`**`<this part>`**`?si=...`. Swap in your own playlist any time. |
| `weatherFallback` | `{ lat, lon, label: { en, hi } }` used for the header's weather readout when the visitor declines the geolocation prompt. |
| `fmStations` | List of `{ name, nameHi, uuid }` FM stations, identified by their [Radio Browser](https://www.radio-browser.info/) station UUID. Stream URLs are resolved fresh at play time, not hardcoded. |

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
- **← / →** — jump to the next photograph (keyboard only)
- The pill in the top right opens the sound panel — **Playlist** (Spotify) or
  **FM** (Indian radio), picked via tabs. The Spotify embed loads on first
  click, not on page load.
- The bottom-right arrows/play button are music transport for FM: previous
  station, play/pause, next station. Switching to the FM tab stops Spotify
  (and vice versa) so only one plays at a time.

## Host it

It's a static site — any of these work with zero configuration:

- **GitHub Pages** — push the folder to a repo, enable Pages on the `main`
  branch
- **Netlify / Vercel** — drag the folder into their dashboard, or connect
  the repo
- Any static file host, or even just a local `python -m http.server`

## Notes on the sources

- Images and their metadata come from the [Met Open Access
  API](https://metmuseum.github.io/), which is free to use without a key.
  Only objects flagged `isPublicDomain` (CC0) are shown. The plaque displays
  the title and artist/culture credit pulled straight from each object's
  Met record.
- Music plays through Spotify's own official embedded player (an `<iframe>`
  pointed at `open.spotify.com/embed/...`) — this project doesn't host or
  stream any audio itself.
- FM stations stream directly from each broadcaster's own server via a plain
  `<audio>` tag; [Radio Browser](https://www.radio-browser.info/) is only
  used to resolve the current live URL for a station's UUID, not to proxy
  the audio.
