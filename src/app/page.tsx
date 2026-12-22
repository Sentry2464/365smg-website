import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { Pillars } from "@/components/Pillars";
import { Capabilities } from "@/components/Capabilities";
import { SearchDemo } from "@/components/SearchDemo";
import { HowItWorks } from "@/components/HowItWorks";
import { Security } from "@/components/Security";
import { Platform } from "@/components/Platform";
import { CTA } from "@/components/CTA";
import { Footer } from "@/components/Footer";

export default function Home() {
  return (
    <>
      <Nav />
      <main>
        <Hero />
        <Pillars />
        <Capabilities />
        <SearchDemo />
        <HowItWorks />
        <Security />
        <Platform />
        <CTA />
      </main>
      <Footer />
    </>
  );
}
