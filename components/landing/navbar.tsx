import Link from "next/link";

import { CodeyMark } from "@/components/brand/codey-mark";

const LINKS = [
  { href: "/", label: "Inicio" },
  { href: "#como-funciona", label: "Cómo funciona" },
  { href: "/teacher", label: "Profes" },
  { href: "/student", label: "Alumnos" },
  { href: "#contacto", label: "Contacto" },
] as const;

/**
 * Floating pill navbar (design/inspo/06). Proportions measured on the
 * 1440px reference: 930×70 pill, 42px from the top, black "Entrar" pill.
 */
export function Navbar() {
  return (
    <header className="absolute inset-x-0 top-[max(16px,2.9vw)] z-20 flex justify-center px-4">
      <nav
        aria-label="Principal"
        className="flex h-[58px] w-full max-w-[930px] items-center justify-between rounded-full bg-white pl-5 pr-2 shadow-[0_1px_2px_rgb(0_0_0/0.04)] sm:h-[70px] sm:pl-[44px] sm:pr-[25px]"
      >
        <Link href="/" className="flex items-center gap-[14px]" aria-label="Codey, inicio">
          <CodeyMark className="size-[30px] sm:size-[34px]" />
          <span className="text-[20px] font-bold tracking-[0.01em] text-black sm:text-[24px]">CODEY</span>
        </Link>

        <ul className="hidden items-center gap-[clamp(20px,2.6vw,38px)] lg:flex">
          {LINKS.map((link) => (
            <li key={link.label}>
              <Link
                href={link.href}
                className="text-[19px] text-black transition-opacity duration-200 hover:opacity-60"
              >
                {link.label}
              </Link>
            </li>
          ))}
        </ul>

        <Link
          href="/student"
          className="flex h-[44px] items-center rounded-full bg-black px-[22px] text-[17px] text-white transition-colors duration-200 hover:bg-neutral-800 sm:h-[50px] sm:text-[19px]"
        >
          Entrar
        </Link>
      </nav>
    </header>
  );
}
