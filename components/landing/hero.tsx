import Image from "next/image";
import Link from "next/link";

import heroLandscape from "@/public/landing/hero-landscape.jpg";

import { Navbar } from "./navbar";

/**
 * Landing hero, a faithful copy of design/inspo/06 ("Havens Hero Page"):
 * full-bleed landscape, floating pill nav, badge, bold headline, two-line
 * subtitle, white pill CTA + text CTA, and the glass "SCROLL" pill.
 * Sizes are expressed against the 1440px reference (72px headline = 5vw).
 */
export function Hero() {
  return (
    <section className="relative isolate flex min-h-svh flex-col items-center overflow-hidden">
      <Image
        src={heroLandscape}
        alt=""
        fill
        priority
        placeholder="blur"
        sizes="100vw"
        className="-z-10 object-cover object-[50%_62%]"
      />

      <Navbar />

      <div className="flex w-full flex-col items-center px-4 pt-[max(150px,calc(20.8vw))] text-center text-black sm:pt-[max(180px,20.8vw)]">
        <p className="flex h-[34px] items-center gap-[10px] rounded-full bg-white px-[15px] text-[14px]">
          HackEPS 2026 · Reto JetBrains
          <span aria-hidden="true">🚀</span>
        </p>

        <h1 className="mt-[29px] text-[clamp(2.75rem,5vw,5.25rem)] leading-[1.05] font-bold tracking-[-0.005em] text-balance">
          Programa con calma.
        </h1>

        <p className="mt-[6px] text-[clamp(15px,1.18vw,18px)] leading-[1.65] text-pretty sm:whitespace-nowrap">
          Practica Python con bloques y una IA que te guía.
          <br />
          Tu profe ve en directo cómo va la clase.
        </p>

        <div className="mt-[50px] flex flex-wrap items-center justify-center gap-x-[36px] gap-y-4">
          <Link
            href="/student"
            className="flex h-[43px] items-center gap-2 rounded-full bg-white px-[16px] text-[clamp(16px,1.32vw,19px)] font-medium shadow-[0_4px_12px_-2px_rgb(0_0_0/0.28)] transition-transform duration-200 ease-out hover:-translate-y-px"
          >
            Entrar a clase
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-[14px]">
              <path d="M2 8h11M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
          <Link
            href="/teacher"
            className="text-[clamp(16px,1.32vw,19px)] font-medium [text-shadow:0_0_14px_rgb(255_255_255/0.75)] transition-opacity duration-200 hover:opacity-70"
          >
            Soy profe
          </Link>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="absolute bottom-[max(24px,4.9vw)] left-1/2 flex h-[44px] -translate-x-1/2 items-center gap-3 rounded-full border border-white/35 bg-black/20 px-[18px] text-[14px] tracking-[0.38em] text-white/75 backdrop-blur-[3px]"
      >
        SCROLL
        <svg viewBox="0 0 16 16" className="size-[14px]">
          <path d="M8 2v11M4 9l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    </section>
  );
}
