import Image from "next/image";

import { HeroJoin } from "@/components/landing/hero-join";
import heroLandscape from "@/public/landing/hero-landscape.jpg";

/**
 * Landing hero: design/inspo/06's landscape and copy, framed like the
 * Catalis hero (section padding 0.75rem, card radius 2rem / 1.5rem below
 * 992px). The fixed navbar's white notch sits on top of the card. The
 * "Join a class" CTA opens the join box in place (hero-join.tsx).
 */
export function Hero() {
  return (
    <div className="bg-white p-3">
      <section className="relative isolate flex h-[calc(100svh-1.5rem)] min-h-[43.5rem] flex-col items-center overflow-hidden rounded-[1.5rem] text-[#16161d] lg:min-h-[48.5rem] lg:rounded-[2rem]">
        <Image
          src={heroLandscape}
          alt=""
          fill
          preload
          placeholder="blur"
          sizes="100vw"
          className="-z-10 object-cover object-[50%_58%]"
        />

        <div className="flex w-full flex-col items-center px-5 pt-[max(150px,17vh)] text-center sm:pt-[max(170px,19vh)]">
          <p className="flex h-[30px] items-center gap-[7px] rounded-full bg-white/75 px-[14px] text-[13px] font-medium tracking-[-0.01em] text-[#16161d]/80 shadow-[0_1px_2px_rgb(20_20_30/0.05)] backdrop-blur-sm">
            Built at HackEPS 2026
            <span aria-hidden="true" className="text-[12px]">🚀</span>
          </p>

          <h1 className="mt-[26px] text-[clamp(2.9rem,5.6vw,5.75rem)] leading-[1] font-[560] tracking-[-0.045em] text-balance">
            Code with clarity
          </h1>

          <p className="mt-[20px] text-[clamp(16px,1.3vw,19px)] leading-[1.55] tracking-[-0.01em] text-[#16161d]/80 text-pretty sm:whitespace-nowrap">
            Practice Python with blocks and an AI that guides you.
            <br className="hidden sm:block" /> Your teacher sees how the class is doing, live.
          </p>

          <HeroJoin />
        </div>

        <a
          href="#how-it-works"
          aria-label="Scroll to How it works"
          className="group absolute bottom-[26px] left-1/2 -translate-x-1/2 rounded-full p-2 text-white/90 transition-colors duration-300 hover:text-white"
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="hero-scroll-arrow size-[26px] drop-shadow-[0_1px_6px_rgb(0_0_0/0.35)]"
          >
            <path d="M12 4v15M5.5 12.5 12 19l6.5-6.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      </section>
    </div>
  );
}
