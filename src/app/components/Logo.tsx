import Link from "next/link";
import React from "react";

type LogoProps = {
  size?: number; // target height in px
  className?: string;
  href?: string;
  withBackground?: boolean; // arka plan eklemek için
};

export default function Logo({ size = 64, className = "", href = "/login", withBackground = false }: LogoProps) {
  return (
    <Link href={href} aria-label="Moodify" className={`inline-flex items-center ${className}`}>
      <div className={`${withBackground ? 'bg-[#081c15] rounded-lg p-2' : ''}`}>
        <img 
          src="/image.jpg" 
          alt="Moodify Logo" 
          height={size}
          style={{ height: size + 'px', width: 'auto' }}
          className="block"
        />
      </div>
    </Link>
  );
}