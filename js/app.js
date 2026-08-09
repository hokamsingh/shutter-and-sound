/* ==========================================================================
   Shutter & Sound
   A slow-rotating wall of photographs pulled live from Wikimedia Commons'
   "Featured pictures" category (public, no key required), each shown with
   its real title and photographer credit on a museum-style plaque.
   Falls back to Lorem Picsum if Commons can't be reached (offline, CORS,
   flaky network) so the page never sits on a blank frame.
   ========================================================================== */

const CONFIG = {
  // How long each photograph stays on screen, in seconds.
  rotationSeconds: 16,

  // Any Wikimedia Commons categories work here — mix in your own themes,
  // e.g. "Category:Quality images of night skies". Each queue refill picks
  // one category at random, so the wall cycles through all of them over time.
  commonsCategories: [
    "Category:Mughal miniatures",
    "Category:Rajput painting",
    "Category:Pahari painting",
    "Category:Madhubani painting",
    "Category:Tanjore paintings",
    "Category:Kalighat painting",
    "Category:Warli paintings",
  ],

  // How many candidate images to pull from a category per batch.
  batchSize: 60,

  // Paste the playlist ID from a Spotify share link:
  // open.spotify.com/playlist/<THIS PART>?si=...
  spotifyPlaylistId: "2AVjI8Z57bqMJVtU3V9X1Q",

  // Used for the weather readout when the visitor declines the geolocation
  // prompt (or their browser lacks it).
  weatherFallback: { lat: 28.6139, lon: 77.2090, label: "New Delhi" },
};

/* --------------------------------------------------------------------------
   Wallpaper source: Wikimedia Commons, with a Picsum fallback
   -------------------------------------------------------------------------- */

const Commons = {
  endpoint: "https://commons.wikimedia.org/w/api.php",
  queue: [],

  async fill() {
    const category = CONFIG.commonsCategories[
      Math.floor(Math.random() * CONFIG.commonsCategories.length)
    ];
    const params = new URLSearchParams({
      action: "query",
      list: "categorymembers",
      cmtitle: category,
      cmtype: "file",
      cmlimit: String(CONFIG.batchSize),
      format: "json",
      origin: "*",
    });
    const res = await fetch(`${this.endpoint}?${params}`);
    if (!res.ok) throw new Error(`Commons list failed: ${res.status}`);
    const data = await res.json();
    const titles = (data?.query?.categorymembers || []).map((m) => m.title);
    if (!titles.length) throw new Error("Commons returned no titles");
    this.queue = shuffle(titles);
  },

  async next() {
    if (this.queue.length === 0) await this.fill();
    const title = this.queue.pop();
    return this.fetchInfo(title);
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
    const pages = data?.query?.pages || {};
    const page = Object.values(pages)[0];
    const info = page?.imageinfo?.[0];
    if (!info) throw new Error("No imageinfo in response");

    const meta = info.extmetadata || {};
    return {
      url: info.thumburl || info.url,
      title: stripTags(meta.ObjectName?.value || meta.ImageDescription?.value || title.replace(/^File:/, "")),
      credit: stripTags(meta.Artist?.value || meta.Credit?.value || "Unknown photographer"),
      source: "Wikimedia Commons",
    };
  },
};

const Picsum = {
  async next() {
    const seed = Math.floor(Math.random() * 100000);
    return {
      url: `https://picsum.photos/seed/${seed}/1920/1080`,
      title: "Untitled",
      credit: "Lorem Picsum",
      source: "Lorem Picsum (offline fallback)",
    };
  },
};

async function fetchNextPhoto() {
  try {
    return await Commons.next();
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
    img.onload = () => resolve(url);
    img.onerror = reject;
    img.src = url;
  });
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
const pauseBtn = document.getElementById("pauseBtn");

document.documentElement.style.setProperty("--rotation-seconds", CONFIG.rotationSeconds);

let activeFrame = frameA;
let idleFrame = frameB;
let plateCount = 0;
let paused = false;
let timer = null;
let driftToggle = false;

async function showNext() {
  let photo;
  try {
    photo = await fetchNextPhoto();
    await preload(photo.url);
  } catch {
    // Even the fallback failed (fully offline). Try again shortly.
    scheduleNext(4);
    return;
  }

  idleFrame.style.backgroundImage = `url("${photo.url}")`;
  idleFrame.classList.toggle("drift-b", driftToggle);
  driftToggle = !driftToggle;

  // Force reflow so the animation restarts cleanly on the incoming frame.
  void idleFrame.offsetWidth;

  activeFrame.classList.remove("is-active");
  idleFrame.classList.add("is-active");
  [activeFrame, idleFrame] = [idleFrame, activeFrame];

  plateCount += 1;
  plateNo.textContent = `Plate No. ${String(plateCount).padStart(3, "0")}`;
  plateSource.textContent = photo.source;
  plateTitle.textContent = photo.title || "Untitled";
  plateCredit.textContent = photo.credit;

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

function togglePause() {
  paused = !paused;
  pauseBtn.innerHTML = paused ? "&#9654;" : "&#10073;&#10073;";
  pauseBtn.setAttribute("aria-label", paused ? "Resume rotation" : "Pause rotation");
  if (!paused) scheduleNext();
  else clearTimeout(timer);
}

document.getElementById("nextBtn").addEventListener("click", goNext);
document.getElementById("prevBtn").addEventListener("click", goNext); // history isn't kept; "prev" surfaces a new plate too
document.getElementById("pauseBtn").addEventListener("click", togglePause);

document.addEventListener("keydown", (e) => {
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") goNext();
  if (e.key === " ") { e.preventDefault(); togglePause(); }
});

showNext();

/* --------------------------------------------------------------------------
   Sound panel — loads the Spotify embed only once opened
   -------------------------------------------------------------------------- */

const soundToggle = document.getElementById("soundToggle");
const soundPanel = document.getElementById("soundPanel");
const soundDot = document.getElementById("soundDot");
const soundLabel = document.getElementById("soundToggleLabel");
const spotifyFrame = document.getElementById("spotifyFrame");

let soundLoaded = false;

soundToggle.addEventListener("click", () => {
  const isOpen = soundToggle.getAttribute("aria-expanded") === "true";
  const next = !isOpen;

  soundToggle.setAttribute("aria-expanded", String(next));
  soundPanel.hidden = !next;
  soundLabel.textContent = next ? "Hide music" : "Play music";

  if (next && !soundLoaded) {
    spotifyFrame.src = `https://open.spotify.com/embed/playlist/${CONFIG.spotifyPlaylistId}?utm_source=generator&theme=0`;
    soundLoaded = true;
  }
});

/* --------------------------------------------------------------------------
   IST clock + local weather — sits next to the mark, top left
   -------------------------------------------------------------------------- */

const istClock = document.getElementById("istClock");
const localWeather = document.getElementById("localWeather");

const istFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Asia/Kolkata",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

function updateClock() {
  istClock.textContent = `${istFormatter.format(new Date())} IST`;
}
updateClock();
setInterval(updateClock, 1000);

const WEATHER_DESCRIPTIONS = {
  0: "Clear", 1: "Mostly clear", 2: "Partly cloudy", 3: "Overcast",
  45: "Fog", 48: "Fog",
  51: "Drizzle", 53: "Drizzle", 55: "Drizzle",
  61: "Rain", 63: "Rain", 65: "Heavy rain",
  71: "Snow", 73: "Snow", 75: "Heavy snow",
  80: "Showers", 81: "Showers", 82: "Violent showers",
  95: "Thunderstorm", 96: "Thunderstorm", 99: "Thunderstorm",
};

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
  const desc = WEATHER_DESCRIPTIONS[current.weathercode] || "—";
  return `${Math.round(current.temperature)}°C · ${desc}`;
}

function showFallbackWeather() {
  const { lat, lon, label } = CONFIG.weatherFallback;
  fetchWeather(lat, lon)
    .then((text) => { localWeather.textContent = `${text} (${label})`; })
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
        .then((text) => { localWeather.textContent = text; })
        .catch(showFallbackWeather);
    },
    showFallbackWeather,
    { timeout: 6000 }
  );
}
showLocalWeather();
