import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { LandingFooter } from "@/components/landing/landing-footer";
import { Navbar } from "@/components/landing/navbar";
import { TeacherDecides } from "@/components/landing/teacher-decides";
import { Topics } from "@/components/landing/topics";

export default function Home() {
  return (
    <>
      <Navbar />
      <main className="flex-1 bg-white">
        <Hero />
        <HowItWorks />
        <Topics />
        <TeacherDecides />
      </main>
      <LandingFooter />
    </>
  );
}
