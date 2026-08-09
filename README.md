# Shutter & Sound

A slow-rotating wall of photographs pulled live from Wikimedia Commons'
"Featured pictures" collection — real title, real photographer credit, on a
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
[Lorem Picsum](https://picsum.photos) automatically if Commons is
unreachable, so it never sits on a blank screen.

## Customize it

Everything you'd want to change lives at the top of `js/app.js`, in the
`CONFIG` object:

| Setting | What it does |
|---|---|
| `rotationSeconds` | How long each photograph stays up before the next one fades in. |
| `commonsCategories` | List of Wikimedia Commons categories to pull from — each queue refill picks one at random. Defaults to Indian painting categories (Mughal miniatures, Rajput, Pahari, Madhubani, Tanjore, Kalighat, Warli). Browse [commons.wikimedia.org](https://commons.wikimedia.org) for others — any category made of files works. |
| `batchSize` | How many candidate images to fetch per batch before reshuffling. |
| `spotifyPlaylistId` | The ID from a Spotify playlist share link: `open.spotify.com/playlist/`**`<this part>`**`?si=...`. Swap in your own playlist any time. |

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

- Images and their metadata come from the [Wikimedia Commons
  API](https://www.mediawiki.org/wiki/API:Main_page), which is free to use
  without a key. The plaque displays the title and photographer credit
  pulled straight from each file's Commons page.
- Music plays through Spotify's own official embedded player (an `<iframe>`
  pointed at `open.spotify.com/embed/...`) — this project doesn't host or
  stream any audio itself.
