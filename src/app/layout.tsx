import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Moodify - Ruh Halinizi Müziğe Dönüştürün",
  description: "AI destekli kişiselleştirilmiş Spotify müzik önerileri",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`antialiased`}>
        {children}
      </body>
    </html>
  );
}
