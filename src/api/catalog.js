const CORS_PROXIES = [
  (url) => `https://corsproxy.io/?${encodeURIComponent(url)}`,
  (url) => `https://api.allorigins.win/raw?url=${encodeURIComponent(url)}`,
  (url) => url
];

const CATALOG_CACHE = new Map();

const FEATURED_TRACKS = [
  {
    id: "sbw-101",
    title: "BIRDS OF A FEATHER",
    artist: "Billie Eilish",
    album: "HIT ME HARD AND SOFT",
    genre: "Pop",
    durationSec: 210,
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/7b/45/88/7b458870-8d69-24a7-2c2b-7b2d3210b3a4/24UMGIM35634.rgb.jpg/600x600bb.jpg"
  },
  {
    id: "sbw-102",
    title: "Sprinter",
    artist: "Dave & Central Cee",
    album: "Split Decision",
    genre: "Hip-Hop",
    durationSec: 229,
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/4b/2d/66/4b2d6699-19b7-7063-6239-01a4e0584253/5054197664247.jpg/600x600bb.jpg"
  },
  {
    id: "sbw-103",
    title: "Doja",
    artist: "Central Cee",
    album: "23",
    genre: "Hip-Hop",
    durationSec: 97,
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/67/d0/17/67d01729-7f95-9332-456d-4012d10a2626/190296998409.jpg/600x600bb.jpg"
  },
  {
    id: "sbw-104",
    title: "Blinding Lights",
    artist: "The Weeknd",
    album: "After Hours",
    genre: "R&B",
    durationSec: 200,
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/34/96/3d/34963d4d-2701-5652-415d-4003373d7c6c/20UMGIM00496.rgb.jpg/600x600bb.jpg"
  },
  {
    id: "sbw-105",
    title: "Ocean Eyes",
    artist: "Billie Eilish",
    album: "dont smile at me",
    genre: "Pop",
    durationSec: 200,
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/5b/82/3e/5b823e3b-0a55-0861-82b6-b6f7f12979f7/17UMGIM07872.rgb.jpg/600x600bb.jpg"
  },
  {
    id: "sbw-106",
    title: "Starboy",
    artist: "The Weeknd",
    album: "Starboy",
    genre: "R&B",
    durationSec: 230,
    artwork: "https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/85/2d/4d/852d4d5b-8d5c-6947-1c0a-478e2d7d2007/16UMGIM71147.rgb.jpg/600x600bb.jpg"
  }
];

export function formatDuration(seconds = 0) {
  const total = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}

function pickArtwork(item) {
  const album = item?.album || {};
  const artist = item?.artist || {};
  return (
    album.cover_xl ||
    album.cover_big ||
    album.cover_medium ||
    album.cover ||
    artist.picture_xl ||
    artist.picture_big ||
    artist.picture_medium ||
    item?.artwork ||
    ""
  );
}

function normalizeTrack(raw, fallbackGenre = "Music", idx = 0) {
  if (!raw || !raw.title) return null;
  const durationSec = Math.max(30, Number(raw.durationSec ?? raw.duration) || 180);
  const artistName =
    typeof raw.artist === "string"
      ? raw.artist
      : raw.artist?.name || "Artist";
  const albumTitle =
    typeof raw.album === "string"
      ? raw.album
      : raw.album?.title || fallbackGenre;

  return {
    id: String(raw.id || `track-${idx}-${artistName}-${raw.title}`),
    title: String(raw.title).trim(),
    artist: String(artistName).trim(),
    album: String(albumTitle).trim(),
    genre: String(raw.genre || fallbackGenre).trim(),
    durationSec,
    durationFormatted: formatDuration(durationSec),
    artwork: String(pickArtwork(raw)).trim(),
    videoId: raw.videoId || ""
  };
}

async function fetchJsonWithTimeout(url, timeoutMs = 4500) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    return await res.json();
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function queryDeezerPublic(targetUrl) {
  for (let i = 0; i < CORS_PROXIES.length; i++) {
    const proxied = CORS_PROXIES[i](targetUrl);
    const data = await fetchJsonWithTimeout(proxied);
    if (data && Array.isArray(data.data) && data.data.length > 0) {
      return data.data;
    }
    if (data && data.tracks && Array.isArray(data.tracks.data) && data.tracks.data.length > 0) {
      return data.tracks.data;
    }
  }
  return [];
}

export async function searchCatalogTracks(query, limit = 20) {
  const q = String(query || "").trim();
  if (!q) return [];

  const cacheKey = `search:${q.toLowerCase()}:${limit}`;
  if (CATALOG_CACHE.has(cacheKey)) {
    return CATALOG_CACHE.get(cacheKey);
  }

  const low = q.toLowerCase();
  const localHits = FEATURED_TRACKS
    .filter(
      (t) =>
        t.title.toLowerCase().includes(low) ||
        t.artist.toLowerCase().includes(low) ||
        t.album.toLowerCase().includes(low) ||
        t.genre.toLowerCase().includes(low)
    )
    .map((t, idx) => normalizeTrack(t, t.genre, idx))
    .filter(Boolean);

  const deezerUrl = `https://api.deezer.com/search?q=${encodeURIComponent(q)}&limit=${limit}`;
  const rawRows = await queryDeezerPublic(deezerUrl);
  const mappedRows = rawRows
    .map((row, idx) => normalizeTrack(row, "Music", idx))
    .filter(Boolean);

  const merged = [...localHits, ...mappedRows].slice(0, limit);
  if (merged.length > 0) {
    CATALOG_CACHE.set(cacheKey, merged);
  }
  return merged;
}

export async function fetchFeaturedTracks(filter = "All", limit = 16) {
  const cacheKey = `featured:${filter.toLowerCase()}:${limit}`;
  if (CATALOG_CACHE.has(cacheKey)) {
    return CATALOG_CACHE.get(cacheKey);
  }

  const base = FEATURED_TRACKS.map((t, idx) =>
    normalizeTrack(t, filter === "All" ? t.genre : filter, idx)
  ).filter(Boolean);

  const targetUrl =
    filter === "All" || filter === "Music"
      ? `https://api.deezer.com/chart/0/tracks?limit=${limit}`
      : `https://api.deezer.com/search?q=${encodeURIComponent(filter)}&limit=${limit}`;

  const rawRows = await queryDeezerPublic(targetUrl);
  const mappedRows = rawRows
    .map((row, idx) => normalizeTrack(row, filter === "All" ? "Music" : filter, idx))
    .filter(Boolean);

  const combined = [...base, ...mappedRows].slice(0, limit);
  CATALOG_CACHE.set(cacheKey, combined);
  return combined;
}

export async function fetchTypeaheadSuggestions(partialQuery) {
  const q = String(partialQuery || "").trim();
  if (!q) return [];

  const low = q.toLowerCase();
  const suggestions = [];

  for (let i = 0; i < FEATURED_TRACKS.length; i++) {
    const item = FEATURED_TRACKS[i];
    if (item.title.toLowerCase().includes(low) || item.artist.toLowerCase().includes(low)) {
      suggestions.push(`${item.title} - ${item.artist}`);
      suggestions.push(item.artist);
    }
  }

  const rows = await searchCatalogTracks(q, 8);
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (r.artist) suggestions.push(r.artist);
    if (r.title && r.artist) suggestions.push(`${r.title} - ${r.artist}`);
  }

  if (suggestions.length === 0) {
    suggestions.push(`${q} official audio`, `${q} mix`);
  }

  return [...new Set(suggestions)].slice(0, 7);
}

export const BROWSE_CATEGORIES = [
  { id: "pop", title: "Pop", color: "#8d67ab", query: "Pop" },
  { id: "hip-hop", title: "Hip-Hop", color: "#ba5d07", query: "Hip Hop" },
  { id: "afrobeats", title: "Afrobeats", color: "#1e3264", query: "Afrobeats" },
  { id: "rnb", title: "R&B", color: "#dc148c", query: "R&B" },
  { id: "drill", title: "Drill", color: "#477d95", query: "UK Drill" },
  { id: "chill", title: "Chill", color: "#27856a", query: "Chill" }
];

export function getInstantFeaturedTracks(filter = "All") {
  return typeof FEATURED_TRACKS !== "undefined" ? FEATURED_TRACKS : [];
}
