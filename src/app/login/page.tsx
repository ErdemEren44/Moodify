"use client";

import Link from "next/link";
import Logo from "@/app/components/Logo";
// Wordmark geri yüklendi: SVG/PNG fallback mantığı

export default function LoginPage() {
  return (
    <div
      className="min-h-screen flex items-center justify-center bg-[#081c15]"
      style={{
        backgroundImage:
          "radial-gradient(800px 400px at 50% 0%, rgba(32, 84, 55, 0.35), transparent 60%), radial-gradient(600px 300px at 85% 80%, rgba(32, 84, 55, 0.25), transparent 60%)",
      }}
    >
      <div className="w-full max-w-md px-6 pt-8 pb-10 text-center">
        <div className="mb-4 select-none">
          <Logo size={64} withBackground={true} className="mx-auto drop-shadow-[0_4px_12px_rgba(0,0,0,0.35)]" href="/login" />
        </div>
        <p className="mt-2 text-white/70">Ruh halinizi müziğe dönüştürün</p>

        <h1 className="mt-3 text-3xl sm:text-4xl font-extrabold text-white">Hoş Geldiniz!</h1>
        <p className="mt-2 text-white/70">
          Spotify hesabınızla giriş yaparak kişiselleştirilmiş müzik deneyiminizi başlatın
        </p>

        <div className="mt-6 space-y-3 text-left max-w-sm mx-auto">
          <div className="flex items-center gap-3 text-white">
            <span className="h-9 w-9 rounded-full bg-[#1DB954]/15 text-[#1DB954] flex items-center justify-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M12 3l2.5 5 5 .8-3.8 3.7.9 5.3L12 16.9 6.4 17.8l.9-5.3L3.5 8.8l5-.8L12 3z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>AI destekli müzik önerileri</span>
          </div>
          <div className="flex items-center gap-3 text-white">
            <span className="h-9 w-9 rounded-full bg-[#1DB954]/15 text-[#1DB954] flex items-center justify-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M12 21s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>Kişiselleştirilmiş playlistler</span>
          </div>
          <div className="flex items-center gap-3 text-white">
            <span className="h-9 w-9 rounded-full bg-[#1DB954]/15 text-[#1DB954] flex items-center justify-center">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M13 3L4 14h7l-1 7 9-11h-7l1-7z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span>Anında müzik keşfi</span>
          </div>
        </div>

        <div className="mt-8 space-y-3">
          <Link
            href="/auth/spotify"
            className="block rounded-full h-12 sm:h-14 px-5 font-semibold bg-[#1DB954] text-black shadow-[0_2px_0_#14813d] hover:brightness-110 transition flex items-center justify-center gap-3"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/10" aria-hidden>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm3.9 12.7a.7.7 0 0 1-.9.5c-2.4-1.5-5.5-1.8-9.1-.9a.7.7 0 1 1-.3-1.4c4-.9 7.5-.6 10.2 1.1a.7.7 0 0 1 .1 1.1zm1.3-2.8a.9.9 0 0 1-1.2.7c-2.8-1.7-7-2.2-10.2-1.1a.9.9 0 1 1-.6-1.7c3.7-1.3 8.4-.8 11.6 1.2.5.3.6.9.4 1.4zM18.5 9a1 1 0 0 1-1.3.8c-3.3-1.9-8.3-2.1-11.3-1.2a1 1 0 1 1-.6-2c3.4-1 9-1 13.1 1.3.6.3.9 1 .7 1.6z" />
              </svg>
            </span>
            <span>Spotify ile Giriş Yap</span>
          </Link>
          <Link
            href="/demo"
            className="block rounded-full h-12 sm:h-14 px-5 font-semibold border-2 border-[#1DB954] text-[#1DB954] bg-transparent hover:bg-[#1DB954]/10 transition flex items-center justify-center"
          >
            Devam Et
          </Link>
        </div>

        <p className="mt-8 text-xs text-white/50">
          Giriş yaparak <a href="#" className="underline">Kullanım Şartları</a> ve
          <a href="#" className="underline ml-1">Gizlilik Politikası</a>&apos;nı kabul etmiş olursunuz
        </p>
      </div>
    </div>
  );
}