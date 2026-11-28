import Image from "next/image";
import Link from "next/link";

import { CodeyMark } from "@/components/brand/codey-mark";

import "./landing-sections.css";

/**
 * Footer: design and literal colours of design/inspo/05. A big rounded panel
 * on light grey paper, the top half filled with a hand-drawn cluster that
 * starts below a band of bare paper and settles in as it scrolls into view, then the grey wordmark, a big black headline, a short
 * subtitle and a black CTA. Below the panel, a minimal footer row.
 *
 * The cluster is footer-cluster.tsx rasterised once to
 * public/landing/footer-cluster.webp (design/textures/render-landing-textures.tsx):
 * as live SVG its filters cost seconds of paint per repaint.
 */

const LINKS = [
  { href: "#how-it-works", label: "How it works" },
  { href: "/teacher", label: "Teachers" },
  { href: "/student", label: "Students" },
];

export function LandingFooter() {
  return (
    <footer id="contact" className="scroll-mt-6 bg-white px-3 pt-[96px] pb-3 lg:pt-[128px]">
      <section
        aria-labelledby="footer-title"
        className="ls-paper relative overflow-hidden rounded-[1.5rem] lg:rounded-[2rem]"
      >
        {/* object-bottom + cover = the SVG's xMidYMax slice. The artwork starts
            with a band of bare paper and whole shapes; ls-footer-cluster lets
            them settle into place as the panel scrolls in. */}
        <div className="ls-footer-cluster relative aspect-[1200/632] min-h-[340px] w-full">
          <Image
            src="/landing/footer-cluster.webp"
            alt=""
            fill
            unoptimized
            sizes="100vw"
            className="pointer-events-none object-cover object-bottom"
          />
        </div>

        <div className="relative px-5 pt-[48px] pb-[64px] text-center sm:pt-[64px] lg:pt-[72px] lg:pb-[80px]">
          <p className="text-[clamp(2.25rem,4.4vw,3.6rem)] leading-[1] font-semibold tracking-[-0.04em] text-[#90908E]">
            Codey
          </p>
          <h2
            id="footer-title"
            className="mt-[6px] text-[clamp(2.25rem,4.9vw,4rem)] leading-[1.04] font-semibold tracking-[-0.045em] text-balance text-[#0B0B09]"
          >
            Practice Python as a class
          </h2>
          <p className="mx-auto mt-[22px] max-w-[33rem] text-[clamp(16px,1.3vw,18.5px)] leading-[1.5] tracking-[-0.01em] text-[#676765] text-pretty">
            Build with blocks, explain line by line and get hints that never give the answer away. Your teacher
            sees the class live and decides what comes next.
          </p>
          <Link
            href="/student"
            className="mt-[34px] inline-flex h-[56px] items-center rounded-[14px] bg-[#0B0B0B] px-[26px] text-[17px] font-medium tracking-[-0.01em] text-white shadow-[0_10px_24px_-12px_rgb(11_11_11/0.55)] transition-[transform,box-shadow] duration-200 ease-out hover:-translate-y-px hover:shadow-[0_14px_28px_-12px_rgb(11_11_11/0.6)] active:translate-y-0"
          >
            Join a class
          </Link>
        </div>
      </section>

      <div className="mx-auto flex max-w-[1200px] flex-col gap-[18px] px-3 pt-[26px] pb-[18px] sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <p className="flex items-center gap-[10px] text-[13.5px] text-ink-soft">
          <CodeyMark className="h-[18px] w-auto shrink-0 text-ink" />
          <span>
            <span className="sr-only">Codey. </span>Built at HackEPS 2026 · JetBrains challenge
          </span>
        </p>
        <nav aria-label="Footer">
          <ul className="flex flex-wrap gap-x-[24px] gap-y-[8px] text-[13.5px] font-medium text-ink">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="rounded-[4px] opacity-75 transition-opacity duration-200 hover:opacity-100">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
