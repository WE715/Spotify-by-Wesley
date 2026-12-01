import {useRef} from "react";
import React, { useRef, useState, useEffect, useRef, useCallback } from 'react';
import Sidebar from './components/Sidebar';
import MobileNav from './components/MobileNav';
import MainView from './components/MainView';
import PlayerBar from './components/PlayerBar';
import FullPlayer from './components/FullPlayer';
import { fetchTrendingTracks, searchTracks } from './api/music';

const STORAGE_LIKED = 'spotify_by_wesley_liked_v1';
const STORAGE_PLAYLISTS = 'spotify_by_wesley_playlists_v1';

function App() {
  const playerRef = useRef(null);
  const audioRef = useRef(null);

  const [activeView, setActiveView] = useState('home');
  const [activeFilterPill, setActiveFilterPill] = useState('All');

  const [trendingTracks, setTrendingTracks] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  const [queue, setQueue] = useState([]);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState('off'); // 'off' | 'all' | 'one'
  const [isFullPlayerOpen, setIsFullPlayerOpen] = useState(false);

  const [likedSongs, setLikedSongs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_LIKED) || '[]');
    } catch {
      return [];
    }
  });

  const [playlists, setPlaylists] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_PLAYLISTS) || '[]');
    } catch {
      return [];
    }
  });

  const [selectedPlaylistId, setSelectedPlaylistId] = useState(null);

  // Persist Liked Songs & Playlists
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_LIKED, JSON.stringify(likedSongs));
    } catch {
      // Ignore storage quota issues
    }
  }, [likedSongs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PLAYLISTS, JSON.stringify(playlists));
    } catch {
      // Ignore storage quota issues
    }
  }, [playlists]);

  // Load Trending Tracks (and re-fetch when filter pill changes)
  useEffect(() => {
    let active = true;
    async function load() {
      setIsLoading(true);
      setErrorMsg('');
      try {
        const tracks = await fetchTrendingTracks(activeFilterPill);
        if (!active) return;
        setTrendingTracks(tracks);
        if (tracks.length > 0 && !currentTrack) {
          setCurrentTrack(tracks[0]);
          setQueue(tracks);
        }
      } catch {
        if (active) {
          setErrorMsg('Unable to load tracks right now. Check your connection and try again.');
        }
      } finally {
        if (active) setIsLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [activeFilterPill]);

  // Debounced Search
  useEffect(() => {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const results = await searchTracks(searchQuery);
        if (active) setSearchResults(results);
      } catch {
        if (active) setSearchResults([]);
      } finally {
        if (active) setIsLoading(false);
      }
    }, 350);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  // Sync Audio Element with currentTrack & isPlaying
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !currentTrack) return;

    if (audio.src !== currentTrack.streamUrl) {
      audio.src = currentTrack.streamUrl;
      audio.load();
    }

    const p=playerRef.current; if(isPlaying){ setIsPlaying(false); if(p&&typeof p.pauseVideo==="function") p.pauseVideo(); }else{ setIsPlaying(true); if(p&&typeof p.playVideo==="function"){ const st=typeof p.getPlayerState==="function"?p.getPlayerState():-1; if(st===-1||st===5) p.loadVideoById(currentTrack.videoId||currentTrack.id); p.playVideo(); } }
  }, [currentTrack, isPlaying]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
    }
  }, [volume]);

  const handlePlayTrack = useCallback(
    (track, list = null) => {
      if (list && list.length > 0) {
        setQueue(list);
      }
      if (currentTrack?.id === track.id) {
        setIsPlaying((prev) => !prev);
      } else {
        setCurrentTrack(track);
        setCurrentTime(0);
        setIsPlaying(true);
      }
    },
    [currentTrack]
  );

  const handleTogglePlay = useCallback(() => {
    if (!currentTrack && trendingTracks.length > 0) {
      setCurrentTrack(trendingTracks[0]);
      setQueue(trendingTracks);
      setIsPlaying(true);
      return;
    }
    setIsPlaying((prev) => !prev);
  }, [currentTrack, trendingTracks]);

  const handleNext = useCallback(() => {
    if (!queue.length || !currentTrack) return;
    if (repeatMode === 'one') {
      if (audioRef.current) {
        audioRef.current.currentTime = 0;
        audioRef.current.play().catch(() => {});
      }
      return;
    }

    const currentIndex = queue.findIndex((t) => t.id === currentTrack.id);
    if (isShuffle && queue.length > 1) {
      let nextIdx = Math.floor(Math.random() * queue.length);
      if (nextIdx === currentIndex) nextIdx = (currentIndex + 1) % queue.length;
      setCurrentTrack(queue[nextIdx]);
      setIsPlaying(true);
      return;
    }

    const nextIdx = currentIndex + 1;
    if (nextIdx < queue.length) {
      setCurrentTrack(queue[nextIdx]);
      setIsPlaying(true);
    } else if (repeatMode === 'all') {
      setCurrentTrack(queue[0]);
      setIsPlaying(true);
    } else {
      setIsPlaying(false);
    }
  }, [queue, currentTrack, isShuffle, repeatMode]);

  const handlePrev = useCallback(() => {
    if (!queue.length || !currentTrack) return;
    if (audioRef.current && audioRef.current.currentTime > 3) {
      audioRef.current.currentTime = 0;
      return;
    }
    const currentIndex = queue.findIndex((t) => t.id === currentTrack.id);
    const prevIdx = currentIndex > 0 ? currentIndex - 1 : queue.length - 1;
    setCurrentTrack(queue[prevIdx]);
    setIsPlaying(true);
  }, [queue, currentTrack]);

  const handleSeek = useCallback((timeSec) => {
    setCurrentTime(timeSec);
    if (audioRef.current) {
      audioRef.current.currentTime = timeSec;
    }
  }, []);

  const handleCycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const handleToggleLike = useCallback((trackToToggle = currentTrack) => {
    if (!trackToToggle) return;
    setLikedSongs((prev) => {
      const exists = prev.some((t) => t.id === trackToToggle.id);
      if (exists) {
        return prev.filter((t) => t.id !== trackToToggle.id);
      }
      return [trackToToggle, ...prev];
    });
  }, [currentTrack]);

  const handleCreatePlaylist = useCallback(() => {
    const name = window.prompt('Name your playlist', `My Playlist #${playlists.length + 1}`);
    if (!name || !name.trim()) return;
    const newPlaylist = {
      id: `pl-${Date.now()}`,
      name: name.trim(),
      tracks: []
    };
    setPlaylists((prev) => [newPlaylist, ...prev]);
    setSelectedPlaylistId(newPlaylist.id);
    setActiveView('playlist');
  }, [playlists.length]);

  const handleAddTrackToPlaylist = useCallback((playlistId, track) => {
    setPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        if (pl.tracks.some((t) => t.id === track.id)) return pl;
        return { ...pl, tracks: [track, ...pl.tracks] };
      })
    );
  }, []);

  const handleSelectCategory = useCallback((category) => {
    if (category.query) {
      setSearchQuery(category.query);
    } else if (category.genre) {
      setSearchQuery(category.genre);
    }
  }, []);

  const isCurrentLiked = currentTrack
    ? likedSongs.some((t) => t.id === currentTrack.id)
    : false;

  return (
    <div className="h-dvh w-screen bg-black text-white flex flex-col overflow-hidden">
      {/* Hidden Audio Element for Full-Length Playback */}
      <audio
        ref={audioRef}
        preload="metadata"
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime || 0);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) setDuration(audioRef.current.duration || 0);
        }}
        onEnded={handleNext}
        onError={() => setIsPlaying(false)}
      />

      {/* Main Workspace Area */}
      <div className="flex-1 flex gap-2 p-0 md:p-2 min-h-0 overflow-hidden">
        <Sidebar
          activeView={activeView}
          setActiveView={setActiveView}
          likedSongs={likedSongs}
          playlists={playlists}
          onCreatePlaylist={handleCreatePlaylist}
          onSelectPlaylist={(id) => {
            setSelectedPlaylistId(id);
            setActiveView('playlist');
          }}
          selectedPlaylistId={selectedPlaylistId}
        />

        <MainView
          activeView={activeView}
          setActiveView={setActiveView}
          trendingTracks={trendingTracks}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchResults={searchResults}
          isLoading={isLoading}
          errorMsg={errorMsg}
          currentTrack={currentTrack}
          isPlaying={isPlaying}
          onPlayTrack={handlePlayTrack}
          likedSongs={likedSongs}
          onToggleLike={handleToggleLike}
          playlists={playlists}
          selectedPlaylistId={selectedPlaylistId}
          onSelectPlaylist={(id) => {
            setSelectedPlaylistId(id);
            setActiveView('playlist');
          }}
          onCreatePlaylist={handleCreatePlaylist}
          onAddTrackToPlaylist={handleAddTrackToPlaylist}
          activeFilterPill={activeFilterPill}
          setActiveFilterPill={setActiveFilterPill}
          onSelectCategory={handleSelectCategory}
        />
      </div>

      {/* Bottom Transport / Mini-Player */}
      <PlayerBar
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onNext={handleNext}
        onPrev={handlePrev}
        currentTime={currentTime}
        duration={duration}
        onSeek={handleSeek}
        volume={volume}
        onVolumeChange={setVolume}
        isShuffle={isShuffle}
        onToggleShuffle={() => setIsShuffle((s) => !s)}
        repeatMode={repeatMode}
        onCycleRepeat={handleCycleRepeat}
        isLiked={isCurrentLiked}
        onToggleLike={() => handleToggleLike(currentTrack)}
        onOpenFullPlayer={() => setIsFullPlayerOpen(true)}
      />

      {/* Mobile Bottom Nav */}
      <MobileNav activeView={activeView} setActiveView={setActiveView} />

      {/* Full-Screen Expandable Player */}
      <FullPlayer
        isOpen={isFullPlayerOpen}
        onClose={() => setIsFullPlayerOpen(false)}
        currentTrack={currentTrack}
        isPlaying={isPlaying}
        onTogglePlay={handleTogglePlay}
        onNext={handleNext}
        onPrev={handlePrev}
        currentTime={currentTime}
        duration={duration}
        onSeek={handleSeek}
        isShuffle={isShuffle}
        onToggleShuffle={() => setIsShuffle((s) => !s)}
        repeatMode={repeatMode}
        onCycleRepeat={handleCycleRepeat}
        isLiked={isCurrentLiked}
        onToggleLike={() => handleToggleLike(currentTrack)}
      />
    </div>
  );
}

export default function SafeApp(p){window.playerRef=window.playerRef||{current:null};return <App {...p}/>;}