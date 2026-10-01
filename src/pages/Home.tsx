import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Footer } from "@/components/Footer";
import { useApp } from "@/lib/app-context";
import { About } from "@/sections/About";
import { Contact } from "@/sections/Contact";
import { Hero } from "@/sections/Hero";
import { Intro } from "@/sections/Intro";
import { Philosophy } from "@/sections/Philosophy";
import { Pricing } from "@/sections/Pricing";
import { Process } from "@/sections/Process";
import { Skills } from "@/sections/Skills";
import { Testimonials } from "@/sections/Testimonials";
import { Work } from "@/sections/Work";

export function Home() {
  const location = useLocation();
  const navigate = useNavigate();
  const { scrollTo } = useApp();

  /* Arriving from another route with a section target (e.g. nav "About") */
  useEffect(() => {
    const id = (location.state as { scrollTo?: string } | null)?.scrollTo;
    if (!id) return;
    const t = window.setTimeout(() => {
      scrollTo(`#${id}`, { offset: -8 });
      navigate(location.pathname, { replace: true, state: null });
    }, 420);
    return () => window.clearTimeout(t);
  }, [location.state, location.pathname, navigate, scrollTo]);

  return (
    <>
      <main id="main">
        <Hero />
        <Intro />
        <Work />
        <About />
        <Testimonials />
        <Philosophy />
        <Process />
        <Skills />
        <Pricing />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
