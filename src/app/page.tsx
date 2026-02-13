"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import Logo from "@/app/components/Logo";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // 2 saniye sonra login sayfasına yönlendir
    const timer = setTimeout(() => {
      router.push("/login");
    }, 2000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="min-h-screen bg-[#081c15] flex items-center justify-center">
      <div className="text-center">
        {/* Küçük logo */}
        <div className="mb-4 animate-pulse">
          <Logo size={48} withBackground={true} className="mx-auto" href="/" />
        </div>
        
        {/* Hoş geldin mesajı */}
        <h1 className="text-2xl font-bold text-white mb-2">Moodify</h1>
        <p className="text-white/70 text-sm">Ruh halinizi müziğe dönüştürün</p>
        
        {/* Yükleniyor animasyonu */}
        <div className="mt-6 flex justify-center">
          <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white/50"></div>
        </div>
      </div>
    </div>
  );
}
