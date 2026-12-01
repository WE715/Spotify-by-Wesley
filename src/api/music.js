const FALLBACK_HOSTS = [
      'https://discoveryprovider.audius.co',
        'https://discoveryprovider2.audius.co',
          'https://discoveryprovider3.audius.co',
            'https://audius-discovery-1.cultur3stake.com',
              'https://audius-discovery-2.cultur3stake.com'
              ];

              let cachedHost = null;

              async function getHost() {
                if (cachedHost) return cachedHost;
                  try {
                      const res = await fetch('https://api.audius.co');
                          const json = await res.json();
                              if (json?.data?.length) {
                                    cachedHost = json.data[Math.floor(Math.random() * json.data.length)];
                                          return cachedHost;
                                              }
                                                } catch {
                                                    // Fall back to known discovery nodes
                                                      }
                                                        cachedHost = FALLBACK_HOSTS[0];
                                                          return cachedHost;
                                                          }

                                                          function formatDuration(seconds = 0) {
                                                            const mins = Math.floor(seconds / 60);
                                                              const secs = Math.floor(seconds % 60);
                                                                return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
                                                                }

                                                                function pickPalette(seed = '') {
                                                                  const palettes = [
                                                                      '#1db954',
                                                                          '#4f46e5',
                                                                              '#be123c',
                                                                                  '#0369a1',
                                                                                      '#b45309',
                                                                                          '#6d28d9',
                                                                                              '#0f766e',
                                                                                                  '#9f1239'
                                                                                                    ];
                                                                                                      let hash = 0;
                                                                                                        for (let i = 0; i < seed.length; i++) {
                                                                                                            hash = seed.charCodeAt(i) + ((hash << 5) - hash);
                                                                                                              }
                                                                                                                return palettes[Math.abs(hash) % palettes.length];
                                                                                                                }

                                                                                                                function normalizeTrack(track, host) {
                                                                                                                  const artwork =
                                                                                                                      track.artwork?.['480x480'] ||
                                                                                                                          track.artwork?.['150x150'] ||
                                                                                                                              track.artwork?.['1000x1000'] ||
                                                                                                                                  'https://images.unsplash.com/photo-1614613535308-eb5fbd3d2c17?w=480&q=80';

                                                                                                                                    const artistAvatar =
                                                                                                                                        track.user?.profile_picture?.['150x150'] ||
                                                                                                                                            track.user?.profile_picture?.['480x480'] ||
                                                                                                                                                artwork;

                                                                                                                                                  return {
                                                                                                                                                      id: track.id,
                                                                                                                                                          title: track.title || 'Untitled Track',
                                                                                                                                                              artist: track.user?.name || 'Unknown Artist',
                                                                                                                                                                  artistHandle: track.user?.handle || '',
                                                                                                                                                                      artistId: track.user?.id || '',
                                                                                                                                                                          artistAvatar,
                                                                                                                                                                              album: track.album_name || track.mood || track.genre || 'Single',
                                                                                                                                                                                  genre: track.genre || 'Music',
                                                                                                                                                                                      durationSec: Number(track.duration) || 180,
                                                                                                                                                                                          durationFormatted: formatDuration(track.duration || 180),
                                                                                                                                                                                              playCount: track.play_count || 0,
                                                                                                                                                                                                  artwork,
                                                                                                                                                                                                      accentColor: pickPalette(track.id || track.title),
                                                                                                                                                                                                          streamUrl: `${host}/v1/tracks/${track.id}/stream?app_name=SpotifyByWesley`
                                                                                                                                                                                                            };
                                                                                                                                                                                                            }

                                                                                                                                                                                                            export async function fetchTrendingTracks(genre = '') {
                                                                                                                                                                                                              const host = await getHost();
                                                                                                                                                                                                                const genreParam = genre && genre !== 'All' ? `&genre=${encodeURIComponent(genre)}` : '';
                                                                                                                                                                                                                  const url = `${host}/v1/tracks/trending?limit=30&time=week${genreParam}&app_name=SpotifyByWesley`;

                                                                                                                                                                                                                    const res = await fetch(url);
                                                                                                                                                                                                                      if (!res.ok) {
                                                                                                                                                                                                                          cachedHost = null;
                                                                                                                                                                                                                              throw new Error('Failed to load trending tracks');
                                                                                                                                                                                                                                }
                                                                                                                                                                                                                                  const json = await res.json();
                                                                                                                                                                                                                                    return (json.data || []).map((t) => normalizeTrack(t, host));
                                                                                                                                                                                                                                    }

                                                                                                                                                                                                                                    export async function searchTracks(query) {
                                                                                                                                                                                                                                      if (!query?.trim()) return [];
                                                                                                                                                                                                                                        const host = await getHost();
                                                                                                                                                                                                                                          const url = `${host}/v1/tracks/search?query=${encodeURIComponent(query.trim())}&limit=25&app_name=SpotifyByWesley`;

                                                                                                                                                                                                                                            const res = await fetch(url);
                                                                                                                                                                                                                                              if (!res.ok) {
                                                                                                                                                                                                                                                  cachedHost = null;
                                                                                                                                                                                                                                                      throw new Error('Search failed');
                                                                                                                                                                                                                                                        }
                                                                                                                                                                                                                                                          const json = await res.json();
                                                                                                                                                                                                                                                            return (json.data || []).map((t) => normalizeTrack(t, host));
                                                                                                                                                                                                                                                            }

                                                                                                                                                                                                                                                            export async function fetchArtistTopTracks(artistId) {
                                                                                                                                                                                                                                                              if (!artistId) return [];
                                                                                                                                                                                                                                                                const host = await getHost();
                                                                                                                                                                                                                                                                  const url = `${host}/v1/users/${encodeURIComponent(artistId)}/tracks?limit=20&app_name=SpotifyByWesley`;

                                                                                                                                                                                                                                                                    const res = await fetch(url);
                                                                                                                                                                                                                                                                      if (!res.ok) return [];
                                                                                                                                                                                                                                                                        const json = await res.json();
                                                                                                                                                                                                                                                                          return (json.data || []).map((t) => normalizeTrack(t, host));
                                                                                                                                                                                                                                                                          }

                                                                                                                                                                                                                                                                          export const BROWSE_CATEGORIES = [
                                                                                                                                                                                                                                                                            { id: 'Pop', title: 'Pop', color: '#8d67ab', genre: 'Pop' },
                                                                                                                                                                                                                                                                              { id: 'Hip-Hop/Rap', title: 'Hip-Hop', color: '#ba5d07', genre: 'Hip-Hop/Rap' },
                                                                                                                                                                                                                                                                                { id: 'Electronic', title: 'Electronic', color: '#006450', genre: 'Electronic' },
                                                                                                                                                                                                                                                                                  { id: 'R&B/Soul', title: 'R&B', color: '#dc148c', genre: 'R&B/Soul' },
                                                                                                                                                                                                                                                                                    { id: 'Afrobeats', title: 'Afrobeats', color: '#1e3264', query: 'Afrobeats' },
                                                                                                                                                                                                                                                                                      { id: 'Rock', title: 'Rock', color: '#e8115b', genre: 'Rock' },
                                                                                                                                                                                                                                                                                        { id: 'Lo-Fi', title: 'Chill & Lo-Fi', color: '#477d95', query: 'lofi chill' },
                                                                                                                                                                                                                                                                                          { id: 'Latin', title: 'Latin', color: '#e13300', genre: 'Latin' }
                                                                                                                                                                                                                                                                                          ];
                                                                                                                                                                                                                                                                                          
]