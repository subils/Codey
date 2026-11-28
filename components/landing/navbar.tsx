import Link from "next/link";

import { CodeyLogo } from "@/components/brand/codey-mark";

const LINKS = [
  { href: "/", label: "Home", current: true },
  { href: "#how-it-works", label: "How it works" },
  { href: "/teacher", label: "Teachers" },
  { href: "/student", label: "Students" },
  { href: "#contact", label: "Contact" },
] as const;

/**
 * Floating pill navbar (design/inspo/06), sized like the Mathey navbar:
 * 54px tall, 15px medium links, dark "Log in" pill on the right.
 */
export function Navbar() {
  return (
    <header className="absolute inset-x-0 top-[18px] z-20 flex justify-center px-4 sm:top-[22px]">
      <nav
        aria-label="Main"
        className="flex h-[52px] w-full max-w-[820px] items-center justify-between rounded-full bg-white/90 pl-[20px] pr-[7px] shadow-[0_1px_2px_rgb(20_20_30/0.06),0_10px_30px_-14px_rgb(20_20_30/0.25)] ring-1 ring-black/[0.04] backdrop-blur-xl sm:h-[56px] sm:pl-[24px] sm:pr-[8px]"
      >
        <Link href="/" aria-label="Codey home" className="text-[#16161d]">
          <CodeyLogo />
        </Link>

        <ul className="hidden items-center gap-[28px] md:flex">
          {LINKS.map((link) => (
            <li key={link.label}>
              <Link
                href={link.href}
                aria-current={"current" in link ? "page" : undefined}
                className="text-[15px] font-medium tracking-[-0.01em] text-[#16161d]/60 transition-colors duration-200 hover:text-[#16161d] aria-[current=page]:text-[#16161d]"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <Link
          href="/student"
          className="flex h-[38px] items-center rounded-full bg-[#16161d] px-[18px] text-[14.5px] font-medium tracking-[-0.01em] text-white transition-colors duration-200 hover:bg-[#2a2a33] sm:h-[40px] sm:px-[20px]"
        >
          Log in
        </Link>
      </nav>
    </header>
  );
}
