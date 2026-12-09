import React, { useEffect, useMemo, useRef, useState } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import AudioEngine from "./components/AudioEngine";
import {
  BROWSE_CATEGORIES,
  fetchFeaturedTracks,
  fetchTypeaheadSuggestions,
  formatDuration,
  getInstantFeaturedTracks,
  searchCatalogTracks
} from "./api/catalog";
import {
  INITIAL_PLAYBACK_STATE,
  loadPersistedState,
  saveLikedTracks,
  savePlaylists,
  saveRecentSearches,
  saveUserProfile
} from "./state/store";

const SAMPLE_LYRICS = [
  "Walking through the city lights",
  "Every beat is aligned tonight",
  "Echoes fading into the dark",
  "Nothing left to hold us back"
];

function SpotifyByWesleyShell() {
  const initialPersisted = useMemo(() => loadPersistedState(), []);

  const [user, setUser] = useState(initialPersisted.user);
  const [likedTracks, setLikedTracks] = useState(initialPersisted.likedTracks);
  const [playlists, setPlaylists] = useState(initialPersisted.playlists);
  const [recentSearches, setRecentSearches] = useState(initialPersisted.recentSearches);

  const [playback, setPlayback] = useState(INITIAL_PLAYBACK_STATE);
  const [activeView, setActiveView] = useState("home");
  const [selectedPlaylistId, setSelectedPlaylistId] = useState(
    initialPersisted.playlists[0]?.id || "pl-daily-mix-1"
  );
  const [feedFilter, setFeedFilter] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [featuredTracks, setFeaturedTracks] = useState(() => getInstantFeaturedTracks("All"));
  const [showRightPanel, setShowRightPanel] = useState(true);
  const [mobileFullPlayerOpen, setMobileFullPlayerOpen] = useState(false);
  const [newPlaylistName, setNewPlaylistName] = useState("");

  const searchDebounceRef = useRef(null);

  useEffect(() => {
    setFeaturedTracks((prev) =>
      prev.length > 0 ? prev : getInstantFeaturedTracks(feedFilter)
    );
    let active = true;
    fetchFeaturedTracks(feedFilter, 16).then((items) => {
      if (active && Array.isArray(items) && items.length > 0) {
        setFeaturedTracks(items);
      }
    });
    return () => {
      active = false;
    };
  }, [feedFilter]);

  const runSearch = async (queryText, recordRecent = true) => {
    const q = String(queryText || "").trim();
    setActiveView("search");
    setShowSuggestions(false);
    if (!q) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    if (recordRecent) {
      setRecentSearches((prev) => saveRecentSearches([q, ...prev]));
    }
    const tracks = await searchCatalogTracks(q, 20);
    setSearchResults(tracks);
    setIsSearching(false);
  };

  const handleSearchInputChange = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    if (activeView !== "search" && val.trim()) {
      setActiveView("search");
    }

    if (searchDebounceRef.current) {
      clearTimeout(searchDebounceRef.current);
    }

    const trimmed = val.trim();
    if (!trimmed) {
      setSuggestions([]);
      setShowSuggestions(false);
      setSearchResults([]);
      return;
    }

    searchDebounceRef.current = setTimeout(async () => {
      const list = await fetchTypeaheadSuggestions(trimmed);
      setSuggestions(list);
      setShowSuggestions(list.length > 0);
      const tracks = await searchCatalogTracks(trimmed, 16);
      setSearchResults(tracks);
    }, 220);
  };

  const playTrackFromList = (track, list = []) => {
    if (!track) return;
    const queue = Array.isArray(list) && list.length > 0 ? list : [track];
    const foundIdx = queue.findIndex((t) => t.id === track.id);
    const idx = foundIdx >= 0 ? foundIdx : 0;

    setPlayback((prev) => ({
      ...prev,
      queue,
      currentIndex: idx,
      currentTrack: queue[idx],
      isPlaying: true,
      currentTime: 0,
      duration: queue[idx].durationSec || 0,
      seekTarget: null,
      statusText: "Loading audio..."
    }));
  };

  const togglePlayPause = () => {
    if (!playback.currentTrack) {
      if (featuredTracks.length > 0) {
        playTrackFromList(featuredTracks[0], featuredTracks);
      }
      return;
    }
    setPlayback((prev) => ({ ...prev, isPlaying: !prev.isPlaying }));
  };

  const handleNext = () => {
    const q = playback.queue;
    if (!q || q.length === 0) return;

    if (playback.repeatMode === "one") {
      setPlayback((prev) => ({
        ...prev,
        seekTarget: 0,
        currentTime: 0,
        isPlaying: true
      }));
      return;
    }

    let nextIdx = playback.currentIndex + 1;
    if (playback.shuffle && q.length > 1) {
      nextIdx = Math.floor(Math.random() * q.length);
    } else if (nextIdx >= q.length) {
      if (playback.repeatMode === "all") {
        nextIdx = 0;
      } else {
        setPlayback((prev) => ({ ...prev, isPlaying: false }));
        return;
      }
    }

    const nextTrack = q[nextIdx];
    if (nextTrack) {
      setPlayback((prev) => ({
        ...prev,
        currentIndex: nextIdx,
        currentTrack: nextTrack,
        isPlaying: true,
        currentTime: 0,
        duration: nextTrack.durationSec || 0,
        statusText: "Loading audio..."
      }));
    }
  };

  const handlePrev = () => {
    const q = playback.queue;
    if (!q || q.length === 0) return;
    if (playback.currentTime > 4) {
      setPlayback((prev) => ({ ...prev, seekTarget: 0, currentTime: 0 }));
      return;
    }
    const prevIdx =
      playback.currentIndex - 1 < 0 ? q.length - 1 : playback.currentIndex - 1;
    const prevTrack = q[prevIdx];
    if (prevTrack) {
      setPlayback((prev) => ({
        ...prev,
        currentIndex: prevIdx,
        currentTrack: prevTrack,
        isPlaying: true,
        currentTime: 0,
        duration: prevTrack.durationSec || 0,
        statusText: "Loading audio..."
      }));
    }
  };

  const isTrackLiked = (trackId) =>
    Boolean(trackId && likedTracks.some((item) => item.id === trackId));

  const toggleLikeTrack = (track) => {
    if (!track?.id) return;
    setLikedTracks((prev) => {
      const exists = prev.some((item) => item.id === track.id);
      const updated = exists
        ? prev.filter((item) => item.id !== track.id)
        : [track, ...prev];
      return saveLikedTracks(updated);
    });
  };

  const addTrackToPlaylist = (playlistId, track) => {
    if (!track?.id || !playlistId) return;
    setPlaylists((prev) => {
      const updated = prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        const already = pl.tracks.some((t) => t.id === track.id);
        return already ? pl : { ...pl, tracks: [track, ...pl.tracks] };
      });
      return savePlaylists(updated);
    });
  };

  const handleCreatePlaylist = (e) => {
    e.preventDefault();
    const cleanName = newPlaylistName.trim();
    if (!cleanName) return;
    const created = {
      id: `pl-${Date.now()}`,
      name: cleanName,
      description: `Created by ${user.name}`,
      tracks: []
    };
    setPlaylists((prev) => {
      const updated = [created, ...prev];
      return savePlaylists(updated);
    });
    setSelectedPlaylistId(created.id);
    setNewPlaylistName("");
  };

  const handleRenameUser = () => {
    const nextName = window.prompt("Display name", user.name);
    if (nextName && nextName.trim()) {
      setUser(saveUserProfile({ ...user, name: nextName.trim() }));
    }
  };

  const activePlaylist =
    playlists.find((pl) => pl.id === selectedPlaylistId) || playlists[0] || null;

  const displayedTracks =
    activeView === "search" && searchQuery.trim()
      ? searchResults
      : featuredTracks;

  const currentTrack = playback.currentTrack;
  const currentLiked = currentTrack ? isTrackLiked(currentTrack.id) : false;

  const renderTrackRow = (track, idx, list) => {
    const active = currentTrack?.id === track.id;
    const liked = isTrackLiked(track.id);
    return (
      <div key={`${track.id}-${idx}`} className="sbw-track-row">
        <button
          type="button"
          className="sbw-track-meta"
          style={{ background: "transparent", border: "none", color: "inherit", padding: 0 }}
          onClick={() => playTrackFromList(track, list)}
        >
          <span style={{ width: "22px", color: active ? "#1DB954" : "#B3B3B3", fontSize: "13px" }}>
            {active && playback.isPlaying ? "▶" : idx + 1}
          </span>
          <img
            src={track.artwork || ""}
            alt={track.title}
            className="sbw-track-thumb"
          />
          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              className="sbw-truncate"
              style={{ fontWeight: 600, fontSize: "14px", color: active ? "#1DB954" : "#FFFFFF" }}
            >
              {track.title}
            </div>
            <div className="sbw-subdued sbw-truncate">
              {track.artist} • {track.album}
            </div>
          </div>
        </button>

        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
          <button
            type="button"
            aria-label={liked ? "Remove from Liked Songs" : "Save to Liked Songs"}
            onClick={() => toggleLikeTrack(track)}
            style={{
              background: "transparent",
              border: "none",
              color: liked ? "#1DB954" : "#B3B3B3",
              fontSize: "15px"
            }}
          >
            {liked ? "♥" : "♡"}
          </button>
          {activePlaylist && (
            <button
              type="button"
              onClick={() => addTrackToPlaylist(activePlaylist.id, track)}
              style={{
                background: "#282828",
                color: "#FFFFFF",
                border: "none",
                borderRadius: "999px",
                padding: "4px 10px",
                fontSize: "11px"
              }}
            >
              + {activePlaylist.name}
            </button>
          )}
          <span className="sbw-subdued" style={{ minWidth: "38px", textAlign: "right" }}>
            {track.durationFormatted || formatDuration(track.durationSec)}
          </span>
        </div>
      </div>
    );
  };

  const renderCenterContent = () => {
    if (activeView === "search") {
      return (
        <div>
          {!searchQuery.trim() ? (
            <>
              <h2 className="sbw-section-title">Browse all</h2>
              <div className="sbw-cards-grid">
                {BROWSE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSearchQuery(cat.query);
                      runSearch(cat.query, true);
                    }}
                    style={{
                      backgroundColor: cat.color,
                      border: "none",
                      borderRadius: "8px",
                      padding: "16px",
                      minHeight: "104px",
                      color: "#FFFFFF",
                      fontWeight: 700,
                      fontSize: "18px",
                      textAlign: "left",
                      display: "flex",
                      alignItems: "flex-start"
                    }}
                  >
                    {cat.title}
                  </button>
                ))}
              </div>
              {recentSearches.length > 0 && (
                <>
                  <h3 className="sbw-section-title">Recent searches</h3>
                  <div className="sbw-chips-row">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        className="sbw-pill-btn"
                        onClick={() => {
                          setSearchQuery(term);
                          runSearch(term, false);
                        }}
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <h2 className="sbw-section-title">
                {isSearching ? `Searching "${searchQuery}"...` : `Results for "${searchQuery}"`}
              </h2>
              {searchResults.length > 0 && (
                <div className="sbw-cards-grid">
                  {searchResults.slice(0, 4).map((item, i) => (
                    <button
                      key={`${item.id}-top-${i}`}
                      type="button"
                      className="sbw-card"
                      onClick={() => playTrackFromList(item, searchResults)}
                    >
                      <img src={item.artwork} alt={item.title} className="sbw-cover-square" />
                      <div className="sbw-truncate" style={{ fontWeight: 700, fontSize: "14px" }}>
                        {item.title}
                      </div>
                      <div className="sbw-subdued sbw-truncate">
                        {item.artist} • {item.durationFormatted}
                      </div>
                    </button>
                  ))}
                </div>
              )}
              <h3 className="sbw-section-title">Songs</h3>
              <div>
                {searchResults.map((track, idx) => renderTrackRow(track, idx, searchResults))}
              </div>
            </>
          )}
        </div>
      );
    }

    if (activeView === "library") {
      return (
        <div>
          <h2 className="sbw-section-title">Your Library</h2>
          <form
            onSubmit={handleCreatePlaylist}
            style={{ display: "flex", gap: "8px", marginBottom: "18px", flexWrap: "wrap" }}
          >
            <input
              type="text"
              value={newPlaylistName}
              onChange={(e) => setNewPlaylistName(e.target.value)}
              placeholder="New playlist name..."
              className="sbw-search-input"
              style={{ maxWidth: "260px", height: "38px" }}
            />
            <button type="submit" className="sbw-pill-btn active">
              Create Playlist
            </button>
          </form>

          <h3 className="sbw-section-title">Liked Songs ({likedTracks.length})</h3>
          {likedTracks.length === 0 ? (
            <p className="sbw-subdued">No liked tracks yet. Tap the heart icon on any song.</p>
          ) : (
            <div style={{ marginBottom: "22px" }}>
              {likedTracks.map((track, idx) => renderTrackRow(track, idx, likedTracks))}
            </div>
          )}

          <h3 className="sbw-section-title">Playlists ({playlists.length})</h3>
          <div className="sbw-cards-grid">
            {playlists.map((pl) => (
              <button
                key={pl.id}
                type="button"
                className="sbw-card"
                onClick={() => {
                  setSelectedPlaylistId(pl.id);
                  setActiveView("playlist");
                }}
              >
                <div
                  className="sbw-cover-square"
                  style={{
                    display: "grid",
                    placeItems: "center",
                    background: "linear-gradient(135deg, #1DB954, #1e3264)",
                    fontSize: "24px",
                    fontWeight: 800
                  }}
                >
                  {pl.name.slice(0, 1).toUpperCase()}
                </div>
                <div className="sbw-truncate" style={{ fontWeight: 700, fontSize: "14px" }}>
                  {pl.name}
                </div>
                <div className="sbw-subdued">{pl.tracks.length} tracks • {user.name}</div>
              </button>
            ))}
          </div>
        </div>
      );
    }

    if (activeView === "playlist" && activePlaylist) {
      return (
        <div>
          <div
            style={{
              background: "linear-gradient(180deg, #1e3264 0%, #181818 100%)",
              padding: "20px",
              borderRadius: "8px",
              marginBottom: "18px"
            }}
          >
            <div style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase" }}>
              Playlist
            </div>
            <h2 style={{ margin: "6px 0", fontSize: "28px" }}>{activePlaylist.name}</h2>
            <div className="sbw-subdued">
              {user.name} • {activePlaylist.tracks.length} tracks
            </div>
          </div>
          {activePlaylist.tracks.length === 0 ? (
            <p className="sbw-subdued">
              This playlist is empty. Add songs from Home or Search using the &quot;+&quot; button.
            </p>
          ) : (
            activePlaylist.tracks.map((track, idx) =>
              renderTrackRow(track, idx, activePlaylist.tracks)
            )
          )}
        </div>
      );
    }

    return (
      <div>
        <div className="sbw-chips-row">
          {["All", "Music", "Podcasts"].map((chip) => (
            <button
              key={chip}
              type="button"
              className={`sbw-pill-btn ${feedFilter === chip ? "active" : ""}`}
              onClick={() => setFeedFilter(chip)}
            >
              {chip}
            </button>
          ))}
        </div>

        <div className="sbw-quick-grid">
          {featuredTracks.slice(0, 8).map((item) => (
            <button
              key={`quick-${item.id}`}
              type="button"
              className="sbw-quick-tile"
              onClick={() => playTrackFromList(item, featuredTracks)}
            >
              <img src={item.artwork} alt={item.title} />
              <span className="sbw-truncate" style={{ fontWeight: 700, fontSize: "13px" }}>
                {item.title}
              </span>
            </button>
          ))}
        </div>

        <h2 className="sbw-section-title">Made For {user.name}</h2>
        <div className="sbw-cards-grid">
          {displayedTracks.slice(0, 8).map((item) => (
            <button
              key={`card-${item.id}`}
              type="button"
              className="sbw-card"
              onClick={() => playTrackFromList(item, displayedTracks)}
            >
              <img src={item.artwork} alt={item.title} className="sbw-cover-square" />
              <div className="sbw-truncate" style={{ fontWeight: 700, fontSize: "14px" }}>
                {item.title}
              </div>
              <div className="sbw-subdued sbw-truncate">
                {item.artist} • {item.durationFormatted}
              </div>
            </button>
          ))}
        </div>

        <h3 className="sbw-section-title">Trending Tracks</h3>
        <div>{displayedTracks.map((track, idx) => renderTrackRow(track, idx, displayedTracks))}</div>
      </div>
    );
  };

  return (
    <>
      <AudioEngine
        currentTrack={currentTrack}
        isPlaying={playback.isPlaying}
        volume={playback.volume}
        seekTarget={playback.seekTarget}
        onClearSeek={() => setPlayback((prev) => ({ ...prev, seekTarget: null }))}
        onProgress={(cur, dur) =>
          setPlayback((prev) => ({
            ...prev,
            currentTime: cur,
            duration: dur > 0 ? dur : prev.duration
          }))
        }
        onPlayingChange={(playing) =>
          setPlayback((prev) => ({ ...prev, isPlaying: playing }))
        }
        onTrackEnded={handleNext}
        onNext={handleNext}
        onPrev={handlePrev}
        onStatusChange={(statusText) =>
          setPlayback((prev) => ({ ...prev, statusText }))
        }
      />

      <div className={`sbw-desktop-shell ${showRightPanel ? "" : "no-right"}`}>
        <header className="sbw-top-bar">
          <div className="sbw-brand-group">
            <span className="sbw-brand-badge">W</span>
            <span className="sbw-brand-title">Spotify by Wesley</span>
            <button
              type="button"
              className={`sbw-pill-btn ${activeView === "home" ? "active" : ""}`}
              onClick={() => setActiveView("home")}
            >
              Home
            </button>
          </div>

          <div className="sbw-search-wrap">
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchInputChange}
              onFocus={() => {
                if (suggestions.length > 0) setShowSuggestions(true);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  runSearch(searchQuery, true);
                }
              }}
              placeholder="What do you want to play?"
              className="sbw-search-input"
              aria-label="Search tracks and artists"
            />
            {showSuggestions && suggestions.length > 0 && (
              <div className="sbw-typeahead-menu">
                {suggestions.map((sug) => (
                  <button
                    key={sug}
                    type="button"
                    className="sbw-typeahead-item"
                    onClick={() => {
                      setSearchQuery(sug);
                      runSearch(sug, true);
                    }}
                  >
                    <span className="sbw-truncate">{sug}</span>
                    <span className="sbw-subdued">Search</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <button
              type="button"
              className="sbw-pill-btn"
              onClick={() => setShowRightPanel((v) => !v)}
            >
              {showRightPanel ? "Hide Panel" : "Now Playing"}
            </button>
            <button type="button" className="sbw-user-chip" onClick={handleRenameUser}>
              {user.name}
            </button>
          </div>
        </header>

        <aside className="sbw-sidebar">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <strong>Your Library</strong>
            <button
              type="button"
              className="sbw-pill-btn"
              style={{ padding: "4px 10px", fontSize: "12px" }}
              onClick={() => setActiveView("library")}
            >
              Library
            </button>
          </div>

          <button
            type="button"
            className="sbw-quick-tile"
            onClick={() => setActiveView("library")}
          >
            <div
              style={{
                width: "52px",
                height: "52px",
                background: "linear-gradient(135deg, #450af5, #8e8ee5)",
                display: "grid",
                placeItems: "center",
                fontWeight: 700
              }}
            >
              ♥
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="sbw-truncate" style={{ fontWeight: 700, fontSize: "13px" }}>
                Liked Songs
              </div>
              <div className="sbw-subdued">{likedTracks.length} songs</div>
            </div>
          </button>

          {playlists.map((pl) => (
            <button
              key={pl.id}
              type="button"
              className="sbw-quick-tile"
              onClick={() => {
                setSelectedPlaylistId(pl.id);
                setActiveView("playlist");
              }}
            >
              <div
                style={{
                  width: "52px",
                  height: "52px",
                  background: "#282828",
                  display: "grid",
                  placeItems: "center",
                  fontWeight: 700
                }}
              >
                ♪
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="sbw-truncate" style={{ fontWeight: 600, fontSize: "13px" }}>
                  {pl.name}
                </div>
                <div className="sbw-subdued">{pl.tracks.length} tracks</div>
              </div>
            </button>
          ))}
        </aside>

        <main className="sbw-main">{renderCenterContent()}</main>

        {showRightPanel && (
          <aside className="sbw-right-panel">
            <div className="sbw-subdued" style={{ fontWeight: 700, textTransform: "uppercase" }}>
              Now Playing
            </div>
            {currentTrack ? (
              <>
                <img
                  src={currentTrack.artwork}
                  alt={currentTrack.title}
                  className="sbw-cover-square"
                />
                <div>
                  <div style={{ fontWeight: 700, fontSize: "16px" }}>{currentTrack.title}</div>
                  <div className="sbw-subdued">{currentTrack.artist}</div>
                  <div className="sbw-subdued" style={{ fontSize: "12px", marginTop: "4px" }}>
                    {playback.statusText}
                  </div>
                </div>
                <div
                  style={{
                    background: "#282828",
                    borderRadius: "8px",
                    padding: "12px",
                    fontSize: "13px",
                    lineHeight: 1.6
                  }}
                >
                  <div style={{ fontWeight: 700, marginBottom: "6px" }}>Lyrics Preview</div>
                  {SAMPLE_LYRICS.map((line, i) => (
                    <div
                      key={line}
                      style={{ color: i === 1 ? "#FFFFFF" : "#B3B3B3" }}
                    >
                      {line}
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="sbw-subdued">Select any track to start playback.</p>
            )}
          </aside>
        )}

        <footer className="sbw-desktop-player">
          <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
            {currentTrack?.artwork ? (
              <img
                src={currentTrack.artwork}
                alt={currentTrack.title}
                className="sbw-track-thumb"
              />
            ) : (
              <div className="sbw-track-thumb" />
            )}
            <div style={{ minWidth: 0 }}>
              <div className="sbw-truncate" style={{ fontWeight: 600, fontSize: "13px" }}>
                {currentTrack?.title || "No track selected"}
              </div>
              <div className="sbw-subdued sbw-truncate">
                {currentTrack?.artist || playback.statusText}
              </div>
            </div>
            {currentTrack && (
              <button
                type="button"
                onClick={() => toggleLikeTrack(currentTrack)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: currentLiked ? "#1DB954" : "#B3B3B3",
                  fontSize: "16px"
                }}
              >
                {currentLiked ? "♥" : "♡"}
              </button>
            )}
          </div>

          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
              <button
                type="button"
                onClick={() =>
                  setPlayback((prev) => ({ ...prev, shuffle: !prev.shuffle }))
                }
                style={{
                  background: "transparent",
                  border: "none",
                  color: playback.shuffle ? "#1DB954" : "#B3B3B3",
                  fontSize: "13px"
                }}
                title="Shuffle"
              >
                ⇄
              </button>
              <button
                type="button"
                onClick={handlePrev}
                style={{ background: "transparent", border: "none", color: "#FFFFFF", fontSize: "15px" }}
                title="Previous"
              >
                ⏮
              </button>
              <button
                type="button"
                className="sbw-play-circle"
                onClick={togglePlayPause}
                aria-label={playback.isPlaying ? "Pause" : "Play"}
              >
                {playback.isPlaying ? "❚❚" : "▶"}
              </button>
              <button
                type="button"
                onClick={handleNext}
                style={{ background: "transparent", border: "none", color: "#FFFFFF", fontSize: "15px" }}
                title="Next"
              >
                ⏭
              </button>
              <button
                type="button"
                onClick={() =>
                  setPlayback((prev) => ({
                    ...prev,
                    repeatMode:
                      prev.repeatMode === "off"
                        ? "all"
                        : prev.repeatMode === "all"
                          ? "one"
                          : "off"
                  }))
                }
                style={{
                  background: "transparent",
                  border: "none",
                  color: playback.repeatMode !== "off" ? "#1DB954" : "#B3B3B3",
                  fontSize: "13px"
                }}
                title={`Repeat: ${playback.repeatMode}`}
              >
                ↻
              </button>
            </div>

            <div className="sbw-scrubber-row">
              <span>{formatDuration(playback.currentTime)}</span>
              <input
                type="range"
                min={0}
                max={Math.max(1, Math.floor(playback.duration || 180))}
                value={Math.min(
                  Math.floor(playback.currentTime || 0),
                  Math.max(1, Math.floor(playback.duration || 180))
                )}
                onChange={(e) =>
                  setPlayback((prev) => ({
                    ...prev,
                    seekTarget: Number(e.target.value),
                    currentTime: Number(e.target.value)
                  }))
                }
                className="sbw-range"
                aria-label="Seek position"
              />
              <span>{formatDuration(playback.duration || currentTrack?.durationSec || 0)}</span>
            </div>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: "8px" }}>
            <span className="sbw-subdued" style={{ fontSize: "12px" }}>Vol</span>
            <input
              type="range"
              min={0}
              max={100}
              value={playback.volume}
              onChange={(e) =>
                setPlayback((prev) => ({ ...prev, volume: Number(e.target.value) }))
              }
              style={{ width: "95px", accentColor: "#1DB954" }}
              aria-label="Volume"
            />
          </div>
        </footer>
      </div>

      <div className="sbw-mobile-shell">
        <div className="sbw-mobile-header">
          <button
            type="button"
            className="sbw-brand-badge"
            style={{ border: "none" }}
            onClick={handleRenameUser}
            title="Profile"
          >
            {user.name.slice(0, 1).toUpperCase()}
          </button>
          <div style={{ fontWeight: 700, fontSize: "15px" }}>
            {activeView === "search"
              ? "Search"
              : activeView === "library"
                ? "Your Library"
                : "Spotify by Wesley"}
          </div>
        </div>

        <div className="sbw-mobile-content">
          {activeView === "search" && (
            <>
              <input
                type="text"
                value={searchQuery}
                onChange={handleSearchInputChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter") runSearch(searchQuery, true);
                }}
                placeholder="What do you want to listen to?"
                className="sbw-mobile-search-white"
              />
              {showSuggestions && suggestions.length > 0 && (
                <div className="sbw-typeahead-menu" style={{ position: "static" }}>
                  {suggestions.map((sug) => (
                    <button
                      key={`m-${sug}`}
                      type="button"
                      className="sbw-typeahead-item"
                      onClick={() => {
                        setSearchQuery(sug);
                        runSearch(sug, true);
                      }}
                    >
                      <span className="sbw-truncate">{sug}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}

          {renderCenterContent()}
        </div>

        {currentTrack && (
          <div
            className="sbw-mobile-mini"
            onClick={() => setMobileFullPlayerOpen(true)}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px", minWidth: 0 }}>
              <img
                src={currentTrack.artwork}
                alt={currentTrack.title}
                className="sbw-track-thumb"
              />
              <div style={{ minWidth: 0 }}>
                <div className="sbw-truncate" style={{ fontWeight: 700, fontSize: "13px" }}>
                  {currentTrack.title}
                </div>
                <div className="sbw-subdued sbw-truncate">{currentTrack.artist}</div>
              </div>
            </div>

            <button
              type="button"
              className="sbw-play-circle"
              onClick={(e) => {
                e.stopPropagation();
                togglePlayPause();
              }}
              aria-label={playback.isPlaying ? "Pause" : "Play"}
            >
              {playback.isPlaying ? "❚❚" : "▶"}
            </button>
          </div>
        )}

        {mobileFullPlayerOpen && currentTrack && (
          <div className="sbw-full-player-modal">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <button
                type="button"
                onClick={() => setMobileFullPlayerOpen(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: "#FFFFFF",
                  fontSize: "20px"
                }}
              >
                ⌄
              </button>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: "11px", letterSpacing: "0.08em", color: "#B3B3B3" }}>
                  PLAYING FROM {user.name.toUpperCase()}
                </div>
                <div style={{ fontWeight: 700, fontSize: "13px" }}>{currentTrack.album}</div>
              </div>
              <button
                type="button"
                onClick={() => toggleLikeTrack(currentTrack)}
                style={{
                  background: "transparent",
                  border: "none",
                  color: currentLiked ? "#1DB954" : "#FFFFFF",
                  fontSize: "20px"
                }}
              >
                {currentLiked ? "♥" : "♡"}
              </button>
            </div>

            <div style={{ margin: "20px 0" }}>
              <img
                src={currentTrack.artwork}
                alt={currentTrack.title}
                className="sbw-cover-square"
              />
            </div>

            <div>
              <div style={{ fontWeight: 800, fontSize: "22px" }}>{currentTrack.title}</div>
              <div className="sbw-subdued" style={{ fontSize: "15px", marginBottom: "14px" }}>
                {currentTrack.artist}
              </div>

              <div className="sbw-scrubber-row" style={{ marginBottom: "16px" }}>
                <span>{formatDuration(playback.currentTime)}</span>
                <input
                  type="range"
                  min={0}
                  max={Math.max(1, Math.floor(playback.duration || 180))}
                  value={Math.min(
                    Math.floor(playback.currentTime || 0),
                    Math.max(1, Math.floor(playback.duration || 180))
                  )}
                  onChange={(e) =>
                    setPlayback((prev) => ({
                      ...prev,
                      seekTarget: Number(e.target.value),
                      currentTime: Number(e.target.value)
                    }))
                  }
                  className="sbw-range"
                />
                <span>{formatDuration(playback.duration || currentTrack.durationSec || 0)}</span>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  padding: "0 12px"
                }}
              >
                <button
                  type="button"
                  onClick={() =>
                    setPlayback((prev) => ({ ...prev, shuffle: !prev.shuffle }))
                  }
                  style={{
                    background: "transparent",
                    border: "none",
                    color: playback.shuffle ? "#1DB954" : "#B3B3B3",
                    fontSize: "18px"
                  }}
                >
                  ⇄
                </button>
                <button
                  type="button"
                  onClick={handlePrev}
                  style={{ background: "transparent", border: "none", color: "#FFFFFF", fontSize: "22px" }}
                >
                  ⏮
                </button>
                <button
                  type="button"
                  onClick={togglePlayPause}
                  style={{
                    width: "58px",
                    height: "58px",
                    borderRadius: "50%",
                    border: "none",
                    background: "#FFFFFF",
                    color: "#000000",
                    fontSize: "20px",
                    fontWeight: 800
                  }}
                >
                  {playback.isPlaying ? "❚❚" : "▶"}
                </button>
                <button
                  type="button"
                  onClick={handleNext}
                  style={{ background: "transparent", border: "none", color: "#FFFFFF", fontSize: "22px" }}
                >
                  ⏭
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setPlayback((prev) => ({
                      ...prev,
                      repeatMode:
                        prev.repeatMode === "off"
                          ? "all"
                          : prev.repeatMode === "all"
                            ? "one"
                            : "off"
                    }))
                  }
                  style={{
                    background: "transparent",
                    border: "none",
                    color: playback.repeatMode !== "off" ? "#1DB954" : "#B3B3B3",
                    fontSize: "18px"
                  }}
                >
                  ↻
                </button>
              </div>
            </div>
          </div>
        )}

        <nav className="sbw-mobile-tabs">
          <button
            type="button"
            className={`sbw-mobile-tab-btn ${activeView === "home" ? "active" : ""}`}
            onClick={() => setActiveView("home")}
          >
            <span>Home</span>
          </button>
          <button
            type="button"
            className={`sbw-mobile-tab-btn ${activeView === "search" ? "active" : ""}`}
            onClick={() => setActiveView("search")}
          >
            <span>Search</span>
          </button>
          <button
            type="button"
            className={`sbw-mobile-tab-btn ${activeView === "library" ? "active" : ""}`}
            onClick={() => setActiveView("library")}
          >
            <span>Your Library</span>
          </button>
        </nav>
      </div>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SpotifyByWesleyShell />
    </ErrorBoundary>
  );
}
