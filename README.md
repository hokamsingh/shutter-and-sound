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
| `weatherFallback` | `{ lat, lon, label }` used for the header's weather readout when the visitor declines the geolocation prompt. |

Colors, type, and layout live in `css/style.css` as CSS custom properties at
the top of the file (`--ink`, `--brass`, `--rust`, etc.) if you want to
retheme it.

## Controls

- **← / →** or the on-screen arrows — jump to the next photograph
- **Space** or the pause button — pause/resume the rotation
- The pill in the top right opens a compact Spotify player (loads on first
  click, not on page load)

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
