import React from 'react';
import { Play, Pause, Heart, Search, Clock, Plus, ListMusic } from 'lucide-react';
import { BROWSE_CATEGORIES } from '../api/music';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function MainView({
  activeView,
  setActiveView,
  trendingTracks,
  searchQuery,
  onSearchChange,
  searchResults,
  isLoading,
  errorMsg,
  currentTrack,
  isPlaying,
  onPlayTrack,
  likedSongs,
  onToggleLike,
  playlists,
  selectedPlaylistId,
  onSelectPlaylist,
  onCreatePlaylist,
  onAddTrackToPlaylist,
  activeFilterPill,
  setActiveFilterPill,
  onSelectCategory
}) {
  const isTrackLiked = (id) => likedSongs.some((t) => t.id === id);
  const selectedPlaylist = playlists.find((p) => p.id === selectedPlaylistId);

  const renderTrackRow = (track, index, queueList) => {
    const isCurrent = currentTrack?.id === track.id;
    const activePlay = isCurrent && isPlaying;

    return (
      <div
        key={`${track.id}-${index}`}
        onClick={() => onPlayTrack(track, queueList)}
        className={`group grid grid-cols-[28px_1fr_auto] md:grid-cols-[36px_4fr_3fr_auto] items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${
          isCurrent ? 'bg-[#2a2a2a]' : 'hover:bg-[#1f1f1f]'
        }`}
      >
        {/* Index / Play Indicator */}
        <div className="flex items-center justify-center text-sm tabular-nums text-[#b3b3b3]">
          {activePlay ? (
            <span className="w-3.5 h-3.5 rounded-full bg-[#1ed760] animate-pulse inline-block" />
          ) : (
            <span className={isCurrent ? 'text-[#1ed760] font-bold' : ''}>{index + 1}</span>
          )}
        </div>

        {/* Artwork + Title + Artist */}
        <div className="flex items-center gap-3 min-w-0">
          <img
            src={track.artwork}
            alt={track.title}
            className="w-10 h-10 rounded object-cover shrink-0 bg-[#282828]"
          />
          <div className="min-w-0">
            <p
              className={`text-sm font-medium truncate ${
                isCurrent ? 'text-[#1ed760]' : 'text-white'
              }`}
            >
              {track.title}
            </p>
            <p className="text-xs text-[#b3b3b3] truncate">{track.artist}</p>
          </div>
        </div>

        {/* Album / Genre (Desktop) */}
        <div className="hidden md:block text-xs text-[#b3b3b3] truncate">{track.album}</div>

        {/* Like + Duration */}
        <div className="flex items-center gap-3 text-xs text-[#b3b3b3] tabular-nums">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleLike(track);
            }}
            className="p-1 hover:text-white cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 ${
                isTrackLiked(track.id) ? 'text-[#1ed760] fill-[#1ed760]' : ''
              }`}
            />
          </button>

          {playlists.length > 0 && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onAddTrackToPlaylist(playlists[0].id, track);
              }}
              title={`Add to ${playlists[0].name}`}
              className="hidden sm:inline-flex p-1 text-[#b3b3b3] hover:text-white cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          )}

          <span className="w-10 text-right">{track.durationFormatted}</span>
        </div>
      </div>
    );
  };

  return (
    <main className="flex-1 bg-[#121212] rounded-lg overflow-y-auto pb-32 md:pb-6">
      {/* HOME VIEW */}
      {activeView === 'home' && (
        <div
          style={{
            background: `linear-gradient(180deg, ${
              currentTrack?.accentColor || '#1f3a2e'
            }66 0%, #121212 320px)`
          }}
          className="min-h-full px-4 md:px-6 pt-4 md:pt-5"
        >
          {/* Top Filter Pills */}
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
              {['All', 'Pop', 'Hip-Hop/Rap', 'Electronic', 'R&B/Soul'].map((pill) => {
                const label = pill === 'Hip-Hop/Rap' ? 'Hip-Hop' : pill === 'R&B/Soul' ? 'R&B' : pill;
                const active = activeFilterPill === pill;
                return (
                  <button
                    key={pill}
                    onClick={() => setActiveFilterPill(pill)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors shrink-0 cursor-pointer ${
                      active
                        ? 'bg-white text-black'
                        : 'bg-white/10 text-white hover:bg-white/20'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white mb-4">
            {getGreeting()}
          </h1>

          {/* Quick-Pick Grid (Top 6) */}
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-2.5 md:gap-3 mb-7">
            {trendingTracks.slice(0, 6).map((track) => {
              const isCurrent = currentTrack?.id === track.id;
              return (
                <div
                  key={track.id}
                  onClick={() => onPlayTrack(track, trendingTracks)}
                  className="group flex items-center bg-white/10 hover:bg-white/20 rounded overflow-hidden pr-2 transition-colors cursor-pointer"
                >
                  <img
                    src={track.artwork}
                    alt={track.title}
                    className="w-12 h-12 md:w-14 md:h-14 object-cover shrink-0 bg-[#282828]"
                  />
                  <span className="px-3 text-xs md:text-sm font-bold text-white truncate flex-1">
                    {track.title}
                  </span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onPlayTrack(track, trendingTracks);
                    }}
                    className={`w-9 h-9 rounded-full bg-[#1ed760] text-black flex items-center justify-center shadow-lg transition-all shrink-0 cursor-pointer ${
                      isCurrent && isPlaying
                        ? 'opacity-100'
                        : 'opacity-0 group-hover:opacity-100 translate-y-1 group-hover:translate-y-0'
                    }`}
                  >
                    {isCurrent && isPlaying ? (
                      <Pause className="w-4 h-4 fill-black" />
                    ) : (
                      <Play className="w-4 h-4 fill-black ml-0.5" />
                    )}
                  </button>
                </div>
              );
            })}
          </div>

          {/* Horizontal Carousel: Trending Now */}
          <section className="mb-7">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg md:text-xl font-bold text-white">Trending right now</h2>
            </div>

            {isLoading && trendingTracks.length === 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                {Array.from({ length: 5 }).map((_, idx) => (
                  <div key={idx} className="p-3 rounded-lg bg-[#181818] animate-pulse">
                    <div className="aspect-square rounded-md bg-[#282828] mb-3" />
                    <div className="h-4 bg-[#282828] rounded w-3/4 mb-2" />
                    <div className="h-3 bg-[#282828] rounded w-1/2" />
                  </div>
                ))}
              </div>
            ) : errorMsg && trendingTracks.length === 0 ? (
              <div className="p-4 rounded-lg bg-[#181818] text-sm text-[#b3b3b3]">
                {errorMsg}
              </div>
            ) : (
              <div className="flex md:grid md:grid-cols-3 lg:grid-cols-5 gap-3.5 md:gap-4 overflow-x-auto no-scrollbar pb-2">
                {trendingTracks.slice(0, 10).map((track) => {
                  const isCurrent = currentTrack?.id === track.id;
                  return (
                    <div
                      key={track.id}
                      onClick={() => onPlayTrack(track, trendingTracks)}
                      className="group w-36 md:w-auto shrink-0 p-3 rounded-lg bg-[#181818] hover:bg-[#242424] transition-colors cursor-pointer"
                    >
                      <div className="relative aspect-square rounded-md overflow-hidden mb-3 shadow-md bg-[#282828]">
                        <img
                          src={track.artwork}
                          alt={track.title}
                          className="w-full h-full object-cover"
                        />
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayTrack(track, trendingTracks);
                          }}
                          className={`absolute bottom-2 right-2 w-10 h-10 rounded-full bg-[#1ed760] text-black flex items-center justify-center shadow-xl transition-all cursor-pointer ${
                            isCurrent && isPlaying
                              ? 'opacity-100 translate-y-0'
                              : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0'
                          }`}
                        >
                          {isCurrent && isPlaying ? (
                            <Pause className="w-5 h-5 fill-black" />
                          ) : (
                            <Play className="w-5 h-5 fill-black ml-0.5" />
                          )}
                        </button>
                      </div>
                      <p className="text-sm font-bold text-white truncate">{track.title}</p>
                      <p className="text-xs text-[#b3b3b3] truncate mt-1">{track.artist}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Full Track List */}
          <section>
            <div className="hidden md:grid grid-cols-[36px_4fr_3fr_auto] items-center gap-3 px-3 pb-2 border-b border-white/10 text-xs text-[#b3b3b3]">
              <span className="text-center">#</span>
              <span>Title</span>
              <span>Album</span>
              <span className="pr-2 flex items-center justify-end">
                <Clock className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-1 space-y-0.5">
              {trendingTracks.map((track, idx) => renderTrackRow(track, idx, trendingTracks))}
            </div>
          </section>
        </div>
      )}

      {/* SEARCH VIEW */}
      {activeView === 'search' && (
        <div className="px-4 md:px-6 pt-4 md:pt-5">
          <h1 className="text-2xl font-extrabold text-white mb-3 md:hidden">Search</h1>

          <div className="relative max-w-md mb-6">
            <Search className="w-4 h-4 text-[#121212] md:text-[#b3b3b3] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="What do you want to play?"
              className="w-full pl-10 pr-4 py-2.5 rounded-full bg-white md:bg-[#242424] text-black md:text-white placeholder:text-[#535353] md:placeholder:text-[#b3b3b3] text-sm font-medium focus:outline-none focus:ring-2 focus:ring-white"
            />
          </div>

          {searchQuery.trim() ? (
            <div>
              <h2 className="text-lg font-bold text-white mb-3">Songs</h2>
              {isLoading ? (
                <p className="text-sm text-[#b3b3b3]">Searching catalog...</p>
              ) : searchResults.length === 0 ? (
                <p className="text-sm text-[#b3b3b3]">No tracks found for &ldquo;{searchQuery}&rdquo;.</p>
              ) : (
                <div className="space-y-0.5">
                  {searchResults.map((track, idx) => renderTrackRow(track, idx, searchResults))}
                </div>
              )}
            </div>
          ) : (
            <div>
              <h2 className="text-base md:text-lg font-bold text-white mb-3">Browse all</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
                {BROWSE_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    onClick={() => onSelectCategory(cat)}
                    style={{ backgroundColor: cat.color }}
                    className="h-28 md:h-36 rounded-lg p-4 text-left relative overflow-hidden hover:brightness-110 transition cursor-pointer"
                  >
                    <span className="text-base md:text-lg font-extrabold text-white">
                      {cat.title}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MOBILE LIBRARY VIEW */}
      {activeView === 'library' && (
        <div className="px-4 md:px-6 pt-4 md:pt-5">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-2xl font-extrabold text-white">Your Library</h1>
            <button
              onClick={onCreatePlaylist}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#242424] text-xs font-bold text-white hover:bg-[#333333] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New Playlist</span>
            </button>
          </div>

          <div className="space-y-2">
            <div
              onClick={() => setActiveView('liked')}
              className="flex items-center gap-3 p-2.5 rounded-md bg-[#181818] hover:bg-[#242424] cursor-pointer"
            >
              <div className="w-14 h-14 rounded flex items-center justify-center shrink-0 bg-gradient-to-br from-[#450af5] via-[#8e2de2] to-[#c4efd9]">
                <Heart className="w-6 h-6 text-white fill-white" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">Liked Songs</p>
                <p className="text-xs text-[#b3b3b3] mt-0.5">
                  Playlist • {likedSongs.length} {likedSongs.length === 1 ? 'song' : 'songs'}
                </p>
              </div>
            </div>

            {playlists.map((pl) => (
              <div
                key={pl.id}
                onClick={() => onSelectPlaylist(pl.id)}
                className="flex items-center gap-3 p-2.5 rounded-md bg-[#181818] hover:bg-[#242424] cursor-pointer"
              >
                <div className="w-14 h-14 rounded bg-[#282828] flex items-center justify-center shrink-0">
                  <ListMusic className="w-6 h-6 text-[#b3b3b3]" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">{pl.name}</p>
                  <p className="text-xs text-[#b3b3b3] mt-0.5">
                    Playlist • {pl.tracks.length} {pl.tracks.length === 1 ? 'song' : 'songs'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* LIKED SONGS VIEW */}
      {activeView === 'liked' && (
        <div className="min-h-full">
          <div className="px-4 md:px-6 pt-6 pb-6 bg-gradient-to-b from-[#5038a0] to-[#121212] flex items-end gap-4 md:gap-6">
            <div className="w-28 h-28 md:w-44 md:h-44 rounded shadow-2xl flex items-center justify-center shrink-0 bg-gradient-to-br from-[#450af5] via-[#8e2de2] to-[#c4efd9]">
              <Heart className="w-12 h-12 md:w-20 md:h-20 text-white fill-white" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-white/90">Playlist</p>
              <h1 className="text-2xl md:text-5xl font-black text-white mt-1">Liked Songs</h1>
              <p className="text-xs md:text-sm text-white/80 mt-2">
                {likedSongs.length} {likedSongs.length === 1 ? 'song' : 'songs'}
              </p>
            </div>
          </div>

          <div className="px-4 md:px-6 pt-4 space-y-0.5">
            {likedSongs.length === 0 ? (
              <p className="text-sm text-[#b3b3b3] py-6">
                Tap the heart icon on any track to save it here.
              </p>
            ) : (
              likedSongs.map((track, idx) => renderTrackRow(track, idx, likedSongs))
            )}
          </div>
        </div>
      )}

      {/* CUSTOM PLAYLIST VIEW */}
      {activeView === 'playlist' && selectedPlaylist && (
        <div className="min-h-full">
          <div className="px-4 md:px-6 pt-6 pb-6 bg-gradient-to-b from-[#2c3e50] to-[#121212] flex items-end gap-4 md:gap-6">
            <div className="w-28 h-28 md:w-44 md:h-44 rounded shadow-2xl bg-[#282828] flex items-center justify-center shrink-0">
              <ListMusic className="w-12 h-12 md:w-20 md:h-20 text-[#b3b3b3]" />
            </div>
            <div>
              <p className="text-xs font-bold uppercase text-white/90">Playlist</p>
              <h1 className="text-2xl md:text-5xl font-black text-white mt-1">
                {selectedPlaylist.name}
              </h1>
              <p className="text-xs md:text-sm text-white/80 mt-2">
                {selectedPlaylist.tracks.length}{' '}
                {selectedPlaylist.tracks.length === 1 ? 'song' : 'songs'}
              </p>
            </div>
          </div>

          <div className="px-4 md:px-6 pt-4 space-y-0.5">
            {selectedPlaylist.tracks.length === 0 ? (
              <p className="text-sm text-[#b3b3b3] py-6">
                No tracks yet. Click the <span className="text-white font-semibold">+</span> icon on
                any track to add it here.
              </p>
            ) : (
              selectedPlaylist.tracks.map((track, idx) =>
                renderTrackRow(track, idx, selectedPlaylist.tracks)
              )
            )}
          </div>
        </div>
      )}
    </main>
  );
}
