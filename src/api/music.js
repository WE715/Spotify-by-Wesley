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

function deezerJsonp(url) {
  return new Promise((resolve) => {
    const cb = `__dz_${Date.now()}_${Math.floor(Math.random() * 100000)}`;
    const script = document.createElement("script");
    const timer = setTimeout(() => {
      cleanup();
      resolve(null);
    }, 5000);

    function cleanup() {
      clearTimeout(timer);
      delete window[cb];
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
  });
}

function mapDeezer(t, fallbackGenre = "Music") {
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

function mapItunes(t, fallbackGenre = "Music") {
  if (!t || !t.trackId || !t.trackName) return null;
  const dur = Math.max(30, Math.round((Number(t.trackTimeMillis) || 180000) / 1000));
  const artwork = String(t.artworkUrl100 || "").replace("100x100bb", "600x600bb");
  return {
    id: `it-${t.trackId}`,
    videoId: VIDEO_CACHE.get(`it-${t.trackId}`) || "",
    title: String(t.trackName),
    artist: String(t.artistName || "Artist"),
    album: String(t.collectionName || fallbackGenre),
    genre: String(t.primaryGenreName || fallbackGenre),
    durationSec: dur,
    durationFormatted: fmt(dur),
    artwork,
    previewUrl: t.previewUrl || "",
    accentColor: "#1db954"
  };
}

async function searchBackup(term, genre = "Song") {
  try {
    const res = await fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=24`
    );
    if (!res.ok) return [];
    const json = await res.json();
    const rows = (json && json.results) || [];
    return rows.map((x) => mapItunes(x, genre)).filter(Boolean);
  } catch (_) {
    return [];
  }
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
  const json = await deezerJsonp(endpoint);
  const rows = (json && (json.data || (json.tracks && json.tracks.data))) || [];
  const mapped = rows.map((x) => mapDeezer(x, genre === "All" ? "Trending" : genre)).filter(Boolean);
  if (mapped.length) return mapped;
  return searchBackup(genre === "All" ? "Billie Eilish The Weeknd Central Cee" : genre, genre);
}

export async function searchTracks(query) {
  const q = String(query || "").trim();
  if (!q) return [];
  const json = await deezerJsonp(`https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=24`);
  const rows = (json && json.data) || [];
  const mapped = rows.map((x) => mapDeezer(x, "Song")).filter(Boolean);
  if (mapped.length) return mapped;
  return searchBackup(q, "Song");
}

export async function fetchSearchSuggestions(partial) {
  const q = String(partial || "").trim();
  if (!q) return [];
  const tracks = await searchTracks(q);
  const out = [];
  for (let i = 0; i < tracks.length; i++) {
    const r = tracks[i];
    if (r.artist) out.push(r.artist);
    if (r.title && r.artist) out.push(`${r.title} - ${r.artist}`);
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
