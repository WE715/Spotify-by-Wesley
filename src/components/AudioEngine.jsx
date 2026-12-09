import React, { useEffect, useRef } from "react";
import { resolveTrackVideoId } from "../api/audioBridge";

let ytApiPromise = null;

function ensureYouTubeIframeApi() {
  if (typeof window === "undefined") return Promise.resolve(null);
  if (window.YT && typeof window.YT.Player === "function") {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const prevReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevReady === "function") {
        try { prevReady(); } catch (_) {}
      }
      resolve(window.YT || null);
    };

    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement("script");
      tag.src = "https://www.youtube.com/iframe_api";
      tag.async = true;
      tag.onerror = () => resolve(null);
      document.head.appendChild(tag);
    }
  });

  return ytApiPromise;
}

export default function AudioEngine({
  currentTrack,
  isPlaying,
  volume,
  seekTarget,
  onClearSeek,
  onProgress,
  onPlayingChange,
  onTrackEnded,
  onNext,
  onPrev,
  onStatusChange
}) {
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const readyRef = useRef(false);
  const loadedVideoIdRef = useRef("");
  const activeRequestIdRef = useRef(0);
  const callbacksRef = useRef({
    onClearSeek,
    onProgress,
    onPlayingChange,
    onTrackEnded,
    onNext,
    onPrev,
    onStatusChange
  });

  callbacksRef.current = {
    onClearSeek,
    onProgress,
    onPlayingChange,
    onTrackEnded,
    onNext,
    onPrev,
    onStatusChange
  };

  useEffect(() => {
    let cancelled = false;

    ensureYouTubeIframeApi().then((YT) => {
      if (cancelled || !YT || !hostRef.current || playerRef.current) return;

      playerRef.current = new YT.Player(hostRef.current, {
        width: "1",
        height: "1",
        host: "https://www.youtube-nocookie.com",
        playerVars: {
          autoplay: 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          modestbranding: 1,
          playsinline: 1,
          rel: 0,
          origin: window.location.origin
        },
        events: {
          onReady: (event) => {
            readyRef.current = true;
            try {
              event.target.setVolume(Math.max(0, Math.min(100, Number(volume) || 85)));
            } catch (_) {}
          },
          onStateChange: (event) => {
            const state = event?.data;
            if (!window.YT || !window.YT.PlayerState) return;
            const PS = window.YT.PlayerState;

            if (state === PS.PLAYING) {
              callbacksRef.current.onStatusChange?.("Playing");
              callbacksRef.current.onPlayingChange?.(true);
            } else if (state === PS.PAUSED) {
              callbacksRef.current.onStatusChange?.("Paused");
              callbacksRef.current.onPlayingChange?.(false);
            } else if (state === PS.ENDED) {
              callbacksRef.current.onTrackEnded?.();
            }
          },
          onError: () => {
            callbacksRef.current.onStatusChange?.("Stream unavailable — skipping");
            callbacksRef.current.onPlayingChange?.(false);
          }
        }
      });
    });

    return () => {
      cancelled = true;
      try {
        if (playerRef.current && typeof playerRef.current.destroy === "function") {
          playerRef.current.destroy();
        }
      } catch (_) {}
      playerRef.current = null;
      readyRef.current = false;
      loadedVideoIdRef.current = "";
    };
  }, []);

  useEffect(() => {
    const reqId = ++activeRequestIdRef.current;
    if (!currentTrack) {
      loadedVideoIdRef.current = "";
      try {
        if (readyRef.current && playerRef.current?.stopVideo) {
          playerRef.current.stopVideo();
        }
      } catch (_) {}
      return;
    }

    callbacksRef.current.onStatusChange?.("Loading audio...");

    resolveTrackVideoId(currentTrack).then((videoId) => {
      if (reqId !== activeRequestIdRef.current) return;
      if (!videoId) {
        callbacksRef.current.onStatusChange?.("Track audio not found");
        callbacksRef.current.onPlayingChange?.(false);
        return;
      }

      const tryLoad = () => {
        if (reqId !== activeRequestIdRef.current) return;
        const player = playerRef.current;
        if (!readyRef.current || !player) {
          setTimeout(tryLoad, 200);
          return;
        }

        try {
          if (loadedVideoIdRef.current !== videoId) {
            loadedVideoIdRef.current = videoId;
            player.loadVideoById({ videoId, startSeconds: 0 });
          }
          if (isPlaying) {
            player.playVideo();
          } else {
            player.pauseVideo();
          }
        } catch (_) {}
      };

      tryLoad();
    });
  }, [currentTrack?.id]);

  useEffect(() => {
    const player = playerRef.current;
    if (!readyRef.current || !player || !currentTrack || !loadedVideoIdRef.current) return;
    try {
      if (isPlaying) {
        player.playVideo();
      } else {
        player.pauseVideo();
      }
    } catch (_) {}
  }, [isPlaying, currentTrack?.id]);

  useEffect(() => {
    const player = playerRef.current;
    if (!readyRef.current || !player) return;
    try {
      player.setVolume(Math.max(0, Math.min(100, Number(volume) || 0)));
    } catch (_) {}
  }, [volume]);

  useEffect(() => {
    if (seekTarget === null || seekTarget === undefined) return;
    const player = playerRef.current;
    if (readyRef.current && player && typeof player.seekTo === "function") {
      try {
        player.seekTo(Math.max(0, Number(seekTarget) || 0), true);
      } catch (_) {}
    }
    callbacksRef.current.onClearSeek?.();
  }, [seekTarget]);

  useEffect(() => {
    const timer = setInterval(() => {
      const player = playerRef.current;
      if (!readyRef.current || !player || !currentTrack) return;
      try {
        const cur = Number(player.getCurrentTime?.() || 0);
        const rawDur = Number(player.getDuration?.() || 0);
        const expectedDur = Number(currentTrack.durationSec || 0);
        const safeDur = rawDur > 0 ? rawDur : expectedDur;

        // Ad-guard sanity check: if reported duration spikes way past track length, jump cleanly
        if (expectedDur > 40 && rawDur > expectedDur * 2.4 && cur < 8) {
          player.seekTo(Math.max(0, rawDur - expectedDur), true);
          return;
        }

        callbacksRef.current.onProgress?.(cur, safeDur);
      } catch (_) {}
    }, 500);

    return () => clearInterval(timer);
  }, [currentTrack?.id, currentTrack?.durationSec]);

  useEffect(() => {
    if (typeof navigator === "undefined" || !("mediaSession" in navigator) || !currentTrack) {
      return;
    }
    try {
      navigator.mediaSession.metadata = new window.MediaMetadata({
        title: currentTrack.title || "Track",
        artist: currentTrack.artist || "Artist",
        album: currentTrack.album || "Spotify by Wesley",
        artwork: currentTrack.artwork
          ? [{ src: currentTrack.artwork, sizes: "512x512", type: "image/jpeg" }]
          : []
      });
      navigator.mediaSession.setActionHandler("play", () => callbacksRef.current.onPlayingChange?.(true));
      navigator.mediaSession.setActionHandler("pause", () => callbacksRef.current.onPlayingChange?.(false));
      navigator.mediaSession.setActionHandler("previoustrack", () => callbacksRef.current.onPrev?.());
      navigator.mediaSession.setActionHandler("nexttrack", () => callbacksRef.current.onNext?.());
    } catch (_) {}
  }, [currentTrack?.id]);

  return (
    <div
      aria-hidden="true"
      style={{
        position: "fixed",
        left: "-9999px",
        top: "-9999px",
        width: "1px",
        height: "1px",
        overflow: "hidden",
        opacity: 0,
        pointerEvents: "none"
      }}
    >
      <div ref={hostRef} />
    </div>
  );
}
