import { Roboto } from "next/font/google";

import { Hero } from "@/components/landing/hero";

// The landing hero copies design/inspo/06 exactly, including its Roboto.
const roboto = Roboto({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
});

export default function Home() {
  return (
    <main className={`${roboto.className} flex-1`}>
      <Hero />
    </main>
  );
}
