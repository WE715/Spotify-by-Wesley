const VIDEO_ID_CACHE = new Map();

const SEARCH_ENDPOINTS = [
  (q) => `https://invidious.nerdvpn.de/api/v1/search?q=${encodeURIComponent(q)}&type=video`,
  (q) => `https://invidious.tiekoetter.com/api/v1/search?q=${encodeURIComponent(q)}&type=video`,
  (q) => `https://corsproxy.io/?${encodeURIComponent(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`)}`
];

function extractVideoIdFromHtml(htmlText) {
  if (typeof htmlText !== "string" || !htmlText) return "";
  const match = htmlText.match(/"videoId":"([a-zA-Z0-9_-]{11})"/);
  if (match && match[1]) return match[1];
  const watchMatch = htmlText.match(/\/watch\?v=([a-zA-Z0-9_-]{11})/);
  return watchMatch && watchMatch[1] ? watchMatch[1] : "";
}

async function fetchWithTimeout(url, timeoutMs = 4000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: ctrl.signal });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      return { kind: "json", value: await res.json() };
    }
    return { kind: "text", value: await res.text() };
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function buildAudioSearchQuery(track) {
  const artist = String(track?.artist || "").trim();
  const title = String(track?.title || "").trim();
  return `${artist} ${title} official audio`.trim();
}

export async function resolveTrackVideoId(track) {
  if (!track) return "";
  if (typeof track.videoId === "string" && track.videoId.trim().length === 11) {
    return track.videoId.trim();
  }

  const cacheKey = `${String(track.id || "")}::${String(track.artist || "").toLowerCase()}::${String(track.title || "").toLowerCase()}`;
  if (VIDEO_ID_CACHE.has(cacheKey)) {
    return VIDEO_ID_CACHE.get(cacheKey);
  }

  const query = buildAudioSearchQuery(track);
  if (!query) return "";

  for (let i = 0; i < SEARCH_ENDPOINTS.length; i++) {
    const result = await fetchWithTimeout(SEARCH_ENDPOINTS[i](query), 4000);
    if (!result) continue;

    if (result.kind === "json" && Array.isArray(result.value)) {
      const candidate = result.value.find((item) => {
        if (!item || typeof item.videoId !== "string" || item.videoId.length !== 11) {
          return false;
        }
        const secs = Number(item.lengthSeconds || 0);
        return secs === 0 || (secs >= 30 && secs <= 900);
      });
      if (candidate?.videoId) {
        VIDEO_ID_CACHE.set(cacheKey, candidate.videoId);
        return candidate.videoId;
      }
    }

    if (result.kind === "text") {
      const parsedId = extractVideoIdFromHtml(result.value);
      if (parsedId) {
        VIDEO_ID_CACHE.set(cacheKey, parsedId);
        return parsedId;
      }
    }
  }

  return "";
}
