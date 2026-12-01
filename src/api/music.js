const PROXIES = [
  (u) => `https://corsproxy.io/?${encodeURIComponent(u)}`,
  (u) => `https://api.allorigins.win/raw?url=${encodeURIComponent(u)}`
];

const YT_HOSTS = [
  "https://invidious.nerdvpn.de",
  "https://invidious.tiekoetter.com",
  "https://yt.chocolatemoo53.com"
];

const VIDEO_CACHE = new Map();

function fmt(sec = 0) {
  const t = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

async function fetchJson(url) {
  for (let i = 0; i < PROXIES.length; i++) {
    try {
      const ctrl = new AbortController();
      const tm = setTimeout(() => ctrl.abort(), 5000);
      const res = await fetch(PROXIES[i](url), { signal: ctrl.signal });
      clearTimeout(tm);
      if (res && res.ok) {
        const data = await res.json();
        if (data) return data;
      }
    } catch (_) {}
  }
  return null;
}

function mapTrack(t, fallbackGenre = "Music") {
  if (!t || !t.id || !t.title) return null;
  const artist = (t.artist && t.artist.name) || "Artist";
  const album = (t.album && t.album.title) || fallbackGenre;
  const artwork =
    (t.album && (t.album.cover_big || t.album.cover_medium || t.album.cover)) ||
    (t.artist && (t.artist.picture_big || t.artist.picture_medium)) ||
    "";
  const dur = Number(t.duration) || 180;
  return {
    id: String(t.id),
    videoId: VIDEO_CACHE.get(String(t.id)) || "",
    title: String(t.title),
    artist: String(artist),
    album: String(album),
    genre: fallbackGenre,
    durationSec: dur,
    durationFormatted: fmt(dur),
    artwork,
    previewUrl: t.preview || "",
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
      const tm = setTimeout(() => ctrl.abort(), 4500);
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
  const endpoint =
    genre === "All"
      ? "https://api.deezer.com/chart/0/tracks?limit=24"
      : `https://api.deezer.com/search?q=${encodeURIComponent(genre)}&limit=24`;
  const json = await fetchJson(endpoint);
  const rows = (json && (json.data || (json.tracks && json.tracks.data))) || [];
  return rows.map((x) => mapTrack(x, genre === "All" ? "Trending" : genre)).filter(Boolean);
}

export async function searchTracks(query) {
  const q = String(query || "").trim();
  if (!q) return [];
  const json = await fetchJson(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=24`);
  const rows = (json && json.data) || [];
  return rows.map((x) => mapTrack(x, "Song")).filter(Boolean);
}

export async function fetchSearchSuggestions(partial) {
  const q = String(partial || "").trim();
  if (!q) return [];
  const json = await fetchJson(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=8`);
  const rows = (json && json.data) || [];
  const out = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r && r.artist && r.artist.name) out.push(r.artist.name);
    if (r && r.title && r.artist && r.artist.name) out.push(`${r.title} - ${r.artist.name}`);
  }
  return [...new Set(out)].slice(0, 7);
}

export const SEARCH_CATEGORIES = [
  { id: "Pop", title: "Pop", color: "#8d67ab", query: "Billie Eilish" },
  { id: "Hip-Hop", title: "Hip-Hop", color: "#ba5d07", query: "Central Cee" },
  { id: "Afro", title: "Afro", color: "#1e3264", query: "Afrobeats" },
  { id: "R&B", title: "R&B", color: "#dc148c", query: "The Weeknd" }
];

export const BROWSE_CATEGORIES = SEARCH_CATEGORIES;
