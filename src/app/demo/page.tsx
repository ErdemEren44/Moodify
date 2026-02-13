"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import Logo from "@/app/components/Logo";
import { moodifyAPI, tokenStorage, MoodSuggestion } from "@/lib/api";

type Msg = { id: number; role: "user" | "assistant"; text: string; timestamp: string };
type SongItem = { title: string; artist: string; duration: string };
type ResultTrack = {
  id: string;
  title: string;
  artist: string;
  duration: string;
  cover: string;
  reason: string;
  spotifyUrl?: string;
  previewUrl?: string;
};

export default function DemoPage() {
  const [mode, setMode] = useState<"playlist" | "track">("track");
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 1,
      role: "assistant",
      text: "Hoş geldiniz! Ruh halinizi paylaşın, size özel öneriler alalım.",
      timestamp: "",
    },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [drawerAnim, setDrawerAnim] = useState(false);
  const [songHistory, setSongHistory] = useState<SongItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [panelAnim, setPanelAnim] = useState(false);
  const [results, setResults] = useState<ResultTrack[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [profileImage, setProfileImage] = useState<string | null>(null);
  // Remove fallback initials avatar state
  // const [profileInitial, setProfileInitial] = useState<string>("");

  // API Error state
  const [apiError, setApiError] = useState<string>("");

  const handleLogout = async () => {
    try {
      const token = tokenStorage.getAccessToken();
      if (token) {
        moodifyAPI.auth.setAccessToken(token);
        await moodifyAPI.auth.logout();
      }
    } catch (error) {
      console.error('Logout request failed:', error);
    } finally {
      // Clear local app session
      setIsAuthenticated(false);
      tokenStorage.clearTokens();

      // Proactively log out from Spotify account (clears Spotify web cookie)
      try {
        const url = 'https://accounts.spotify.com/en/logout';
        const popup = window.open(url, 'Spotify Logout', 'width=700,height=500,top=40,left=40');
        if (popup) {
          setTimeout(() => {
            try { popup.close(); } catch (_) {}
            window.location.href = '/login';
          }, 1500);
        } else {
          // Fallback: direct redirect to Spotify logout
          window.location.href = url;
        }
      } catch (_) {
        // As a final fallback, go to app login
        window.location.href = '/login';
      }
    }
  };

  const formatTime = () => {
    const now = new Date();
    return now.toLocaleTimeString("tr-TR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  useEffect(() => {
    const t = setTimeout(() => setDrawerAnim(menuOpen), 50);
    return () => clearTimeout(t);
  }, [menuOpen]);

  useEffect(() => {
    if (menuOpen) {
      const t = setTimeout(() => setDrawerAnim(true), 50);
      return () => clearTimeout(t);
    } else {
      setDrawerAnim(false);
    }
  }, [menuOpen]);

  const convertSpotifyTrackToResultTrack = (track: MoodSuggestion): ResultTrack => {
    return {
      id: track.id,
      title: track.name,
      artist: track.artists.map(a => a.name).join(', '),
      duration: "3:20", // Default duration since API doesn't provide it
      cover: track.album.images[0]?.url || '/placeholder-album.jpg',
      reason: 'AI tarafından önerildi',
      spotifyUrl: track.external_urls?.spotify,
      previewUrl: track.preview_url
    };
  };

  const send = async () => {
    if (!input.trim()) return;

    const userMsg: Msg = {
      id: Date.now(),
      role: "user",
      text: input,
      timestamp: formatTime(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setThinking(true);
    setShowResults(false);
    setApiError(""); // Clear any previous errors

    try {
      // Call the AI-powered suggestions API
      const response = await moodifyAPI.suggestions.getByMood(input, { limit: 6 });
      
      // Convert Spotify tracks to our ResultTrack format
      const convertedResults = response.tracks.map(convertSpotifyTrackToResultTrack);
      setResults(convertedResults);

      // Add songs to history
      const newSongs = convertedResults.map((track: ResultTrack) => ({
        title: track.title,
        artist: track.artist,
        duration: track.duration
      }));
      setSongHistory(prev => [...prev, ...newSongs]);

      setShowResults(true);
    } catch (error) {
      console.error('Error getting suggestions:', error);
      setApiError(error instanceof Error ? error.message : 'Şarkı önerileri alınırken bir hata oluştu. Lütfen tekrar deneyin.');
    } finally {
      setThinking(false);
    }
  };

  useEffect(() => {
    if (resultsOpen) {
      const t = setTimeout(() => setPanelAnim(true), 50);
      return () => clearTimeout(t);
    } else {
      setPanelAnim(false);
    }
  }, [resultsOpen]);

  const shuffleResults = () => {
    setResults([...results].sort(() => Math.random() - 0.5));
  };

  const playAll = () => {
    console.log("Playing all songs...");
  };

  const filteredMessages = messages.filter((m) =>
    m.text.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const filteredSongs = songHistory.filter((s) =>
    s.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  useEffect(() => {
    const initProfile = async () => {
      const hasToken = tokenStorage.initializeFromStorage();
      setIsAuthenticated(hasToken);

      // Access token yoksa veya süresi dolmuşsa refresh ile dene
      if (!hasToken) {
        const rt = tokenStorage.getRefreshToken();
        if (rt) {
          try {
            const refreshed = await moodifyAPI.auth.refreshToken(rt);
            tokenStorage.setTokens(refreshed.access_token, rt, refreshed.expires_in);
            setIsAuthenticated(true);
          } catch (e) {
            console.warn('Sayfa yenilemede otomatik token yenileme başarısız:', e);
          }
        }
      }

      // Eğer hâlâ access token yoksa çık
      if (!tokenStorage.getAccessToken()) return;

      // Fallback helper: Spotify’dan doğrudan profil fotoğrafını dene
      const fetchSpotifyImageFallback = async (current: string | null, userId?: string): Promise<string | null> => {
        if (current) return current;
        const token = tokenStorage.getAccessToken();
        if (!token) return null;
        try {
          const headers = { Authorization: `Bearer ${token}` } as Record<string, string>;
          // Önce /v1/me
          const meResp = await fetch('https://api.spotify.com/v1/me', { headers });
          if (meResp.ok) {
            const me = await meResp.json();
            let imgs = Array.isArray(me.images) ? me.images : [];
            // Eğer /me.images boşsa /users/{id} ile dene
            const uid = me.id || userId;
            if ((!imgs || imgs.length === 0) && uid) {
              const userResp = await fetch(`https://api.spotify.com/v1/users/${uid}`, { headers });
              if (userResp.ok) {
                const u = await userResp.json();
                imgs = Array.isArray(u.images) ? u.images : [];
              }
            }
            return (imgs && imgs[0]?.url) ? imgs[0].url : null;
          }
        } catch (e) {
          console.warn('Spotify profil fotoğrafı fallback başarısız:', e);
        }
        return null;
      };

      try {
        const profile = await moodifyAPI.auth.getProfile();
        const img = await fetchSpotifyImageFallback(profile.profileImage || null, profile.id);
        setProfileImage(img);
      } catch (err) {
        console.warn('Profil alınamadı:', err);
        const status = (err as any)?.status;
        const refreshToken = tokenStorage.getRefreshToken();
        if (status === 401 && refreshToken) {
          try {
            const refreshed = await moodifyAPI.auth.refreshToken(refreshToken);
            tokenStorage.setTokens(refreshed.access_token, refreshToken, refreshed.expires_in);
            const profile2 = await moodifyAPI.auth.getProfile();
            const img2 = await fetchSpotifyImageFallback(profile2.profileImage || null, profile2.id);
            setProfileImage(img2);
            setIsAuthenticated(true);
          } catch (refreshErr) {
            console.warn('Token yenileme başarısız:', refreshErr);
            // UI değişikliği yapmadan yalnızca logla; kullanıcı akışı bozulmasın
          }
        }
      }
    };

    initProfile();
  }, []);

  return (
    <div className="min-h-[100svh] bg-[#081c15] text-white flex">
      {menuOpen && (
        <>
          <div
            className="fixed inset-0 z-20 bg-black/40 backdrop-blur-sm lg:hidden"
          />
          <aside className={`lg:hidden fixed left-0 top-0 z-30 h-[100svh] w-72 sm:w-80 border-r border-white/10 bg-[#081c15]/95 backdrop-blur-md shadow-[0_12px_28px_rgba(0,0,0,0.5)] p-4 flex flex-col transform transition-transform duration-300 ${drawerAnim ? "translate-x-0" : "-translate-x-full"}`}>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-white/80">Menü</span>
            </div>

            <div className="relative mb-3">
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ara..."
                className="w-full h-9 rounded-lg bg-white/[0.06] border border-white/10 px-3 text-sm placeholder:text-white/50"
              />
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-white/70 hover:text-white"
              >
                Temizle
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-white/80">
                Chat Geçmişi
                <span className="ml-2 text-xs text-white/50">{filteredMessages.length}</span>
              </div>
              <button
                onClick={() => setMessages([])}
                className="text-xs text-white/70 hover:text-white bg-white/[0.06] border border-white/10 rounded-md px-2 py-1"
              >
                Temizle
              </button>
            </div>
            <div className="mt-2 max-h-[32vh] overflow-y-auto space-y-2 pr-1">
              {filteredMessages.length === 0 ? (
                <div className="text-xs text-white/50">Henüz mesaj yok.</div>
              ) : (
                filteredMessages.map((m) => (
                  <div key={m.id} className="rounded-xl border border-white/10 bg-white/[0.06] hover:bg-white/[0.09] transition p-3 flex items-center gap-3">
                    <div className="text-xs text-white/50 w-12 shrink-0">{m.timestamp}</div>
                    <div className="flex-1 min-w-0">
                      <div className="truncate text-sm text-white/85">{m.text}</div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-3 flex items-center justify-between">
              <div className="text-sm font-semibold text-white/80">
                Şarkı Geçmişi
                <span className="ml-2 text-xs text-white/50">{filteredSongs.length}</span>
              </div>
              <button
                onClick={() => setSongHistory([])}
                className="text-xs text-white/70 hover:text-white bg-white/[0.06] border border-white/10 rounded-md px-2 py-1"
              >
                Temizle
              </button>
            </div>
            <div className="mt-2 flex-1 overflow-y-auto space-y-2 pr-1">
              {filteredSongs.length === 0 ? (
                <div className="text-xs text-white/50">Henüz şarkı önerisi yok.</div>
              ) : (
                filteredSongs.map((s, idx) => (
                  <div
                    key={idx}
                    className="group rounded-xl border border-white/10 bg-white/[0.06] hover:bg-white/[0.09] transition p-3 flex items-center gap-3"
                  >
                    <div className="h-8 w-8 rounded-md bg-gradient-to-br from-[#1DB954]/30 to-[#1DB954]/10 flex items-center justify-center text-[#1DB954]">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <path d="M9 3v12.5A3.5 3.5 0 1 1 6 12.5V8h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-3">
                        <div className="truncate text-sm text-white">{s.title}</div>
                        <div className="text-white/70 text-xs whitespace-nowrap">{s.duration}</div>
                      </div>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition flex items-center gap-2">
                      <button
                        onClick={() => {
                          // Play song logic
                        }}
                        className="h-6 w-6 rounded-md bg-[#1DB954]/20 text-[#1DB954] hover:bg-[#1DB954]/30 transition flex items-center justify-center"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M8 5v14l11-7-11-7z" />
                        </svg>
                      </button>
                      <button
                        onClick={() => {
                          // Copy song logic
                        }}
                        className="h-6 w-6 rounded-md bg-white/10 text-white/70 hover:bg-white/20 transition flex items-center justify-center"
                      >
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                          <path d="M8 4v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7.242a2 2 0 0 0-.602-1.43L16.83 2.248A2 2 0 0 0 15.415 2H10a2 2 0 0 0-2 2z" stroke="currentColor" strokeWidth="2" />
                          <path d="M16 18v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2" stroke="currentColor" strokeWidth="2" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>
        </>
      )}

      <aside className={`${menuOpen ? "hidden" : "lg:block"} fixed left-0 top-0 z-10 h-[100svh] w-80 border-r border-white/10 bg-[#081c15]/95 backdrop-blur-md shadow-[0_12px_28px_rgba(0,0,0,0.5)] p-4 flex flex-col`}>
        <div className="relative mb-3">
          <input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Ara..."
            className="w-full h-9 rounded-lg bg-white/[0.06] border border-white/10 px-3 text-sm placeholder:text-white/50"
          />
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-white/70 hover:text-white"
          >
            Temizle
          </button>
        </div>

        <div className="flex items-center justify-between">
          <div className="text-sm font-semibold text-white/80">
            Chat Geçmişi
            <span className="ml-2 text-xs text-white/50">{filteredMessages.length}</span>
          </div>
          <button
            onClick={() => setMessages([])}
            className="text-xs text-white/70 hover:text-white bg-white/[0.06] border border-white/10 rounded-md px-2 py-1"
          >
            Temizle
          </button>
        </div>
        <div className="mt-2 max-h-[32vh] overflow-y-auto space-y-2 pr-1">
          {filteredMessages.length === 0 ? (
            <div className="text-xs text-white/50">Henüz mesaj yok.</div>
          ) : (
            filteredMessages.map((m) => (
              <div key={m.id} className="rounded-xl border border-white/10 bg-white/[0.06] hover:bg-white/[0.09] transition p-3 flex items-center gap-3">
                <div className="text-xs text-white/50 w-12 shrink-0">{m.timestamp}</div>
                <div className="flex-1 min-w-0">
                  <div className="truncate text-sm text-white/85">{m.text}</div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="mt-3 flex items-center justify-between">
          <div className="text-sm font-semibold text-white/80">
            Şarkı Geçmişi
            <span className="ml-2 text-xs text-white/50">{filteredSongs.length}</span>
          </div>
          <button
            onClick={() => setSongHistory([])}
            className="text-xs text-white/70 hover:text-white bg-white/[0.06] border border-white/10 rounded-md px-2 py-1"
          >
            Temizle
          </button>
        </div>
        <div className="mt-2 flex-1 overflow-y-auto space-y-2 pr-1">
          {filteredSongs.length === 0 ? (
            <div className="text-xs text-white/50">Henüz şarkı önerisi yok.</div>
          ) : (
            filteredSongs.map((s, idx) => (
              <div
                key={idx}
                className="group rounded-xl border border-white/10 bg-white/[0.06] hover:bg-white/[0.09] transition p-3 flex items-center gap-3"
              >
                <div className="h-8 w-8 rounded-md bg-gradient-to-br from-[#1DB954]/30 to-[#1DB954]/10 flex items-center justify-center text-[#1DB954]">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                    <path d="M9 3v12.5A3.5 3.5 0 1 1 6 12.5V8h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-col">
                    <div className="flex items-center justify-between gap-3">
                      <div className="truncate text-sm text-white">{s.title}</div>
                      <div className="text-white/70 text-xs whitespace-nowrap">{s.duration}</div>
                    </div>
                    <div className="truncate text-xs text-white/50">{s.artist}</div>
                  </div>
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition flex items-center gap-2">
                  <button
                    onClick={() => {
                      // Play song logic
                    }}
                    className="h-6 w-6 rounded-md bg-[#1DB954]/20 text-[#1DB954] hover:bg-[#1DB954]/30 transition flex items-center justify-center"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M8 5v14l11-7-11-7z" />
                    </svg>
                  </button>
                  <button
                    onClick={() => {
                      // Copy song logic
                    }}
                    className="h-6 w-6 rounded-md bg-white/10 text-white/70 hover:bg-white/20 transition flex items-center justify-center"
                  >
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none">
                      <path d="M8 4v12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7.242a2 2 0 0 0-.602-1.43L16.83 2.248A2 2 0 0 0 15.415 2H10a2 2 0 0 0-2 2z" stroke="currentColor" strokeWidth="2" />
                      <path d="M16 18v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h2" stroke="currentColor" strokeWidth="2" />
                    </svg>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </aside>

      <main className={`flex-1 flex flex-col ${menuOpen ? "lg:pl-0" : "lg:pl-80"}`}>
        <div className="sticky top-0 z-20 bg-gradient-to-b from-[#0d1f17] to-transparent">
          <div className="px-3 sm:px-4 pt-3">
            <div className="w-full flex items-center justify-between rounded-2xl border border-white/10 bg-[#0f241c]/70 backdrop-blur-md shadow-[0_8px_24px_rgba(0,0,0,0.35)] px-3 sm:px-4 h-12">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setMenuOpen((v) => !v)}
                  className="h-9 w-9 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition flex items-center justify-center"
                  aria-label="Menü"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  </svg>
                </button>
                <Logo size={24} withBackground={true} className="ml-1" />
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/"
                  className="h-9 w-9 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition flex items-center justify-center"
                  aria-label="Ana Sayfa"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M3 11l9-7 9 7v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2v-9z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </Link>
                <button
                  onClick={handleLogout}
                  className="h-9 w-9 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition flex items-center justify-center"
                  aria-label="Çıkış Yap"
                >
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <polyline points="16,17 21,12 16,7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    <line x1="21" y1="12" x2="9" y2="12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                {profileImage ? (
                  <img
                    src={profileImage}
                    alt="Spotify Profil"
                    className="h-9 w-9 rounded-full object-cover border border-white/10"
                  />
                ) : (
                  <div className="h-9 w-9 rounded-full bg-white/10 border border-white/10" />
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="px-3 sm:px-4 mt-2">
          <div className="flex gap-2">
            <button
              onClick={() => setMode("playlist")}
              className={`flex-1 h-10 rounded-lg border border-white/10 ${
                mode === "playlist" ? "bg-white/10" : "bg-transparent"
              }`}
            >
              Playlist
            </button>
            <button
              onClick={() => setMode("track")}
              className={`flex-1 h-10 rounded-lg border border-white/10 ${
                mode === "track" ? "bg-white/10" : "bg-transparent"
              }`}
            >
              Şarkı
            </button>
          </div>
        </div>

        <div className="flex-1 px-3 sm:px-4 mt-3">
          <div className="rounded-2xl bg-[#0f241c] border border-white/10 p-4 h-full overflow-y-auto">
            {/* API Error Banner */}
            {apiError && (
              <div className="mb-4 rounded-xl bg-red-500/10 border border-red-500/20 p-3 text-red-200">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                      <path d="M12 8v4m0 4h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <span className="text-sm font-semibold">API Hatası</span>
                  </div>
                  <button 
                    onClick={() => setApiError("")}
                    className="text-red-200/60 hover:text-red-200 text-xs"
                  >
                    ✕
                  </button>
                </div>
                <p className="text-xs text-red-200/80 mt-1">{apiError}</p>
              </div>
            )}

            {/* Show chat messages */}
            {messages.map((m, index) => (
              <div key={m.id} className={`mb-3 flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                <div className="flex items-end gap-2 max-w-[80%]">
                  {m.role !== "user" && (
                    <div className="h-6 w-6 rounded-full bg-[#081c15] border border-white/20 flex items-center justify-center overflow-hidden">
                      <img
                        src="/moodify-logo.svg"
                        alt="AI"
                        className="h-4 w-4"
                      />
                    </div>
                  )}
                  <div className="flex-1">
                    <div className={`text-[11px] text-white/50 mb-1 ${m.role === "user" ? "text-right" : "text-left"}`}>
                      {m.role === "user" ? "Sen" : "Moodify AI"} • {m.timestamp}
                    </div>
                    <div
                      className={`rounded-2xl px-4 py-3 shadow ${
                        m.role === "user" ? "bg-[#1DB954] text-black" : "bg-white/10 text-white"
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                  {m.role === "user" && (
                    profileImage ? (
                      <img
                        src={profileImage}
                        alt="Sen"
                        className="h-6 w-6 rounded-full object-cover border border-white/10"
                      />
                    ) : (
                      <div className="h-6 w-6 rounded-full bg-white/10 border border-white/10" />
                    )
                  )}
                </div>
              </div>
            ))}

            {/* Show AI suggestion card when results are ready */}
            {!thinking && showResults && (
              <div className="my-4 flex justify-center">
                <div className="relative w-full max-w-[520px]">
                  <div className="absolute inset-0 -z-10 flex items-center justify-center">
                    <div className="h-48 w-48 rounded-full bg-[#1DB954]/20 blur-3xl" />
                  </div>
                  <div className="rounded-3xl px-5 py-5 shadow-[0_12px_32px_rgba(29,185,84,0.25)] bg-[#081c15]/80 backdrop-blur-md border border-white/10">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="h-7 w-7 rounded-full bg-[#081c15] border border-[#1DB954]/30 flex items-center justify-center overflow-hidden">
                        <img
                          src="/moodify-logo.svg"
                          alt="AI"
                          className="h-5 w-5"
                        />
                      </div>
                      <div className="text-sm font-semibold">Moodify AI</div>
                      {isAuthenticated && (
                        <div className="ml-auto">
                          <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-green-500/20 text-green-300 text-xs">
                            <div className="h-1.5 w-1.5 rounded-full bg-green-400" />
                            Spotify Bağlı
                          </span>
                        </div>
                      )}
                    </div>
                    <div className="text-sm text-white/85 mb-3">
                      {mode === "track"
                        ? `Ruh halinize uygun ${results.length} şarkı buldum! Dinlemek için aşağıdaki butona tıklayın.`
                        : `Ruh halinize uygun bir playlist hazırladım! ${results.length} şarkı içeriyor.`}
                    </div>
                    <button
                      onClick={() => setResultsOpen(true)}
                      className="group w-full h-12 rounded-2xl bg-gradient-to-r from-[#1DB954] to-[#1ed760] text-black font-semibold shadow-[0_4px_0_#14813d] hover:shadow-[0_2px_0_#14813d] hover:translate-y-0.5 transition-all flex items-center justify-center gap-2"
                    >
                      <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-black/10 text-black/70 group-hover:text-black">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                          <path d="M8 5v14l11-7-11-7z" />
                        </svg>
                      </span>
                      <span>Sonuçları Gör</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Show thinking animation */}
            {thinking && (
              <div className="mb-3">
                <div className="max-w-[80%] mr-auto">
                  <div className="rounded-2xl px-4 py-3 shadow bg-white/10 text-white flex items-center gap-3">
                    <div className="h-8 w-8 rounded-full bg-[#081c15] border border-[#1DB954]/30 flex items-center justify-center overflow-hidden">
                      <img
                        src="/moodify-logo.svg"
                        alt="AI"
                        className="h-5 w-5"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-semibold">Moodify AI</div>
                      <div className="text-sm text-white/80">
                        Ruh halinizi analiz ediyorum ve şarkılar arıyorum...
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[#1DB954] animate-pulse" style={{animationDelay: '0ms'}} />
                      <span className="h-2 w-2 rounded-full bg-[#1DB954]/80 animate-pulse" style={{animationDelay: '150ms'}} />
                      <span className="h-2 w-2 rounded-full bg-[#1DB954]/60 animate-pulse" style={{animationDelay: '300ms'}} />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-3 sm:px-4 sticky bottom-0 py-3 bg-[#081c15]/80 backdrop-blur-sm">
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-2xl p-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ruh halinizi paylaşın..."
              className="flex-1 bg-transparent px-3 py-2 text-white placeholder:text-white/50 outline-none"
            />
            <button
              onClick={send}
              disabled={thinking || !input.trim()}
              className="h-10 w-10 rounded-xl bg-[#1DB954] text-black hover:bg-[#1ed760] disabled:bg-white/10 disabled:text-white/50 transition flex items-center justify-center"
            >
              {thinking ? (
                <div className="h-4 w-4 border-2 border-black/20 border-t-black/60 rounded-full animate-spin" />
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M8 5v14l11-7-11-7z" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </main>

      {resultsOpen && (
        <div className={`fixed inset-0 z-40 flex flex-col bg-[#081c15] transition duration-300 ${panelAnim ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`}>
          {/* Header */}
          <div className="sticky top-0 px-3 sm:px-4 py-3 bg-[#0d1f17]/90 backdrop-blur-md border-b border-white/10">
            <div className="max-w-[820px] mx-auto flex items-center justify-between">
              <button
                onClick={() => {
                  setPanelAnim(false);
                  setTimeout(() => setResultsOpen(false), 300);
                }}
                className="h-10 w-10 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition flex items-center justify-center"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <div className="text-white font-semibold text-lg">Şarkı Önerilerin</div>
              <button className="h-10 w-10 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition flex items-center justify-center">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto px-3 sm:px-4 py-4">
            <div className="max-w-[820px] mx-auto space-y-4">
              <div className="text-white/80 text-sm">
                <span className="block font-medium mb-1">Ruh halinize göre öneriler</span>
                <span className="text-white/60">AI tarafından özel olarak seçildi</span>
              </div>

              <div className="rounded-3xl bg-[#0f241c]/80 backdrop-blur-md border border-white/10 p-5 text-white shadow-[0_10px_30px_rgba(0,0,0,0.35)]">
                <div className="flex items-center justify-between">
                  <div className="text-lg sm:text-xl font-bold">{results.length} şarkı bulundu</div>
                  <span className="text-xs text-white/60">Moodify</span>
                </div>
                <p className="mt-2 text-white/85 text-sm">
                  Ruh halinize uygun şarkılar AI tarafından analiz edildi ve size özel olarak seçildi.
                </p>
              </div>

              {/* Songs List */}
              <div className="space-y-3">
                {results.map((t, idx) => (
                  <div key={idx} className="rounded-2xl bg-white/5 border border-white/10 p-3 hover:bg-white/7 transition">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-md bg-[#2BE67D]/20 text-[#1DB954] flex items-center justify-center font-semibold">{idx + 1}</div>
                      <img src={t.cover} alt="Albüm" className="h-12 w-12 rounded-md object-cover" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-3">
                          <div className="truncate">
                            <div className="text-white font-semibold">{t.title}</div>
                            <div className="text-white/70 text-sm">{t.artist}</div>
                          </div>
                          <div className="text-white/70 text-sm whitespace-nowrap">{t.duration}</div>
                        </div>
                        <div className="text-white/70 text-sm mt-1 truncate">{t.reason}</div>
                      </div>
                      <button className="group h-9 w-9 rounded-xl bg-[#1DB954]/20 text-[#1DB954] border border-[#1DB954]/30 hover:bg-[#1DB954]/25 transition flex items-center justify-center" aria-label="Oynat">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="group-hover:scale-110 transition">
                          <path d="M8 5v14l11-7-11-7z" />
                        </svg>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="sticky bottom-0 px-3 sm:px-4 py-3 bg-[#0d1f17]/90 backdrop-blur-md border-t border-white/10">
            <div className="max-w-[820px] mx-auto flex items-center gap-3">
              <button onClick={shuffleResults} className="flex-1 h-11 rounded-xl bg-white/10 text-white border border-white/10 hover:bg-white/15 transition flex items-center justify-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white/80">
                  <path d="M4 4h5v5H4zM15 15h5v5h-5zM15 4h5v5h-5zM4 15h5v5H4z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Karıştır
              </button>
              <button onClick={playAll} className="flex-1 h-11 rounded-xl bg-[#1DB954] text-black font-semibold shadow-[0_2px_0_#14813d] hover:brightness-110 transition flex items-center justify-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-black/70">
                  <path d="M8 5v14l11-7-11-7z" />
                </svg>
                Tümünü Çal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}