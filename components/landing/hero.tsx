import Image from "next/image";
import Link from "next/link";

import heroLandscape from "@/public/landing/hero-landscape.jpg";

import { Navbar } from "./navbar";

/**
 * Landing hero: design/inspo/06's landscape, nav and copy, framed like the
 * Mathey hero (an inset card with a white margin around it, so the image
 * never touches the window edge).
 */
export function Hero() {
  return (
    <div className="bg-white p-2 sm:p-3">
      <section className="relative isolate flex h-[calc(100svh-16px)] min-h-[600px] flex-col items-center overflow-hidden rounded-[16px] text-[#16161d] sm:h-[calc(100svh-24px)] sm:min-h-[640px] sm:rounded-[22px]">
        <Image
          src={heroLandscape}
          alt=""
          fill
          priority
          placeholder="blur"
          sizes="100vw"
          quality={85}
          className="-z-10 object-cover object-[50%_58%]"
        />

        <Navbar />

        <div className="flex w-full flex-col items-center px-5 pt-[max(150px,17vh)] text-center sm:pt-[max(170px,19vh)]">
          <p className="flex h-[30px] items-center gap-[7px] rounded-full bg-white/75 px-[14px] text-[13px] font-medium tracking-[-0.01em] text-[#16161d]/80 shadow-[0_1px_2px_rgb(20_20_30/0.05)] backdrop-blur-sm">
            Built at HackEPS 2026
            <span aria-hidden="true" className="text-[12px]">🚀</span>
          </p>

          <h1 className="mt-[26px] text-[clamp(2.9rem,5.6vw,5.75rem)] leading-[1] font-[560] tracking-[-0.045em] text-balance">
            Code with clarity.
          </h1>

          <p className="mt-[20px] text-[clamp(16px,1.3vw,19px)] leading-[1.55] tracking-[-0.01em] text-[#16161d]/80 text-pretty sm:whitespace-nowrap">
            Practice Python with blocks and an AI that guides you.
            <br className="hidden sm:block" /> Your teacher sees how the class is doing, live.
          </p>

          <div className="mt-[40px] flex flex-wrap items-center justify-center gap-x-[32px] gap-y-4">
            <Link
              href="/student"
              className="flex h-[46px] items-center gap-[8px] rounded-full bg-white px-[22px] text-[15.5px] font-medium tracking-[-0.01em] shadow-[0_1px_1px_rgb(20_20_30/0.06),0_10px_24px_-8px_rgb(20_20_30/0.32)] transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-px hover:shadow-[0_1px_1px_rgb(20_20_30/0.06),0_14px_28px_-8px_rgb(20_20_30/0.36)]"
            >
              Join a class
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-[14px]">
                <path d="M2.5 8h10M8.5 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
            <Link
              href="/teacher"
              className="text-[15.5px] font-medium tracking-[-0.01em] transition-opacity duration-200 hover:opacity-65"
            >
              I&apos;m a teacher
            </Link>
          </div>
        </div>

        <div
          aria-hidden="true"
          className="absolute bottom-[28px] left-1/2 flex h-[38px] -translate-x-1/2 items-center gap-[9px] rounded-full border border-white/25 bg-[#16161d]/25 pl-[17px] pr-[14px] text-[11.5px] font-medium tracking-[0.32em] text-white/85 backdrop-blur-md"
        >
          SCROLL
          <svg viewBox="0 0 16 16" className="size-[12px]">
            <path d="M8 2.5v10M4 8.5l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </section>
    </div>
  );
}
