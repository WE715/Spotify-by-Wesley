import React from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Heart,
  Volume2,
  VolumeX,
  Maximize2
} from 'lucide-react';

function formatTime(sec) {
  if (!sec || Number.isNaN(sec)) return '0:00';
  const s = Math.floor(sec);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${mins}:${rem < 10 ? '0' : ''}${rem}`;
}

export default function PlayerBar({
  currentTrack,
  isPlaying,
  onTogglePlay,
  onNext,
  onPrev,
  currentTime,
  duration,
  onSeek,
  volume,
  onVolumeChange,
  isShuffle,
  onToggleShuffle,
  repeatMode,
  onCycleRepeat,
  isLiked,
  onToggleLike,
  onOpenFullPlayer
}) {
  if (!currentTrack) return null;

  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <>
      {/* Mobile Compact Mini-Player */}
      <div
        onClick={onOpenFullPlayer}
        style={{ backgroundColor: currentTrack.accentColor || '#282828' }}
        className="md:hidden fixed bottom-[56px] inset-x-2 z-20 rounded-md overflow-hidden shadow-xl transition-colors duration-300 cursor-pointer"
      >
        <div className="bg-black/35 px-2.5 py-2 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <img
              src={currentTrack.artwork}
              alt={currentTrack.title}
              className="w-10 h-10 rounded object-cover shrink-0 bg-[#181818]"
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-bold text-white truncate">{currentTrack.title}</p>
              <p className="text-[11px] text-white/75 truncate">{currentTrack.artist}</p>
            </div>
          </div>

          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={onToggleLike}
              aria-label="Like track"
              className="p-2 text-white/90 hover:text-white cursor-pointer"
            >
              <Heart
                className={`w-5 h-5 ${isLiked ? 'text-[#1ed760] fill-[#1ed760]' : ''}`}
              />
            </button>

            <button
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="p-2 text-white cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-white" />
              ) : (
                <Play className="w-5 h-5 fill-white" />
              )}
            </button>
          </div>
        </div>

        {/* Thin Progress Line at Bottom of Mini Player */}
        <div className="w-full h-[2px] bg-white/25">
          <div
            className="h-full bg-white transition-[width] duration-150"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      {/* Desktop Full Bottom Transport Bar */}
      <footer className="hidden md:flex items-center justify-between h-[84px] bg-black px-4 shrink-0 select-none gap-4">
        {/* Track Info */}
        <div className="flex items-center gap-3 w-[30%] min-w-0">
          <img
            src={currentTrack.artwork}
            alt={currentTrack.title}
            onClick={onOpenFullPlayer}
            className="w-14 h-14 rounded object-cover shrink-0 bg-[#181818] cursor-pointer"
          />
          <div className="min-w-0">
            <p
              onClick={onOpenFullPlayer}
              className="text-sm font-medium text-white hover:underline truncate cursor-pointer"
            >
              {currentTrack.title}
            </p>
            <p className="text-xs text-[#b3b3b3] hover:text-white hover:underline truncate cursor-pointer">
              {currentTrack.artist}
            </p>
          </div>
          <button
            onClick={onToggleLike}
            title={isLiked ? 'Remove from Liked Songs' : 'Save to Liked Songs'}
            className="p-1.5 text-[#b3b3b3] hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <Heart
              className={`w-4 h-4 ${isLiked ? 'text-[#1ed760] fill-[#1ed760]' : ''}`}
            />
          </button>
        </div>

        {/* Center Controls + Scrubber */}
        <div className="flex flex-col items-center max-w-[600px] w-[40%] gap-1.5">
          <div className="flex items-center gap-5">
            <button
              onClick={onToggleShuffle}
              title="Shuffle"
              className={`transition-colors cursor-pointer ${
                isShuffle ? 'text-[#1ed760]' : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              onClick={onPrev}
              title="Previous"
              className="text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>

            <button
              onClick={onTogglePlay}
              title={isPlaying ? 'Pause' : 'Play'}
              className="w-8 h-8 rounded-full bg-white text-black flex items-center justify-center hover:scale-105 transition-transform cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-black" />
              ) : (
                <Play className="w-4 h-4 fill-black ml-0.5" />
              )}
            </button>

            <button
              onClick={onNext}
              title="Next"
              className="text-[#b3b3b3] hover:text-white transition-colors cursor-pointer"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>

            <button
              onClick={onCycleRepeat}
              title={`Repeat: ${repeatMode}`}
              className={`relative transition-colors cursor-pointer ${
                repeatMode !== 'off' ? 'text-[#1ed760]' : 'text-[#b3b3b3] hover:text-white'
              }`}
            >
              <Repeat className="w-4 h-4" />
              {repeatMode === 'one' && (
                <span className="absolute -top-1.5 -right-1.5 text-[9px] font-bold text-[#1ed760]">
                  1
                </span>
              )}
            </button>
          </div>

          <div className="w-full flex items-center gap-2 text-[11px] text-[#a7a7a7] tabular-nums">
            <span className="w-9 text-right">{formatTime(currentTime)}</span>
            <input
              type="range"
              min={0}
              max={duration || 100}
              step={0.1}
              value={currentTime || 0}
              onChange={(e) => onSeek(Number(e.target.value))}
              className="flex-1 h-1 accent-[#1ed760] bg-[#4d4d4d] rounded-lg cursor-pointer"
            />
            <span className="w-9">{formatTime(duration || currentTrack.durationSec)}</span>
          </div>
        </div>

        {/* Volume & Expand */}
        <div className="flex items-center justify-end gap-3 w-[30%]">
          <button
            onClick={() => onVolumeChange(volume > 0 ? 0 : 0.8)}
            className="text-[#b3b3b3] hover:text-white cursor-pointer"
          >
            {volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            className="w-24 h-1 accent-[#1ed760] bg-[#4d4d4d] rounded-lg cursor-pointer"
          />
          <button
            onClick={onOpenFullPlayer}
            title="Full screen player"
            className="text-[#b3b3b3] hover:text-white cursor-pointer"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </footer>
    </>
  );
}
