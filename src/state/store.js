export const STORAGE_KEYS = {
  user: "sbw_usr_v3",
  liked: "sbw_liked_v3",
  playlists: "sbw_pl_v3",
  recent: "sbw_rec_v3"
};

const DEFAULT_USER = {
  name: "Wesley",
  plan: "Spotify by Wesley"
};

const DEFAULT_PLAYLISTS = [
  {
    id: "pl-daily-mix-1",
    name: "Daily Mix 1",
    description: "Curated mix for Wesley",
    tracks: []
  },
  {
    id: "pl-chill-code",
    name: "Chill & Code",
    description: "Late night sessions",
    tracks: []
  }
];

function readStorage(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed ?? fallback;
  } catch (_) {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch (_) {}
}

export function loadPersistedState() {
  const rawUser = readStorage(STORAGE_KEYS.user, DEFAULT_USER);
  const user = {
    name:
      typeof rawUser?.name === "string" && rawUser.name.trim()
        ? rawUser.name.trim()
        : DEFAULT_USER.name,
    plan: "Spotify by Wesley"
  };

  const likedRaw = readStorage(STORAGE_KEYS.liked, []);
  const likedTracks = Array.isArray(likedRaw) ? likedRaw : [];

  const playlistsRaw = readStorage(STORAGE_KEYS.playlists, DEFAULT_PLAYLISTS);
  const playlists =
    Array.isArray(playlistsRaw) && playlistsRaw.length > 0
      ? playlistsRaw
      : DEFAULT_PLAYLISTS;

  const recentRaw = readStorage(STORAGE_KEYS.recent, []);
  const recentSearches = Array.isArray(recentRaw)
    ? recentRaw.filter((item) => typeof item === "string" && item.trim())
    : [];

  return {
    user,
    likedTracks,
    playlists,
    recentSearches
  };
}

export function saveUserProfile(user) {
  const clean = {
    name:
      typeof user?.name === "string" && user.name.trim()
        ? user.name.trim()
        : DEFAULT_USER.name,
    plan: "Spotify by Wesley"
  };
  writeStorage(STORAGE_KEYS.user, clean);
  return clean;
}

export function saveLikedTracks(likedTracks) {
  const list = Array.isArray(likedTracks) ? likedTracks : [];
  writeStorage(STORAGE_KEYS.liked, list);
  return list;
}

export function savePlaylists(playlists) {
  const list = Array.isArray(playlists) ? playlists : DEFAULT_PLAYLISTS;
  writeStorage(STORAGE_KEYS.playlists, list);
  return list;
}

export function saveRecentSearches(recentSearches) {
  const list = Array.isArray(recentSearches)
    ? [...new Set(recentSearches.map((s) => String(s).trim()).filter(Boolean))].slice(0, 12)
    : [];
  writeStorage(STORAGE_KEYS.recent, list);
  return list;
}

export const INITIAL_PLAYBACK_STATE = {
  queue: [],
  currentIndex: -1,
  currentTrack: null,
  isPlaying: false,
  shuffle: false,
  repeatMode: "off", // "off" | "all" | "one"
  volume: 85,
  currentTime: 0,
  duration: 0,
  seekTarget: null,
  statusText: "Ready"
};
