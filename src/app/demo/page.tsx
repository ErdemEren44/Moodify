"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Msg = { id: number; role: "user" | "assistant"; text: string };
type ResultTrack = {
  id: string;
  title: string;
  artist: string;
  duration: string;
  cover: string;
  reason: string;
};

export default function DemoPage() {
  const [mode, setMode] = useState<"playlist" | "track">("track");
  const [messages, setMessages] = useState<Msg[]>([
    {
      id: 1,
      role: "assistant",
      text: "Hoş geldiniz! Ruh halinizi paylaşın, size özel öneriler alalım.",
    },
  ]);
  const [input, setInput] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [songHistory, setSongHistory] = useState<string[]>([]);
  const [thinking, setThinking] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [resultsOpen, setResultsOpen] = useState(false);
  const [panelAnim, setPanelAnim] = useState(false);
  const [results, setResults] = useState<ResultTrack[]>([]);

  const send = () => {
    const text = input.trim();
    if (!text) return;
    const id = Date.now();
    setShowResults(false);
    setResultsOpen(false);
    setPanelAnim(false);
    setMessages((prev) => [...prev, { id, role: "user", text }]);
    setInput("");
    setThinking(true);
    setTimeout(() => {
      const reply =
        mode === "track"
          ? "Bu şarkıyı deneyin: Green Pulse — Calm Energy"
          : "Sizin için 8 parçalık rahatlatıcı bir playlist hazırladım.";
      setThinking(false);
      setMessages((prev) => [
        ...prev,
        { id: id + 1, role: "assistant", text: reply },
      ]);
      setShowResults(true);
      if (mode === "track") {
        setResults([
          {
            id: "t1",
            title: "Coşkulu Grani",
            artist: "Fırat Müzik",
            duration: "3:20",
            cover: "/window.svg",
            reason:
              "Bu şarkıyı seçtik çünkü ruh halinizde 'mutlu' baskın; enerji yüksek, valans yüksek.",
          },
        ]);
      } else {
        setResults([
          {
            id: "p1",
            title: "Green Pulse",
            artist: "Calm Energy",
            duration: "3:12",
            cover: "/window.svg",
            reason: "Yüksek valans ve orta enerji; odak için ideal.",
          },
          {
            id: "p2",
            title: "Moon Drift",
            artist: "Nova",
            duration: "4:01",
            cover: "/window.svg",
            reason: "Düşük enerji, yüksek huzur; rahatlama modu için.",
          },
          {
            id: "p3",
            title: "Spark Tide",
            artist: "Aurelia",
            duration: "2:58",
            cover: "/window.svg",
            reason: "Orta enerji, neşeli tını; motivasyon artışı.",
          },
          {
            id: "p4",
            title: "Echo Bloom",
            artist: "Fields",
            duration: "3:45",
            cover: "/window.svg",
            reason: "Yüksek valans; pozitif ruh hali pekiştirme.",
          },
          {
            id: "p5",
            title: "Crystal Run",
            artist: "Lumen",
            duration: "3:30",
            cover: "/window.svg",
            reason: "Orta enerji; soft elektronik dokunuş.",
          },
        ]);
      }
      if (mode === "track") {
        setSongHistory((prev) => [...prev, "Green Pulse — Calm Energy"]);
      }
    }, 500);
  };

  const lastUserMsg = messages.filter((m) => m.role === "user").slice(-1)[0]?.text || "";

  useEffect(() => {
    if (resultsOpen) {
      const t = setTimeout(() => setPanelAnim(true), 0);
      return () => clearTimeout(t);
    } else {
      setPanelAnim(false);
    }
  }, [resultsOpen]);

  const shuffleResults = () => {
    setResults((prev) => [...prev].sort(() => Math.random() - 0.5));
  };
  const playAll = () => {
    console.log("Play all", results.map((r) => r.title));
  };

  return (
    <div className="min-h-[100svh] bg-[#0d1f17] text-white flex">
      {menuOpen && (
        <>
          <div
            onClick={() => setMenuOpen(false)}
            className="fixed inset-0 z-20 bg-black/40 backdrop-blur-sm"
          />
          <aside className="fixed left-0 top-0 z-30 h-[100svh] w-72 sm:w-80 border-r border-white/10 bg-[#0f241c]/95 backdrop-blur-md shadow-[0_12px_28px_rgba(0,0,0,0.5)] p-4">
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-semibold text-white/80">Menü</span>
              <button
                onClick={() => setMenuOpen(false)}
                className="h-8 w-8 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 transition flex items-center justify-center"
                aria-label="Kapat"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M6 6l12 12M18 6l-12 12"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div className="text-sm font-semibold text-white/80">
                Chat Geçmişi
                <span className="ml-2 text-xs text-white/50">{messages.length}</span>
              </div>
              <button
                onClick={() => setMessages([])}
                className="text-xs text-white/70 hover:text-white bg-white/[0.06] border border-white/10 rounded-md px-2 py-1"
              >
                Temizle
              </button>
            </div>
            <div className="mt-2 max-h-[64vh] overflow-y-auto space-y-2 pr-1">
              {messages.length === 0 ? (
                <div className="text-xs text-white/50">Henüz mesaj yok.</div>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className="group rounded-xl border border-white/10 bg-white/[0.06] hover:bg-white/[0.09] transition p-3 flex items-start gap-3"
                  >
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-white/20 to-white/5 flex items-center justify-center text-white/80">
                      {m.role === "user" ? (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                          <path d="M4 5h16v10H7l-3 3V5z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                          <path d="M12 3l2.5 5 5 .8-3.8 3.7.9 5.3L12 16.9 6.4 17.8l.9-5.3L3.5 8.8l5-.8L12 3z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </div>
                    <div className="flex-1">
                      <div className="mb-1">
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium ${m.role === "user" ? "bg-[#1DB954]/20 text-[#1DB954]" : "bg-white/10 text-white"}`}>
                          {m.role === "user" ? "Sen" : "Moodify"}
                        </span>
                      </div>
                      <div className="text-sm text-white/90">{m.text}</div>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition flex items-center gap-2">
                      <button
                        onClick={() => setInput(m.text)}
                        className="px-2 py-1 rounded-md bg-white/[0.08] border border-white/10 text-white/80 hover:text-white text-xs"
                      >
                        Yükle
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="mt-3 flex items-center justify-between">
              <div className="text-sm font-semibold text-white/80">
                Şarkı Geçmişi
                <span className="ml-2 text-xs text-white/50">{songHistory.length}</span>
              </div>
              <button
                onClick={() => setSongHistory([])}
                className="text-xs text-white/70 hover:text-white bg-white/[0.06] border border-white/10 rounded-md px-2 py-1"
              >
                Temizle
              </button>
            </div>
            <div className="mt-2 max-h-[64vh] overflow-y-auto space-y-2 pr-1">
              {songHistory.length === 0 ? (
                <div className="text-xs text-white/50">Henüz şarkı önerisi yok.</div>
              ) : (
                songHistory.map((s, i) => (
                  <div
                    key={i}
                    className="group rounded-xl border border-white/10 bg-white/[0.06] hover:bg-white/[0.09] transition p-3 flex items-center gap-3"
                  >
                    <div className="h-8 w-8 rounded-md bg-gradient-to-br from-[#1DB954]/30 to-[#1DB954]/10 flex items-center justify-center text-[#1DB954]">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <path d="M9 3v12.5A3.5 3.5 0 1 1 6 12.5V8h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <div className="mb-1">
                        <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-[#1DB954]/20 text-[#1DB954]">Öneri</span>
                      </div>
                      <div className="text-sm text-white/90">{s}</div>
                    </div>
                    <div className="opacity-0 group-hover:opacity-100 transition flex items-center gap-2">
                      <button
                        onClick={() => setMode("track") || setInput(s)}
                        className="px-2 py-1 rounded-md bg-white/[0.08] border border-white/10 text-white/80 hover:text-white text-xs"
                      >
                        Yükle
                      </button>
                      <button
                        onClick={() => navigator.clipboard?.writeText(s)}
                        className="px-2 py-1 rounded-md bg-white/[0.08] border border-white/10 text-white/80 hover:text-white text-xs"
                      >
                        Kopyala
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>
        </>
      )}

      <main
        className={`flex-1 flex flex-col ${menuOpen ? "pl-72 sm:pl-80" : ""} transition-[padding] duration-300`}
      >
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
                    <path
                      d="M4 7h16M4 12h16M4 17h16"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
                <img src="/moodify-wordmark.svg" alt="Moodify" className="h-6 w-auto ml-2" />
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/login"
                  className="h-9 px-3 rounded-xl border border-[#1DB954]/30 text-[#1DB954] bg-[#1DB954]/10 hover:bg-[#1DB954]/15 font-semibold transition"
                >
                  Çıkış
                </Link>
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
            {messages.map((m) => (
              <div key={m.id} className="mb-3">
                <div className={`max-w-[80%] ${m.role === "user" ? "ml-auto" : "mr-auto"}`}>
                  <div
                    className={`${
                      m.role === "user"
                        ? "bg-[#1DB954] text-black"
                        : "bg-white/10 text-white"
                    } rounded-2xl px-4 py-2 shadow`}
                  >
                    {m.text}
                  </div>
                </div>
              </div>
            ))}
            {!thinking && showResults && (
              <div className="mb-3">
                <div className="max-w-[80%] mr-auto">
                  <div className="rounded-2xl px-4 py-4 shadow bg-white/5 border border-white/10">
                    <div className="flex items-center gap-2 mb-2">
                      <div className="h-7 w-7 rounded-md bg-[#1DB954]/20 text-[#1DB954] flex items-center justify-center">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                          <path d="M9 3v12.5A3.5 3.5 0 1 1 6 12.5V8h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </div>
                      <div className="text-sm font-semibold">Moodify AI</div>
                    </div>
                    <div className="text-sm text-white/85 mb-3">
                      {mode === "track"
                        ? "Ruh haliniz için mükemmel bir şarkı hazırladım! Müzik zevkinize uygun seçimler yaptım."
                        : "Ruh haliniz için harika bir playlist hazırladım! Müzik zevkinize uygun parçalar seçtim."}
                    </div>
                    <button
                      onClick={() => setResultsOpen(true)}
                      aria-label="Sonuçları Gör"
                      className="group w-full h-11 sm:h-12 rounded-full bg-gradient-to-br from-[#1DB954] to-[#2BE67D] text-black font-semibold shadow-[0_4px_0_#14813d] hover:brightness-110 hover:shadow-[0_5px_0_#14813d] transition will-change-transform hover:-translate-y-[0.5px] focus:outline-none focus:ring-2 focus:ring-[#1DB954]/40 flex items-center justify-center gap-3"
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
            {thinking && (
              <div className="mb-3">
                <div className="max-w-[80%] mr-auto">
                  <div className="rounded-2xl px-4 py-3 shadow bg-white/10 text-white flex items-center gap-3">
                    <div className="h-8 w-8 rounded-md bg-[#1DB954]/20 text-[#1DB954] flex items-center justify-center">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                        <path d="M9 3v12.5A3.5 3.5 0 1 1 6 12.5V8h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-semibold">Moodify AI</div>
                      <div className="text-sm text-white/80">Düşünüyor…</div>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-[#1DB954] animate-pulse" />
                      <span className="h-2 w-2 rounded-full bg-[#1DB954]/80 animate-pulse" />
                      <span className="h-2 w-2 rounded-full bg-[#1DB954]/60 animate-pulse" />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="px-3 sm:px-4 sticky bottom-0 py-3 bg-[#0d1f17]/80 backdrop-blur-sm">
          <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-2xl p-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && send()}
              placeholder="Ruh halinizi anlatın…"
              className="flex-1 bg-transparent outline-none placeholder:text-white/50"
            />
            <button
              onClick={send}
              className="h-10 px-4 rounded-xl bg-[#1DB954] text-black font-semibold shadow-[0_2px_0_#14813d] hover:brightness-110"
            >
              Gönder
            </button>
          </div>
        </div>
      </main>
      {resultsOpen && (
        <div className={`fixed inset-0 z-40 flex flex-col bg-[#0d1f17] transition duration-300 ${panelAnim ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2"}`}>
          {/* Header */}
          <div className="sticky top-0 px-3 sm:px-4 py-3 bg-[#0d1f17]/90 backdrop-blur-md border-b border-white/10">
            <div className="max-w-[820px] mx-auto flex items-center justify-between">
              <button
                onClick={() => {
                  setPanelAnim(false);
                  setTimeout(() => setResultsOpen(false), 250);
                }}
                className="h-9 w-9 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition flex items-center justify-center"
                aria-label="Geri"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                  <path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
              <div className="text-white font-semibold text-lg">Şarkı Önerilerin</div>
              <button
                className="h-9 w-9 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 transition flex items-center justify-center"
                aria-label="Ekle"
              >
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
                <span className="block font-medium mb-1">"{lastUserMsg}" moduna göre</span>
              </div>

              {/* Summary card */}
              <div className="rounded-3xl bg-[#0f241c]/80 backdrop-blur-md border border-white/10 p-5 text-white shadow-[0_10px_30px_rgba(0,0,0,0.35)]">
                <div className="flex items-center justify-between">
                  <div className="text-lg sm:text-xl font-bold">{results.length} şarkı bulundu</div>
                  <span className="text-xs text-white/60">Moodify</span>
                </div>
                <p className="mt-2 text-white/85 text-sm">
                  Bu seçim, ruh halinizde 'mutlu' baskının etkisiyle yüksek enerji ve valans skorlarına dayanır.
                  Öne çıkan türler: pop, rock, electronic.
                </p>
              </div>

              {/* Track list */}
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

          {/* Footer actions */}
          <div className="sticky bottom-0 px-3 sm:px-4 py-3 bg-[#0d1f17]/90 backdrop-blur-md border-t border-white/10">
            <div className="max-w-[820px] mx-auto flex items-center gap-3">
              <button onClick={shuffleResults} className="flex-1 h-11 rounded-xl bg-white/10 text-white border border-white/10 hover:bg-white/15 transition flex items-center justify-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" className="text-white/80">
                  <path d="M4 4h5v5H4zM15 15h5v5h-5zM15 4h5v5h-5zM4 15h5v5H4z" stroke="currentColor" strokeWidth="2" />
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