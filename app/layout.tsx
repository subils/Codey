import type { Metadata } from "next";
import { Figtree, JetBrains_Mono } from "next/font/google";
import { SmoothScroll } from "@/components/smooth-scroll";

import "./globals.css";

// Figtree for every page (landing and app). JetBrains Mono only for Python code.
const figtree = Figtree({
  variable: "--font-figtree",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Codey · Learn to code in class",
  description: "Practice Python with blocks and an AI that guides you, while your teacher sees how the class is doing, live.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${figtree.variable} ${jetbrainsMono.variable} h-full`}>
      <body className="min-h-full flex flex-col">
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
