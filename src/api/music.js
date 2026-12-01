const HOSTS = [
  "https://invidious.nerdvpn.de",
  "https://invidious.tiekoetter.com",
  "https://yt.chocolatemoo53.com"
];

const JUNK = /\b(short|shorts|reaction|vlog|tiktok|gameplay|review|prank|compilation|status|hour loop|slowed|reverb|y2mate|rec-)\b/i;

function fmt(sec = 0) {
  const t = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(t / 60);
  const s = t % 60;
  return `${m}:${s < 10 ? "0" : ""}${s}`;
}

function norm(item, genre = "Music") {
  const id = item.videoId || item.id;
  if (!id) return null;
  const title = String(item.title || "").trim();
  if (!title || JUNK.test(title)) return null;
  const dur = Number(item.lengthSeconds || item.duration || 180) || 180;
  if (dur < 45 || dur > 480) return null;
  const rawArtist = String(item.author || item.channelTitle || "")
    .replace(/\s*-\s*Topic$/i, "")
    .replace(/\bVEVO$/i, "")
    .trim();
  const artist = rawArtist || (title.includes(" - ") ? title.split(" - ")[0].trim() : "Artist");
  return {
    id: String(id),
    videoId: String(id),
    title,
    artist,
    album: genre,
    genre,
    durationSec: dur,
    durationFormatted: fmt(dur),
    artwork: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
    accentColor: "#1db954"
  };
}

async function queryYt(path) {
  for (let i = 0; i < HOSTS.length; i++) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 4500);
      const res = await fetch(`${HOSTS[i]}${path}`, { signal: ctrl.signal });
      clearTimeout(timer);
      if (res && res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length) return data;
      }
    } catch (_) {}
  }
  return [];
}

export async function fetchTrendingTracks(genre = "All") {
  const q = genre === "All" ? "official audio hits music" : `${genre} official audio`;
  const raw = await queryYt(`/api/v1/search?q=${encodeURIComponent(q)}&type=video`);
  return raw.map((x) => norm(x, genre)).filter(Boolean).slice(0, 24);
}

export async function searchTracks(query) {
  const q = String(query || "").trim();
  if (!q) return [];
  const raw = await queryYt(`/api/v1/search?q=${encodeURIComponent(`${q} song official audio`)}&type=video`);
  return raw.map((x) => norm(x, "Song")).filter(Boolean).slice(0, 24);
}

export async function fetchSearchSuggestions(partial) {
  const q = String(partial || "").trim();
  if (!q) return [];
  for (let i = 0; i < HOSTS.length; i++) {
    try {
      const res = await fetch(`${HOSTS[i]}/api/v1/search/suggestions?q=${encodeURIComponent(q)}`);
      if (res && res.ok) {
        const json = await res.json();
        if (json && Array.isArray(json.suggestions)) {
          return json.suggestions.filter((s) => !JUNK.test(s)).slice(0, 6);
        }
      }
    } catch (_) {}
  }
  return [`${q} official audio`, `${q} song`, `${q} lyrics`];
}

export const SEARCH_CATEGORIES = [
  { id: "Pop", title: "Pop", color: "#8d67ab", query: "pop hits official audio" },
  { id: "Hip-Hop", title: "Hip-Hop", color: "#ba5d07", query: "hip hop rap official audio" },
  { id: "Afro", title: "Afro", color: "#1e3264", query: "afrobeats official audio" },
  { id: "R&B", title: "R&B", color: "#dc148c", query: "r&b official audio" }
];

export const BROWSE_CATEGORIES = SEARCH_CATEGORIES;
