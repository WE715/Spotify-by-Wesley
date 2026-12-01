const YT_HOSTS = [
  "https://invidious.nerdvpn.de",
  "https://invidious.tiekoetter.com",
  "https://yt.chocolatemoo53.com"
];

const VIDEO_CACHE = new Map();

const CATALOG_HITS = [
  { title: "Ocean Eyes", artist: "Billie Eilish", album: "dont smile at me", durationSec: 200, artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/5b/82/3e/5b823e3b-0a55-0861-82b6-b6f7f12979f7/17UMGIM07872.rgb.jpg/600x600bb.jpg" },
  { title: "BIRDS OF A FEATHER", artist: "Billie Eilish", album: "HIT ME HARD AND SOFT", durationSec: 210, artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/7b/45/88/7b458870-8d69-24a7-2c2b-7b2d3210b3a4/24UMGIM35634.rgb.jpg/600x600bb.jpg" },
  { title: "Happier Than Ever", artist: "Billie Eilish", album: "Happier Than Ever", durationSec: 298, artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/7b/1a/1b/7b1a1b79-13e6-8b0d-2f08-7a0d2f0c3f65/21UMGIM36690.rgb.jpg/600x600bb.jpg" },
  { title: "bad guy", artist: "Billie Eilish", album: "WHEN WE ALL FALL ASLEEP, WHERE DO WE GO?", durationSec: 194, artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/8f/2c/6a/8f2c6a64-2f4b-8062-3b69-7f442c0178a3/19UMGIM05660.rgb.jpg/600x600bb.jpg" },
  { title: "Sprinter", artist: "Dave & Central Cee", album: "Split Decision", durationSec: 229, artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/4b/2d/66/4b2d6699-19b7-7063-6239-01a4e0584253/5054197664247.jpg/600x600bb.jpg" },
  { title: "Doja", artist: "Central Cee", album: "23", durationSec: 97, artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/67/d0/17/67d01729-7f95-9332-456d-4012d10a2626/190296998409.jpg/600x600bb.jpg" },
  { title: "Blinding Lights", artist: "The Weeknd", album: "After Hours", durationSec: 200, artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/34/96/3d/34963d4d-2701-5652-415d-4003373d7c6c/20UMGIM00496.rgb.jpg/600x600bb.jpg" },
  { title: "Starboy", artist: "The Weeknd", album: "Starboy", durationSec: 230, artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/85/2d/4d/852d4d5b-8d5c-6947-1c0a-478e2d7d2007/16UMGIM71147.rgb.jpg/600x600bb.jpg" }
];

function fmt(sec = 0) {
  const t = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function makeLocalTracks(query, genre = "Song") {
  const q = String(query || "").trim().toLowerCase();
  const matches = q
    ? CATALOG_HITS.filter(
        (x) => x.title.toLowerCase().includes(q) || x.artist.toLowerCase().includes(q)
      )
    : CATALOG_HITS;
  const list = matches.length ? matches : CATALOG_HITS;
  return list.map((x, idx) => ({
    id: `cat-${idx}-${x.title.replace(/\W+/g, "")}`,
    videoId: "",
    title: x.title,
    artist: x.artist,
    album: x.album || genre,
    genre,
    durationSec: x.durationSec || 180,
    durationFormatted: fmt(x.durationSec || 180),
    artwork: x.artwork,
    accentColor: "#1db954"
  }));
}

function mapItunes(t, fallbackGenre = "Music") {
  if (!t || !t.trackId || !t.trackName) return null;
  const id = `it-${t.trackId}`;
  const dur = Math.max(30, Math.round((Number(t.trackTimeMillis) || 180000) / 1000));
  const artwork = String(t.artworkUrl100 || "").replace("100x100bb", "600x600bb");
  return {
    id,
    videoId: VIDEO_CACHE.get(id) || "",
    title: String(t.trackName),
    artist: String(t.artistName || "Artist"),
    album: String(t.collectionName || fallbackGenre),
    genre: String(t.primaryGenreName || fallbackGenre),
    durationSec: dur,
    durationFormatted: fmt(dur),
    artwork,
    accentColor: "#1db954"
  };
}

function deezerJsonp(url) {
  return new Promise((resolve) => {
    try {
      const cb = `__dz_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
      const script = document.createElement("script");
      const timer = setTimeout(() => {
        cleanup();
        resolve(null);
      }, 4000);
      function cleanup() {
        clearTimeout(timer);
        try { delete window[cb]; } catch (_) {}
        if (script.parentNode) script.parentNode.removeChild(script);
      }
      window[cb] = (data) => {
        cleanup();
        resolve(data);
      };
      const sep = url.includes("?") ? "&" : "?";
      script.src = `${url}${sep}output=jsonp&callback=${cb}`;
      script.onerror = () => {
        cleanup();
        resolve(null);
      };
      document.body.appendChild(script);
    } catch (_) {
      resolve(null);
    }
  });
}

function mapDeezer(t, fallbackGenre = "Music") {
  if (!t || !t.id || !t.title) return null;
  const id = String(t.id);
  const artist = (t.artist && t.artist.name) || "Artist";
  const album = (t.album && t.album.title) || fallbackGenre;
  const artwork =
    (t.album && (t.album.cover_big || t.album.cover_medium || t.album.cover)) ||
    (t.artist && (t.artist.picture_big || t.artist.picture_medium)) ||
    "";
  const dur = Number(t.duration) || 180;
  return {
    id,
    videoId: VIDEO_CACHE.get(id) || "",
    title: String(t.title),
    artist: String(artist),
    album: String(album),
    genre: fallbackGenre,
    durationSec: dur,
    durationFormatted: fmt(dur),
    artwork,
    accentColor: "#1db954"
  };
}

export async function resolveYouTubeId(track) {
  if (!track) return "";
  if (track.videoId) return track.videoId;
  const key = String(track.id);
  if (VIDEO_CACHE.has(key)) return VIDEO_CACHE.get(key);
  const q = `${track.title} ${track.artist} official audio`;
  for (let i = 0; i < YT_HOSTS.length; i++) {
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 4000);
      const res = await fetch(
        `${YT_HOSTS[i]}/api/v1/search?q=${encodeURIComponent(q)}&type=video`,
        { signal: ctrl.signal }
      );
      clearTimeout(tm);
      if (res && res.ok) {
        const list = await res.json();
        const hit = Array.isArray(list)
          ? list.find((v) => v && v.videoId && (!v.lengthSeconds || (v.lengthSeconds >= 45 && v.lengthSeconds <= 540)))
          : null;
        if (hit && hit.videoId) {
          VIDEO_CACHE.set(key, hit.videoId);
          track.videoId = hit.videoId;
          return hit.videoId;
        }
      }
    } catch (_) {}
  }
  return "";
}

export async function fetchTrendingTracks(genre = "All") {
  const local = makeLocalTracks("", genre === "All" ? "Trending" : genre);
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(genre === "All" ? "Billie Eilish Central Cee The Weeknd" : genre)}&media=music&entity=song&limit=24`
    );
    if (res.ok) {
      const json = await res.json();
      const rows = ((json && json.results) || []).map((x) => mapItunes(x, genre)).filter(Boolean);
      if (rows.length) return [...local, ...rows].slice(0, 24);
    }
  } catch (_) {}
  const dz = await deezerJsonp(
    genre === "All"
      ? "https://api.deezer.com/chart/0/tracks?limit=24"
      : `https://api.deezer.com/search?q=${encodeURIComponent(genre)}&limit=24`
  );
  const dzRows = (((dz && (dz.data || (dz.tracks && dz.tracks.data))) || []).map((x) => mapDeezer(x, genre))).filter(Boolean);
  return dzRows.length ? [...local, ...dzRows].slice(0, 24) : local;
}

export async function searchTracks(query) {
  const q = String(query || "").trim();
  if (!q) return [];
  const local = makeLocalTracks(q, "Song");
  const low = q.toLowerCase();
  const exactLocal = CATALOG_HITS.some(
    (x) => x.title.toLowerCase().includes(low) || x.artist.toLowerCase().includes(low)
  );
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=24`
    );
    if (res.ok) {
      const json = await res.json();
      const rows = ((json && json.results) || []).map((x) => mapItunes(x, "Song")).filter(Boolean);
      if (rows.length) return exactLocal ? [...local, ...rows].slice(0, 24) : rows;
    }
  } catch (_) {}
  const dz = await deezerJsonp(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=24`);
  const dzRows = (((dz && dz.data) || []).map((x) => mapDeezer(x, "Song"))).filter(Boolean);
  if (dzRows.length) return exactLocal ? [...local, ...dzRows].slice(0, 24) : dzRows;
  return local;
}

export async function fetchSearchSuggestions(partial) {
  const q = String(partial || "").trim();
  if (!q) return [];
  const low = q.toLowerCase();
  const localSugs = [];
  for (let i = 0; i < CATALOG_HITS.length; i++) {
    const item = CATALOG_HITS[i];
    if (item.title.toLowerCase().includes(low) || item.artist.toLowerCase().includes(low)) {
      localSugs.push(`${item.title} - ${item.artist}`);
      localSugs.push(item.artist);
    }
  }
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&media=music&entity=song&limit=8`
    );
    if (res.ok) {
      const json = await res.json();
      const rows = (json && json.results) || [];
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        if (r && r.artistName) localSugs.push(r.artistName);
        if (r && r.trackName && r.artistName) localSugs.push(`${r.trackName} - ${r.artistName}`);
      }
    }
  } catch (_) {}
  if (!localSugs.length) {
    localSugs.push(`${q} - Billie Eilish`, `${q} official song`, `${q} mix`);
  }
  return [...new Set(localSugs)].slice(0, 7);
}

export const SEARCH_CATEGORIES = [
  { id: "Pop", title: "Pop", color: "#8d67ab", query: "Billie Eilish" },
  { id: "Hip-Hop", title: "Hip-Hop", color: "#ba5d07", query: "Central Cee" },
  { id: "Afro", title: "Afro", color: "#1e3264", query: "Afrobeats" },
  { id: "R&B", title: "R&B", color: "#dc148c", query: "The Weeknd" }
];

export const BROWSE_CATEGORIES = SEARCH_CATEGORIES;
