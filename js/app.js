/* ==========================================================================
   Shutter & Sound
   A slow-rotating wall mixing Indian art (Met Museum API), calm/serene art
   more broadly (Wikimedia Commons search — landscapes, moonlight, portraits,
   and named painters like Ravi Varma, Rembrandt, Vermeer, Monet), and a
   hand-curated set of public-domain classic Bollywood posters — each shown
   with its real title and artist/culture credit on a museum-style plaque.
   No API keys, no backend, CC0/public-domain-only.
   Falls back to Lorem Picsum if a source can't be reached (offline, CORS,
   flaky network) so the page never sits on a blank frame.
   ========================================================================== */

const CONFIG = {
  // How long each photograph stays on screen, in seconds.
  rotationSeconds: 10,

  // Search terms hitting the Met's Asian Art department (id 6). Each queue
  // refill picks one at random, so the wall cycles through all of them over
  // time. Swap in your own — anything that returns CC0 hits with images works.
  metDepartmentId: 6,
  metSearchTerms: [
    "Mughal painting",
    "Rajput painting",
    "Pahari painting",
    "Company painting India",
    "Deccani painting",
    "Kalighat painting",
    "Indian miniature painting",
  ],

  // How many candidate objects to pull per search query before reshuffling.
  // Kept fairly low on purpose — a bigger batch means more turns showing
  // images from the same search term before the term rotates, which is
  // most of why the wall felt repetitive.
  batchSize: 24,

  // Search terms hitting Wikimedia Commons' full-text file search — calm/
  // serene themes and named painters, broader than just Indian art, so the
  // wall doesn't repeat as fast. Each queue refill picks one at random.
  // Named-painter terms return far cleaner results than generic theme
  // words (which pull in book-scan PDFs, unrelated photos, etc.) — Commons'
  // relevance ranking for "Rembrandt painting" is basically all Rembrandt,
  // while "garden" alone pulls in anything mentioning a garden.
  calmSearchTerms: [
    "water lilies painting",
    "tranquil landscape painting",
    "misty mountains painting",
    "garden path painting",
    "moonlight painting",
    "still life flowers painting",
    "young woman portrait painting",
    "girl portrait painting",
    "Raja Ravi Varma painting",
    "Abanindranath Tagore painting",
    "Amrita Sher-Gil painting",
    "Rembrandt painting",
    "Vermeer painting",
    "Botticelli painting",
    "Renoir painting",
    "William Bouguereau painting",
    "Vincent van Gogh painting",
    "Leonardo da Vinci painting",
    "Claude Monet painting",
  ],

  // Roughly how the wall splits between sources: 15% classic Bollywood
  // posters, and the rest split evenly between Met (Indian art) and Commons
  // (calm/serene, broader). Numbers don't need to sum to 1 — see
  // fetchNextPhoto's roll logic.
  posterFrequency: 0.15,
  metFrequency: 0.5, // of the non-poster remainder

  // Paste the playlist ID from a Spotify share link:
  // open.spotify.com/playlist/<THIS PART>?si=...
  spotifyPlaylistId: "2AVjI8Z57bqMJVtU3V9X1Q",

  // Used for the weather readout when the visitor declines the geolocation
  // prompt (or their browser lacks it).
  weatherFallback: { lat: 28.6139, lon: 77.2090, label: { en: "New Delhi", hi: "नई दिल्ली" } },

  // FM stations, identified by their Radio Browser (radio-browser.info)
  // station UUID. The live stream URL is resolved at play time via their
  // /json/url/<uuid> endpoint rather than hardcoded, so a station whose
  // server IP changes doesn't silently break the page. Vividh Bharti and a
  // couple of other candidates were dropped from this shortlist — their
  // streams are HLS (.m3u8) or plain http, which don't play reliably via a
  // plain <audio> tag on an https page.
  fmStations: [
    { name: "Retro Bollywood", nameHi: "रेट्रो बॉलीवुड", uuid: "12f9a2e7-c667-47c9-81de-96bbd79e6375" },
    { name: "Retro Bollywood 90s", nameHi: "रेट्रो बॉलीवुड 90s", uuid: "6560f39b-7a31-4f77-abf1-8cb9528c51c0" },
    { name: "Hits of Bollywood", nameHi: "बॉलीवुड के हिट्स", uuid: "73a9ae9d-9d9b-4b94-a20c-63bb5e630352" },
    { name: "New Hits of Bollywood", nameHi: "बॉलीवुड के नए हिट्स", uuid: "1bbb4664-d187-49f1-b328-b2f3888fef36" },
    { name: "Goldy Evergreen", nameHi: "गोल्डी एवरग्रीन", uuid: "33fcdf94-5605-49bb-8e34-206f38c335dc" },
  ],

  // Hand-curated, individually license-verified (Commons "Public domain")
  // classic Hindi film posters. There's no reliable bulk source for this:
  // Commons has no umbrella "Bollywood posters" category, and Wikidata's
  // per-film "image" property is too noisy (red-carpet photos, unrelated
  // films, stills) to pull from automatically. All pre-1951, matching the
  // vintage feel of the rest of the wall.
  bollywoodPosters: [
    {
      title: "Devdas",
      credit: "Dir. P.C. Barua · New Theatres, 1935",
      url: "https://upload.wikimedia.org/wikipedia/commons/6/6d/Poster_de_Devdas_%281935%29.jpg",
    },
    {
      title: "Sikandar",
      credit: "Dir. Sohrab Modi · Minerva Movietone, 1941",
      url: "https://upload.wikimedia.org/wikipedia/commons/b/bb/Sikandar%2C_1941%2C_Sohrab_Modi.jpg",
    },
    {
      title: "Naya Sansar",
      credit: "Bombay Talkies, 1941",
      url: "https://upload.wikimedia.org/wikipedia/commons/7/75/Naya_Sansar_%281941%29.jpg",
    },
    {
      title: "Basant",
      credit: "Bombay Talkies, 1942",
      url: "https://upload.wikimedia.org/wikipedia/commons/9/92/Poster_de_Basant_%281942%29.jpg",
    },
    {
      title: "Prithvi Vallabh",
      credit: "Dir. Sohrab Modi · Minerva Movietone, 1943",
      url: "https://upload.wikimedia.org/wikipedia/commons/d/db/Prithvi_Vallabh_1943_poster.jpg",
    },
    {
      title: "Jogan",
      credit: "Dir. Kidar Sharma, 1950",
      url: "https://upload.wikimedia.org/wikipedia/commons/4/47/Jogan_film_poster.jpg",
    },
  ],
};

/* --------------------------------------------------------------------------
   Wallpaper source: The Met Open Access API, with a Picsum fallback
   -------------------------------------------------------------------------- */

const Met = {
  endpoint: "https://collectionapi.metmuseum.org/public/collection/v1",
  queue: [],

  async fill() {
    const term = CONFIG.metSearchTerms[
      Math.floor(Math.random() * CONFIG.metSearchTerms.length)
    ];
    const params = new URLSearchParams({
      departmentId: String(CONFIG.metDepartmentId),
      hasImages: "true",
      q: term,
    });
    const res = await fetch(`${this.endpoint}/search?${params}`);
    if (!res.ok) throw new Error(`Met search failed: ${res.status}`);
    const data = await res.json();
    const allIds = data.objectIDs || [];
    if (!allIds.length) throw new Error("Met search returned no objects");
    // Always slicing from the front means re-picking the same search term
    // later pulls the exact same top-relevance results — a big part of why
    // the wall felt repetitive. Take a random window instead.
    const maxStart = Math.max(0, allIds.length - CONFIG.batchSize);
    const start = Math.floor(Math.random() * (maxStart + 1));
    this.queue = shuffle(allIds.slice(start, start + CONFIG.batchSize));
  },

  async next() {
    // A handful of search hits 404 or lack a usable image (deaccessioned,
    // restricted, etc.) — skip a few before giving up to the Picsum fallback.
    for (let attempt = 0; attempt < 5; attempt++) {
      if (this.queue.length === 0) await this.fill();
      const id = this.queue.pop();
      try {
        return await this.fetchInfo(id);
      } catch (err) {
        console.warn(`Met object ${id} unusable, trying next:`, err.message);
      }
    }
    throw new Error("Met: exhausted retries without a usable object");
  },

  async fetchInfo(id) {
    const res = await fetch(`${this.endpoint}/objects/${id}`);
    if (!res.ok) throw new Error(`Met object failed: ${res.status}`);
    const data = await res.json();
    if (!data.isPublicDomain || !data.primaryImage) {
      throw new Error("Met object has no usable public-domain image");
    }
    return {
      url: data.primaryImage,
      title: data.title || "Untitled",
      credit: data.artistDisplayName || data.culture || "Unknown artist",
      sourceKey: "met",
    };
  },
};

const Posters = {
  queue: [],

  async next() {
    if (this.queue.length === 0) {
      this.queue = shuffle(CONFIG.bollywoodPosters.map((_, i) => i));
    }
    const poster = CONFIG.bollywoodPosters[this.queue.pop()];
    return {
      url: poster.url,
      title: poster.title,
      credit: poster.credit,
      sourceKey: "commons",
    };
  },
};

/* --------------------------------------------------------------------------
   Wallpaper source: Wikimedia Commons full-text file search — calm/serene
   themes, broader than the Met's Indian-only search. (Tried the Art
   Institute of Chicago's API first: real Water Lilies data, but their IIIF
   image server sends `cross-origin-resource-policy: same-origin` plus a
   Cloudflare bot-challenge on the image bytes themselves — it blocks
   hotlinking outright, not just scrapers, so <img>/background-image can
   never load it from another origin. Commons has genuine Monet/Vermeer/etc.
   scans and, like the Met, actually allows hotlinking.)
   -------------------------------------------------------------------------- */

const Calm = {
  endpoint: "https://commons.wikimedia.org/w/api.php",
  queue: [],

  async fill() {
    const term = CONFIG.calmSearchTerms[
      Math.floor(Math.random() * CONFIG.calmSearchTerms.length)
    ];
    const params = new URLSearchParams({
      action: "query",
      list: "search",
      srnamespace: "6",
      srsearch: term,
      srlimit: String(CONFIG.batchSize),
      format: "json",
      origin: "*",
    });
    const res = await fetch(`${this.endpoint}?${params}`);
    if (!res.ok) throw new Error(`Commons search failed: ${res.status}`);
    const data = await res.json();
    // Full-text search turns up book-scan PDFs, TIFF plates, and video
    // files alongside the actual paintings — a title match doesn't mean
    // it's a paintable image. Filter to real image formats up front.
    const titles = (data?.query?.search || [])
      .map((r) => r.title)
      .filter((title) => /\.(jpe?g|png|gif|webp)$/i.test(title));
    if (!titles.length) throw new Error("Commons search returned no usable images");
    this.queue = shuffle(titles);
  },

  async next() {
    // Full-text search occasionally turns up something non-free (a modern
    // press photo, a logo) alongside the paintings — skip those rather than
    // trusting every hit.
    for (let attempt = 0; attempt < 5; attempt++) {
      if (this.queue.length === 0) await this.fill();
      const title = this.queue.pop();
      try {
        return await this.fetchInfo(title);
      } catch (err) {
        console.warn(`Commons file "${title}" unusable, trying next:`, err.message);
      }
    }
    throw new Error("Calm: exhausted retries without a usable file");
  },

  async fetchInfo(title) {
    const params = new URLSearchParams({
      action: "query",
      titles: title,
      prop: "imageinfo",
      iiprop: "url|extmetadata",
      iiurlwidth: "1920",
      format: "json",
      origin: "*",
    });
    const res = await fetch(`${this.endpoint}?${params}`);
    if (!res.ok) throw new Error(`Commons info failed: ${res.status}`);
    const data = await res.json();
    const page = Object.values(data?.query?.pages || {})[0];
    const info = page?.imageinfo?.[0];
    if (!info) throw new Error("No imageinfo in response");

    const meta = info.extmetadata || {};
    const license = meta.LicenseShortName?.value || "";
    if (!/public domain|cc0|cc[\s-]?by/i.test(license)) {
      throw new Error(`Not a clearly free license: "${license}"`);
    }

    // Some Commons files carry raw Wikidata structured-data markup appended
    // to the caption (e.g. `label QS:Len,"..."`, `title QS:P1476,en:"..."`)
    // — cut off the property-name token plus everything after "QS:".
    const rawTitle = (meta.ObjectName?.value || meta.ImageDescription?.value || title.replace(/^File:/, ""))
      .replace(/\s*\S+\s+QS:[\s\S]*$/, "");
    const plaqueTitle = stripTags(rawTitle);
    const credit = stripTags(meta.Artist?.value || meta.Credit?.value || "Unknown artist");
    // Full-text search occasionally hits a scanned book page whose "Artist"
    // field is a whole preface paragraph — not usable as a plaque credit.
    if (plaqueTitle.length > 140 || credit.length > 140) {
      throw new Error("Title/credit metadata too long to be a real caption");
    }

    return {
      url: info.thumburl || info.url,
      title: plaqueTitle,
      credit,
      sourceKey: "commons",
    };
  },
};

const Picsum = {
  async next() {
    const seed = Math.floor(Math.random() * 100000);
    return {
      url: `https://picsum.photos/seed/${seed}/1920/1080`,
      // Unlike Met/poster titles/credits (real external data, left
      // untranslated), these are our own placeholder text — use i18n keys.
      titleKey: "untitled",
      creditKey: "loremPicsum",
      sourceKey: "picsum",
    };
  },
};

function pickSource() {
  if (CONFIG.bollywoodPosters.length > 0 && Math.random() < CONFIG.posterFrequency) {
    return Posters;
  }
  return Math.random() < CONFIG.metFrequency ? Met : Calm;
}

async function fetchNextPhoto() {
  try {
    return await pickSource().next();
  } catch (err) {
    console.warn("Falling back to Picsum:", err.message);
    return Picsum.next();
  }
}

function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function stripTags(html) {
  const div = document.createElement("div");
  div.innerHTML = html || "";
  return (div.textContent || div.innerText || "").trim();
}

function preload(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ url, aspect: img.naturalWidth / img.naturalHeight });
    img.onerror = reject;
    img.src = url;
  });
}

// A portrait-oriented painting on a wide desktop screen (or vice versa) can
// need `cover` to crop away more than half the image just to fill the
// container — recognizable compositions turn into an unrecognizable
// close-up. Below this visible-fraction threshold, letterbox it with
// `contain` instead (the dark --ink background shows through as a matte)
// rather than cropping it into nonsense.
const MIN_VISIBLE_FRACTION = 0.62;

function pickFit(imageAspect) {
  const viewportAspect = window.innerWidth / window.innerHeight;
  const visibleFraction = Math.min(imageAspect / viewportAspect, viewportAspect / imageAspect);
  return visibleFraction < MIN_VISIBLE_FRACTION ? "contain" : "cover";
}

/* --------------------------------------------------------------------------
   Rotation engine
   -------------------------------------------------------------------------- */

const frameA = document.getElementById("frameA");
const frameB = document.getElementById("frameB");
const plateNo = document.getElementById("plateNo");
const plateSource = document.getElementById("plateSource");
const plateTitle = document.getElementById("plateTitle");
const plateCredit = document.getElementById("plateCredit");

document.documentElement.style.setProperty("--rotation-seconds", CONFIG.rotationSeconds);

let activeFrame = frameA;
let idleFrame = frameB;
let plateCount = 0;
let paused = false;
let timer = null;
let driftToggle = false;
let lastPhoto = null;

const SOURCE_I18N_KEYS = { met: "sourceMet", commons: "sourceCommons", picsum: "sourcePicsum" };

function renderPlaque() {
  if (!lastPhoto) return;
  plateNo.textContent = t("plateNo", String(plateCount).padStart(3, "0"));
  plateSource.textContent = t(SOURCE_I18N_KEYS[lastPhoto.sourceKey]);
  plateTitle.textContent = lastPhoto.titleKey ? t(lastPhoto.titleKey) : lastPhoto.title;
  plateCredit.textContent = lastPhoto.creditKey ? t(lastPhoto.creditKey) : lastPhoto.credit;
}

async function showNext() {
  let photo;
  let loaded;
  try {
    photo = await fetchNextPhoto();
    loaded = await preload(photo.url);
  } catch {
    // Even the fallback failed (fully offline). Try again shortly.
    scheduleNext(4);
    return;
  }

  const fit = pickFit(loaded.aspect);
  idleFrame.style.backgroundImage = `url("${loaded.url}")`;
  idleFrame.style.backgroundSize = fit;
  idleFrame.style.backgroundPosition = fit === "contain" ? "center" : "center 22%";
  idleFrame.classList.toggle("drift-b", driftToggle);
  driftToggle = !driftToggle;

  // Force reflow so the animation restarts cleanly on the incoming frame.
  void idleFrame.offsetWidth;

  activeFrame.classList.remove("is-active");
  idleFrame.classList.add("is-active");
  [activeFrame, idleFrame] = [idleFrame, activeFrame];

  plateCount += 1;
  lastPhoto = photo;
  renderPlaque();

  scheduleNext();
}

function scheduleNext(overrideSeconds) {
  clearTimeout(timer);
  if (paused) return;
  const seconds = overrideSeconds ?? CONFIG.rotationSeconds;
  timer = setTimeout(showNext, seconds * 1000);
}

function goNext() {
  clearTimeout(timer);
  showNext();
}

const wallPauseBtn = document.getElementById("wallPauseBtn");

function togglePause() {
  paused = !paused;
  wallPauseBtn.innerHTML = paused ? "&#9654;" : "&#10073;&#10073;";
  wallPauseBtn.setAttribute("aria-label", t(paused ? "resumeWall" : "pauseWall"));
  if (!paused) scheduleNext();
  else clearTimeout(timer);
}

wallPauseBtn.addEventListener("click", togglePause);

// ←/→ still jump to the next photograph; the bottom-right on-screen buttons
// are music transport instead (see the FM section below).
document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") goNext();
  if (e.key === " ") { e.preventDefault(); togglePause(); }
});

showNext();

/* --------------------------------------------------------------------------
   Sound panel — Playlist (Spotify) / FM tabs. The Spotify iframe only has
   its own play controls, no postMessage API wired up, so switching to the
   FM tab unmounts it (clears src) to stop playback rather than leaving two
   audio sources running at once.
   -------------------------------------------------------------------------- */

const soundToggle = document.getElementById("soundToggle");
const soundPanel = document.getElementById("soundPanel");
const soundDot = document.getElementById("soundDot");
const soundLabel = document.getElementById("soundToggleLabel");
const spotifyFrame = document.getElementById("spotifyFrame");
const tabPlaylist = document.getElementById("tabPlaylist");
const tabFM = document.getElementById("tabFM");
const playlistView = document.getElementById("playlistView");
const fmView = document.getElementById("fmView");

let soundLoaded = false;

function loadSpotify() {
  spotifyFrame.src = `https://open.spotify.com/embed/playlist/${CONFIG.spotifyPlaylistId}?utm_source=generator&theme=0`;
  soundLoaded = true;
}

soundToggle.addEventListener("click", () => {
  const isOpen = soundToggle.getAttribute("aria-expanded") === "true";
  const next = !isOpen;

  soundToggle.setAttribute("aria-expanded", String(next));
  soundPanel.hidden = !next;
  soundLabel.textContent = t(next ? "hideMusic" : "playMusic");

  if (next && !soundLoaded && tabPlaylist.classList.contains("is-active")) {
    loadSpotify();
  }
});

function setActiveTab(tab) {
  const isPlaylist = tab === "playlist";

  tabPlaylist.classList.toggle("is-active", isPlaylist);
  tabPlaylist.setAttribute("aria-selected", String(isPlaylist));
  tabFM.classList.toggle("is-active", !isPlaylist);
  tabFM.setAttribute("aria-selected", String(!isPlaylist));

  playlistView.hidden = !isPlaylist;
  fmView.hidden = isPlaylist;

  if (isPlaylist) {
    stopFM();
    if (!soundLoaded) loadSpotify();
  } else {
    spotifyFrame.src = "";
    soundLoaded = false;
    // Opening the FM tab starts the default station right away, rather
    // than sitting idle on "Pick a station" until a second click.
    if (fmIndex === -1) playStation(0);
  }
}

tabPlaylist.addEventListener("click", () => setActiveTab("playlist"));
tabFM.addEventListener("click", () => setActiveTab("fm"));

/* --------------------------------------------------------------------------
   FM radio — station list lives in the panel, transport (prev/play-pause/
   next) is the bottom-right nav. Stream URLs are resolved fresh from
   Radio Browser at play time rather than hardcoded.
   -------------------------------------------------------------------------- */

const fmStationsEl = document.getElementById("fmStations");
const fmNowPlaying = document.getElementById("fmNowPlaying");
const fmOnAir = document.getElementById("fmOnAir");
const fmAudio = document.getElementById("fmAudio");
const prevBtn = document.getElementById("prevBtn");
const playPauseBtn = document.getElementById("playPauseBtn");
const nextBtn = document.getElementById("nextBtn");

let fmIndex = -1;

function stationName(station) {
  return currentLang === "hi" ? station.nameHi : station.name;
}

CONFIG.fmStations.forEach((station, i) => {
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "fmStations__btn";
  btn.textContent = station.name;
  btn.addEventListener("click", () => playStation(i));
  fmStationsEl.appendChild(btn);
});

function renderStationButtons() {
  [...fmStationsEl.children].forEach((btn, i) => {
    btn.textContent = stationName(CONFIG.fmStations[i]);
    btn.classList.toggle("is-active", i === fmIndex);
  });
  // "now playing" (not "tuning…") reflects the station name directly, so
  // it needs a refresh too when the language — and thus the label — changes.
  if (fmIndex >= 0 && !fmAudio.paused) {
    fmNowPlaying.textContent = stationName(CONFIG.fmStations[fmIndex]);
  }
}

function setPlayingUI(isPlaying) {
  playPauseBtn.innerHTML = isPlaying ? "&#10073;&#10073;" : "&#9654;";
  playPauseBtn.setAttribute("aria-label", t(isPlaying ? "pauseFM" : "playFM"));
  fmOnAir.classList.toggle("is-live", isPlaying);
}

async function resolveStationUrl(uuid) {
  const res = await fetch(`https://de1.api.radio-browser.info/json/url/${uuid}`);
  if (!res.ok) throw new Error(`Resolve failed: ${res.status}`);
  const data = await res.json();
  if (!data.url) throw new Error("No stream url in resolve response");
  return data.url;
}

async function playStation(index, attempt = 0) {
  if (attempt >= CONFIG.fmStations.length) {
    fmNowPlaying.textContent = t("noStations");
    setPlayingUI(false);
    return;
  }

  const station = CONFIG.fmStations[index];
  fmIndex = index;
  renderStationButtons();
  fmNowPlaying.textContent = t("tuning", stationName(station));
  setPlayingUI(false);

  try {
    const url = await resolveStationUrl(station.uuid);
    fmAudio.src = url;
    await fmAudio.play();
    fmNowPlaying.textContent = stationName(station);
    setPlayingUI(true);
  } catch (err) {
    console.warn(`FM station "${station.name}" failed, trying next:`, err.message);
    playStation((index + 1) % CONFIG.fmStations.length, attempt + 1);
  }
}

function stopFM() {
  fmAudio.pause();
  setPlayingUI(false);
}

fmAudio.addEventListener("error", () => {
  if (fmIndex >= 0) playStation((fmIndex + 1) % CONFIG.fmStations.length);
});

prevBtn.addEventListener("click", () => {
  const next = fmIndex <= 0 ? CONFIG.fmStations.length - 1 : fmIndex - 1;
  playStation(next);
});

nextBtn.addEventListener("click", () => {
  playStation(fmIndex < 0 ? 0 : (fmIndex + 1) % CONFIG.fmStations.length);
});

playPauseBtn.addEventListener("click", () => {
  if (fmIndex === -1) {
    playStation(0);
  } else if (fmAudio.paused) {
    // Re-resolve rather than just calling .play() — live stream redirects
    // carry a short-lived token, so a stale src can fail on resume.
    playStation(fmIndex);
  } else {
    fmAudio.pause();
    setPlayingUI(false);
  }
});

// Browsers block audio autoplay on page load without a user gesture — so
// instead, the moment the visitor's first interaction of any kind lands
// anywhere on the page, start the default FM station right then. That
// still counts as "plays on visit" for practical purposes without
// silently failing the way a real load-time autoplay would.
function autoPlayFMOnFirstInteraction() {
  if (fmIndex !== -1) return;
  playStation(0);
}
["pointerdown", "keydown", "touchstart"].forEach((evt) => {
  document.addEventListener(evt, autoPlayFMOnFirstInteraction, { once: true });
});

/* --------------------------------------------------------------------------
   i18n — English / Hindi UI strings. Artwork titles/credits come straight
   from the Met and aren't translated; this only covers our own chrome.
   -------------------------------------------------------------------------- */

const I18N = {
  en: {
    markText: "Shutter & Sound",
    playMusic: "Play music",
    hideMusic: "Hide music",
    tabPlaylist: "Playlist",
    tabFM: "FM",
    pickStation: "Pick a station",
    tuning: (name) => `Tuning ${name}…`,
    noStations: "No stations available right now",
    openingGallery: "Opening the gallery…",
    langToggleLabel: "Switch to Hindi",
    langToggleText: "हिं",
    plateNo: (n) => `Plate No. ${n}`,
    sourceMet: "The Metropolitan Museum of Art",
    sourceCommons: "Wikimedia Commons",
    sourcePicsum: "Lorem Picsum (offline fallback)",
    untitled: "Untitled",
    loremPicsum: "Lorem Picsum",
    prevStation: "Previous FM station",
    nextStation: "Next FM station",
    playFM: "Play FM radio",
    pauseFM: "Pause FM radio",
    musicControlsAria: "Music controls",
    pauseWall: "Pause wall",
    resumeWall: "Resume wall",
  },
  hi: {
    markText: "शटर और साउंड",
    playMusic: "संगीत चलाएँ",
    hideMusic: "संगीत छुपाएँ",
    tabPlaylist: "प्लेलिस्ट",
    tabFM: "एफ.एम.",
    pickStation: "स्टेशन चुनें",
    tuning: (name) => `${name} ट्यून हो रहा है…`,
    noStations: "अभी कोई स्टेशन उपलब्ध नहीं है",
    openingGallery: "गैलरी खुल रही है…",
    langToggleLabel: "Switch to English",
    langToggleText: "EN",
    plateNo: (n) => `पट्टिका सं. ${n}`,
    sourceMet: "मेट्रोपॉलिटन कला संग्रहालय",
    sourceCommons: "विकिमीडिया कॉमन्स",
    sourcePicsum: "लोरम पिक्सम (ऑफ़लाइन फ़ॉलबैक)",
    untitled: "शीर्षकहीन",
    loremPicsum: "लोरम पिक्सम",
    prevStation: "पिछला एफ.एम. स्टेशन",
    nextStation: "अगला एफ.एम. स्टेशन",
    playFM: "एफ.एम. रेडियो चलाएँ",
    pauseFM: "एफ.एम. रेडियो रोकें",
    musicControlsAria: "संगीत नियंत्रण",
    pauseWall: "दीवार रोकें",
    resumeWall: "दीवार फिर से चलाएँ",
  },
};

let currentLang = "en";

function t(key, ...args) {
  const entry = I18N[currentLang][key];
  return typeof entry === "function" ? entry(...args) : entry;
}

const markTextEl = document.getElementById("markText");
const langToggle = document.getElementById("langToggle");
const musicControls = document.getElementById("musicControls");

function applyLanguage(lang) {
  currentLang = lang;
  document.documentElement.lang = lang;
  document.title = t("markText");

  markTextEl.textContent = t("markText");
  langToggle.textContent = t("langToggleText");
  langToggle.setAttribute("aria-label", t("langToggleLabel"));

  const soundOpen = soundToggle.getAttribute("aria-expanded") === "true";
  soundLabel.textContent = t(soundOpen ? "hideMusic" : "playMusic");
  tabPlaylist.textContent = t("tabPlaylist");
  tabFM.textContent = t("tabFM");

  musicControls.setAttribute("aria-label", t("musicControlsAria"));
  prevBtn.setAttribute("aria-label", t("prevStation"));
  nextBtn.setAttribute("aria-label", t("nextStation"));
  setPlayingUI(!fmAudio.paused && fmIndex >= 0);
  renderStationButtons();
  wallPauseBtn.setAttribute("aria-label", t(paused ? "resumeWall" : "pauseWall"));

  if (fmIndex === -1) fmNowPlaying.textContent = t("pickStation");
  if (plateCount === 0) {
    plateTitle.textContent = t("openingGallery");
  } else {
    renderPlaque();
  }

  updateClock();
  renderWeather();
}

langToggle.addEventListener("click", () => {
  applyLanguage(currentLang === "en" ? "hi" : "en");
});

/* --------------------------------------------------------------------------
   IST clock + local weather — sits next to the mark, top left
   -------------------------------------------------------------------------- */

const istClock = document.getElementById("istClock");
const localWeather = document.getElementById("localWeather");

function buildClockFormatter(lang) {
  return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: true,
    numberingSystem: "latn",
  });
}

function updateClock() {
  const formatter = buildClockFormatter(currentLang);
  istClock.textContent = `${formatter.format(new Date())} IST`;
}
setInterval(updateClock, 1000);

const WEATHER_DESCRIPTIONS = {
  en: {
    0: "Clear", 1: "Mostly clear", 2: "Partly cloudy", 3: "Overcast",
    45: "Fog", 48: "Fog",
    51: "Drizzle", 53: "Drizzle", 55: "Drizzle",
    61: "Rain", 63: "Rain", 65: "Heavy rain",
    71: "Snow", 73: "Snow", 75: "Heavy snow",
    80: "Showers", 81: "Showers", 82: "Violent showers",
    95: "Thunderstorm", 96: "Thunderstorm", 99: "Thunderstorm",
  },
  hi: {
    0: "साफ़", 1: "ज़्यादातर साफ़", 2: "आंशिक बादल", 3: "बादल छाए",
    45: "कोहरा", 48: "कोहरा",
    51: "बूंदाबांदी", 53: "बूंदाबांदी", 55: "बूंदाबांदी",
    61: "बारिश", 63: "बारिश", 65: "भारी बारिश",
    71: "बर्फ़बारी", 73: "बर्फ़बारी", 75: "भारी बर्फ़बारी",
    80: "बौछारें", 81: "बौछारें", 82: "तेज़ बौछारें",
    95: "आंधी-तूफ़ान", 96: "आंधी-तूफ़ान", 99: "आंधी-तूफ़ान",
  },
};

// Raw values from the last successful fetch, re-rendered in the active
// language without a network round trip when the visitor switches language.
let lastWeather = null; // { temp, code, label? }

async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current_weather: "true",
  });
  const res = await fetch(`https://api.open-meteo.com/v1/forecast?${params}`);
  if (!res.ok) throw new Error(`Weather fetch failed: ${res.status}`);
  const data = await res.json();
  const current = data?.current_weather;
  if (!current) throw new Error("No current_weather in response");
  return { temp: Math.round(current.temperature), code: current.weathercode };
}

function renderWeather() {
  if (!lastWeather) return;
  const desc = WEATHER_DESCRIPTIONS[currentLang][lastWeather.code] || "—";
  const text = `${lastWeather.temp}°C · ${desc}`;
  const label = lastWeather.label ? lastWeather.label[currentLang] : null;
  localWeather.textContent = label ? `${text} (${label})` : text;
}

function showFallbackWeather() {
  const { lat, lon, label } = CONFIG.weatherFallback;
  fetchWeather(lat, lon)
    .then((weather) => { lastWeather = { ...weather, label }; renderWeather(); })
    .catch(() => { localWeather.textContent = ""; });
}

function showLocalWeather() {
  if (!navigator.geolocation) {
    showFallbackWeather();
    return;
  }
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      fetchWeather(pos.coords.latitude, pos.coords.longitude)
        .then((weather) => { lastWeather = weather; renderWeather(); })
        .catch(showFallbackWeather);
    },
    showFallbackWeather,
    { timeout: 6000 }
  );
}
showLocalWeather();

applyLanguage("en");
