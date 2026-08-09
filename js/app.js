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
    "autumn forest painting",
    "mountain lake painting",
    "sunset seascape painting",
    "cherry blossom painting",
    "waterfall painting",
    "river landscape painting",
    "Madhubani painting",
    "Warli painting",
    "Pattachitra painting",
    "Gond painting",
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

  // Fraction (0-1) of wall turns whose plaque also shows a couplet below
  // the credit line — a quiet aside, not a claim about the artwork itself.
  coupletFrequency: 0.3,

  // All poets died 100+ years before this project (the most recent is
  // Iqbal, 1938 — public domain everywhere, no copyright ambiguity). Each
  // couplet is among its poet's most widely quoted lines, picked for
  // confidence in accuracy over breadth — deliberately not scraped or
  // generated, since misquoting these would be worse than a shorter list.
  couplets: [
    { text: "हज़ारों ख़्वाहिशें ऐसी कि हर ख़्वाहिश पे दम निकले\nबहुत निकले मेरे अरमान लेकिन फिर भी कम निकले", author: "मिर्ज़ा ग़ालिब" },
    { text: "दिल-ए-नादाँ तुझे हुआ क्या है\nआख़िर इस दर्द की दवा क्या है", author: "मिर्ज़ा ग़ालिब" },
    { text: "यह न थी हमारी क़िस्मत कि विसाल-ए-यार होता\nअगर और जीते रहते यही इंतज़ार होता", author: "मिर्ज़ा ग़ालिब" },
    { text: "कोई उम्मीद बर नहीं आती\nकोई सूरत नज़र नहीं आती", author: "मिर्ज़ा ग़ालिब" },
    { text: "रगों में दौड़ते फिरने के हम नहीं क़ाइल\nजब आँख ही से न टपका तो फिर लहू क्या है", author: "मिर्ज़ा ग़ालिब" },
    { text: "पत्ता पत्ता बूटा बूटा हाल हमारा जाने है\nजाने न जाने गुल ही न जाने बाग़ तो सारा जाने है", author: "मीर तक़ी मीर" },
    { text: "इब्तिदा-ए-इश्क़ है रोता है क्या\nआगे आगे देखिए होता है क्या", author: "मीर तक़ी मीर" },
    { text: "उलटी हो गईं सब तदबीरें, कुछ न दवा ने काम किया\nदेखा इस बीमारी-ए-दिल ने आख़िर काम तमाम किया", author: "मीर तक़ी मीर" },
    { text: "सारे जहाँ से अच्छा हिंदोस्ताँ हमारा\nहम बुलबुलें हैं इसकी, ये गुलसिताँ हमारा", author: "अल्लामा इक़बाल" },
    { text: "खुदी को कर बुलंद इतना कि हर तक़दीर से पहले\nखुदा बंदे से खुद पूछे बता तेरी रज़ा क्या है", author: "अल्लामा इक़बाल" },
    { text: "न किसी की आँख का नूर हूँ, न किसी के दिल का क़रार हूँ\nजो किसी के काम न आ सके, मैं वो एक मुश्त-ए-ग़ुबार हूँ", author: "बहादुर शाह ज़फ़र" },
    { text: "उम्र-ए-दराज़ माँग कर लाए थे चार दिन\nदो आरज़ू में कट गए दो इंतज़ार में", author: "बहादुर शाह ज़फ़र" },
    { text: "गोरी सोवे सेज पर, मुख पर डारे केस\nचल खुसरो घर आपने, रैन भई चहुँ देस", author: "अमीर ख़ुसरो" },
    { text: "उर्दू है जिसका नाम हमीं जानते हैं 'दाग़'\nसारे जहाँ में धूम हमारी ज़बान की है", author: "दाग़ देहलवी" },
    { text: "तुम मेरे पास होते हो गोया\nजब कोई दूसरा नहीं होता", author: "मोमिन ख़ान मोमिन" },
  ],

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

  // "Curated aesthetic" mode (settings panel toggle) — swaps the whole
  // wall to Unsplash photography instead of the Met/Commons/poster
  // rotation. Uses the free tier's public Access Key, which is meant to
  // be used client-side for demo apps like this one — unlike a secret
  // key, it's fine to ship in front-end code. Get your own free key at
  // unsplash.com/developers (demo tier: 50 requests/hour, no approval
  // wait). Leave empty to disable the toggle entirely.
  unsplashAccessKey: "vXiwIZS0fWGaq7BnsLU5wljtsjbzikMW2J0md7lnRY4",

  // Second curated-aesthetic source, alternated with Unsplash — 200
  // requests/hour on the free tier vs Unsplash's 50, so between the two
  // there's real headroom. Get your own free key at pexels.com/api
  // (instant, no approval wait). Leave empty to use Unsplash only.
  pexelsApiKey: "yFJr2THVr73DBS2re1x1NHJPqbIj2yoModiOXflzYQIWSxAKKPfHvgxv",

  curatedAestheticSearchTerms: [
    "vinyl record",
    "cassette tape",
    "vintage radio",
    "record player",
    "polaroid camera",
    "film camera",
    "vintage car",
    "vintage typewriter",
    "vintage suitcase",
    "old book library",
  ],
};

/* --------------------------------------------------------------------------
   Session-wide "already shown" tracking, shared across every source. Even
   with a random result window (Met) or many search terms (Calm), the same
   term can get re-picked within a session and hand back mostly-the-same
   batch — this is the actual backstop against that reading as "repeats".
   Capped so a very long session eventually lets old content resurface
   instead of the set growing forever.
   -------------------------------------------------------------------------- */

const shownUrls = new Set();

function markShown(url) {
  shownUrls.add(url);
  if (shownUrls.size > 400) shownUrls.clear();
}

// Avoid re-picking the same search term as the immediately previous fill
// for a given source — cheap insurance against "just showed this exact
// clump of results" right after a queue refill.
function pickTerm(terms, source) {
  if (terms.length <= 1) return terms[0];
  let term = terms[Math.floor(Math.random() * terms.length)];
  if (term === source.lastTerm) {
    term = terms[Math.floor(Math.random() * terms.length)];
  }
  source.lastTerm = term;
  return term;
}

/* --------------------------------------------------------------------------
   Wallpaper source: The Met Open Access API, with a Picsum fallback
   -------------------------------------------------------------------------- */

const Met = {
  endpoint: "https://collectionapi.metmuseum.org/public/collection/v1",
  queue: [],
  lastTerm: null,

  async fill() {
    const term = pickTerm(CONFIG.metSearchTerms, this);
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
    // restricted, etc.), or turn out to be something already shown this
    // session — skip a few before giving up to the Picsum fallback.
    for (let attempt = 0; attempt < 5; attempt++) {
      if (this.queue.length === 0) await this.fill();
      const id = this.queue.pop();
      try {
        const photo = await this.fetchInfo(id);
        if (shownUrls.has(photo.url)) throw new Error("Already shown this session");
        return photo;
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
  lastTerm: null,

  async fill() {
    const term = pickTerm(CONFIG.calmSearchTerms, this);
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
    // press photo, a logo) alongside the paintings, or something already
    // shown this session — skip those rather than trusting every hit.
    for (let attempt = 0; attempt < 5; attempt++) {
      if (this.queue.length === 0) await this.fill();
      const title = this.queue.pop();
      try {
        const photo = await this.fetchInfo(title);
        if (shownUrls.has(photo.url)) throw new Error("Already shown this session");
        return photo;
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

/* --------------------------------------------------------------------------
   Wallpaper sources: Unsplash and Pexels — only used in "curated aesthetic"
   mode (settings panel toggle), instead of the usual Met/Commons/poster
   mix. Alternated so the combined free-tier headroom (50/hr + 200/hr) goes
   further than either alone. Both require a visible photographer credit
   linking back to their profile, and a link back to the platform itself —
   see sourceUrl/creditUrl below and how renderPlaque uses them.
   -------------------------------------------------------------------------- */

const Unsplash = {
  endpoint: "https://api.unsplash.com/photos/random",
  homeUrl: "https://unsplash.com",
  lastTerm: null,

  async next() {
    const term = pickTerm(CONFIG.curatedAestheticSearchTerms, this);
    const params = new URLSearchParams({
      query: term,
      orientation: "landscape",
      content_filter: "high",
      client_id: CONFIG.unsplashAccessKey,
    });
    const res = await fetch(`${this.endpoint}?${params}`);
    if (!res.ok) throw new Error(`Unsplash search failed: ${res.status}`);
    const data = await res.json();
    if (!data?.urls?.regular) throw new Error("Unsplash returned no photo");

    // Required by Unsplash's API guidelines whenever a photo is actually
    // shown to a user — fire-and-forget, doesn't block the photo loading.
    if (data.links?.download_location) {
      fetch(`${data.links.download_location}&client_id=${CONFIG.unsplashAccessKey}`).catch(() => {});
    }

    return {
      url: data.urls.regular,
      title: data.description || data.alt_description || "Untitled",
      credit: data.user?.name || "Unsplash",
      creditUrl: data.user?.links?.html,
      sourceKey: "unsplash",
      sourceUrl: this.homeUrl,
    };
  },
};

const Pexels = {
  endpoint: "https://api.pexels.com/v1/search",
  homeUrl: "https://www.pexels.com",
  lastTerm: null,

  async next() {
    const term = pickTerm(CONFIG.curatedAestheticSearchTerms, this);
    // Randomize the page rather than always page 1, for the same reason
    // Met/Calm avoid always slicing the front of their result lists.
    const page = 1 + Math.floor(Math.random() * 5);
    const params = new URLSearchParams({
      query: term,
      per_page: String(CONFIG.batchSize),
      page: String(page),
      orientation: "landscape",
    });
    const res = await fetch(`${this.endpoint}?${params}`, {
      headers: { Authorization: CONFIG.pexelsApiKey },
    });
    if (!res.ok) throw new Error(`Pexels search failed: ${res.status}`);
    const data = await res.json();
    const photos = data?.photos || [];
    if (!photos.length) throw new Error("Pexels returned no photos");
    const photo = photos[Math.floor(Math.random() * photos.length)];

    return {
      url: photo.src.large2x || photo.src.large,
      title: photo.alt || "Untitled",
      credit: photo.photographer || "Pexels",
      creditUrl: photo.photographer_url,
      sourceKey: "pexels",
      sourceUrl: this.homeUrl,
    };
  },
};

let curatedAestheticMode = false;
let picsumOnlyMode = false;

function pickCuratedSource() {
  if (CONFIG.pexelsApiKey && Math.random() < 0.5) return Pexels;
  return Unsplash;
}

function pickSource() {
  if (picsumOnlyMode) return Picsum;
  if (curatedAestheticMode) return pickCuratedSource();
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
const plaqueCouplet = document.getElementById("plaqueCouplet");

document.documentElement.style.setProperty("--rotation-seconds", CONFIG.rotationSeconds);

let activeFrame = frameA;
let idleFrame = frameB;
let plateCount = 0;
let paused = false;
let timer = null;
let driftToggle = false;
let lastPhoto = null;

const SOURCE_I18N_KEYS = { met: "sourceMet", commons: "sourceCommons", picsum: "sourcePicsum", unsplash: "sourceUnsplash", pexels: "sourcePexels" };

// Pexels requires a visible link back to the platform and the
// photographer's profile; Unsplash strongly encourages the same. Renders
// a real <a> (not innerHTML string interpolation, since text/URLs come
// from third-party API responses) when a link is available, plain text
// otherwise — every other source has no link to show.
function renderLinkable(el, text, url) {
  el.textContent = "";
  if (!url) {
    el.textContent = text;
    return;
  }
  const a = document.createElement("a");
  a.href = url;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  a.textContent = text;
  el.appendChild(a);
}

function renderPlaque() {
  if (!lastPhoto) return;
  plateNo.textContent = t("plateNo", String(plateCount).padStart(3, "0"));
  renderLinkable(plateSource, t(SOURCE_I18N_KEYS[lastPhoto.sourceKey]), lastPhoto.sourceUrl);
  plateTitle.textContent = lastPhoto.titleKey ? t(lastPhoto.titleKey) : lastPhoto.title;
  renderLinkable(plateCredit, lastPhoto.creditKey ? t(lastPhoto.creditKey) : lastPhoto.credit, lastPhoto.creditUrl);

  // A couplet is a quiet aside, not a claim about the artwork — decided
  // once per photo (see showNext) so it doesn't change on a language
  // toggle, and shown as-is regardless of EN/HI since it's quoting
  // original-language poetry rather than our own UI chrome.
  if (lastPhoto.couplet) {
    plaqueCouplet.textContent = `${lastPhoto.couplet.text}\n— ${lastPhoto.couplet.author}`;
    plaqueCouplet.hidden = false;
  } else {
    plaqueCouplet.hidden = true;
  }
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
  markShown(photo.url);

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
  photo.couplet = Math.random() < CONFIG.coupletFrequency
    ? CONFIG.couplets[Math.floor(Math.random() * CONFIG.couplets.length)]
    : null;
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
    sourceUnsplash: "Unsplash",
    sourcePexels: "Pexels",
    untitled: "Untitled",
    loremPicsum: "Lorem Picsum",
    prevStation: "Previous FM station",
    nextStation: "Next FM station",
    playFM: "Play FM radio",
    pauseFM: "Pause FM radio",
    musicControlsAria: "Music controls",
    pauseWall: "Pause wall",
    resumeWall: "Resume wall",
    settingsAria: "Settings",
    curatedAestheticLabel: "Curated aesthetic mode",
    curatedAestheticHint: "A vintage/lo-fi photo wall (Unsplash + Pexels) instead of the art collection — real photographer credit on every plate.",
    picsumModeLabel: "Lorem Picsum mode",
    picsumModeHint: "Just the placeholder-photo fallback, on purpose — no search, no credits, pure random.",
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
    sourceUnsplash: "Unsplash",
    sourcePexels: "Pexels",
    untitled: "शीर्षकहीन",
    loremPicsum: "लोरम पिक्सम",
    prevStation: "पिछला एफ.एम. स्टेशन",
    nextStation: "अगला एफ.एम. स्टेशन",
    playFM: "एफ.एम. रेडियो चलाएँ",
    pauseFM: "एफ.एम. रेडियो रोकें",
    musicControlsAria: "संगीत नियंत्रण",
    pauseWall: "दीवार रोकें",
    resumeWall: "दीवार फिर से चलाएँ",
    settingsAria: "सेटिंग्स",
    curatedAestheticLabel: "क्यूरेटेड एस्थेटिक मोड",
    curatedAestheticHint: "कला संग्रह की जगह एक विंटेज/लो-फ़ाई फ़ोटो दीवार (Unsplash + Pexels) — हर पट्टिका पर असली फ़ोटोग्राफ़र का श्रेय।",
    picsumModeLabel: "लोरम पिक्सम मोड",
    picsumModeHint: "सिर्फ़ प्लेसहोल्डर-फ़ोटो फ़ॉलबैक, जानबूझकर — कोई खोज नहीं, कोई श्रेय नहीं, बस रैंडम।",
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

  settingsToggle.setAttribute("aria-label", t("settingsAria"));
  curatedAestheticLabel.textContent = t("curatedAestheticLabel");
  curatedAestheticHint.textContent = t("curatedAestheticHint");
  picsumModeLabel.textContent = t("picsumModeLabel");
  picsumModeHint.textContent = t("picsumModeHint");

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
   Settings panel — curated-aesthetic mode and Lorem Picsum mode. The two
   are mutually exclusive (both replace the whole wall), so turning one on
   turns the other off.
   -------------------------------------------------------------------------- */

const settingsToggle = document.getElementById("settingsToggle");
const settingsPanel = document.getElementById("settingsPanel");
const curatedAestheticLabel = document.getElementById("curatedAestheticLabel");
const curatedAestheticHint = document.getElementById("curatedAestheticHint");
const curatedAestheticToggle = document.getElementById("curatedAestheticToggle");
const picsumModeLabel = document.getElementById("picsumModeLabel");
const picsumModeHint = document.getElementById("picsumModeHint");
const picsumModeToggle = document.getElementById("picsumModeToggle");

const CURATED_STORAGE_KEY = "shutterSound.curatedAesthetic";
const PICSUM_STORAGE_KEY = "shutterSound.picsumOnly";

settingsToggle.addEventListener("click", () => {
  const isOpen = settingsToggle.getAttribute("aria-expanded") === "true";
  const next = !isOpen;
  settingsToggle.setAttribute("aria-expanded", String(next));
  settingsPanel.hidden = !next;
});

curatedAestheticToggle.addEventListener("change", () => {
  curatedAestheticMode = curatedAestheticToggle.checked;
  localStorage.setItem(CURATED_STORAGE_KEY, String(curatedAestheticMode));
  if (curatedAestheticMode && picsumOnlyMode) {
    picsumOnlyMode = false;
    picsumModeToggle.checked = false;
    localStorage.setItem(PICSUM_STORAGE_KEY, "false");
  }
  goNext();
});

picsumModeToggle.addEventListener("change", () => {
  picsumOnlyMode = picsumModeToggle.checked;
  localStorage.setItem(PICSUM_STORAGE_KEY, String(picsumOnlyMode));
  if (picsumOnlyMode && curatedAestheticMode) {
    curatedAestheticMode = false;
    curatedAestheticToggle.checked = false;
    localStorage.setItem(CURATED_STORAGE_KEY, "false");
  }
  goNext();
});

if (!CONFIG.unsplashAccessKey && !CONFIG.pexelsApiKey) {
  curatedAestheticToggle.closest(".settingsPanel__row").hidden = true;
  curatedAestheticHint.hidden = true;
} else if (localStorage.getItem(CURATED_STORAGE_KEY) === "true") {
  curatedAestheticMode = true;
  curatedAestheticToggle.checked = true;
}

if (localStorage.getItem(PICSUM_STORAGE_KEY) === "true") {
  picsumOnlyMode = true;
  picsumModeToggle.checked = true;
}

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
