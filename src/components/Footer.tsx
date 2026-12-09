import { useEffect, useState, type MouseEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCms, useSite } from "@/admin/store";
import { useApp } from "@/lib/app-context";
import { safeHref } from "@/lib/safe-url";
import { LiveClock } from "./LiveClock";
import { CopyEmailButton } from "./Toast";
import { DrawLineText } from "@/components/ui/draw-line-text";

/** Giant name using GSAP DrawLineText SVG stroke animation */
function GiantName() {
  const { content } = useCms();
  const site = content.site;
  const footerScale = content.design.fontSizeGiantFooter ?? 1.0;
  const footerFont = content.design.fontGiantFooterFamily || content.design.fontHeading;
  const textToDisplay = (site.giantFooterText || site.name).toUpperCase();

  const [fontSize, setFontSize] = useState(80);

  useEffect(() => {
    const updateSize = () => {
      const w = window.innerWidth;
      let base = 100;
      if (w < 480) base = 32;
      else if (w < 768) base = 52;
      else if (w < 1024) base = 76;
      setFontSize(Math.round(base * footerScale));
    };
    updateSize();
    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, [footerScale]);

  return (
    <div className="relative mt-12 overflow-visible md:mt-20 py-4 flex justify-center items-center w-full min-h-[100px]">
      <DrawLineText
        key={fontSize}
        text={textToDisplay}
        color="#1F3BFF"
        fontSize={fontSize}
        strokeWidth={fontSize > 60 ? 2 : 1.5}
        letterSpacing={fontSize > 60 ? 5 : 2}
        wordSpacing={fontSize > 60 ? 22 : 10}
        afterFill={true}
        oneByOne={true}
        className="display font-black tracking-[-0.04em] uppercase"
        style={{
          fontFamily: footerFont ? `'${footerFont}', sans-serif` : undefined,
        }}
      />
    </div>
  );
}

export function Footer() {
  const site = useSite();
  const { scrollTo } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const isHome = location.pathname === "/";

  const goTo = (id: string) => (e: MouseEvent) => {
    e.preventDefault();
    if (isHome) scrollTo(`#${id}`, { offset: -8 });
    else navigate("/", { state: { scrollTo: id } });
  };

  return (
    <footer className="gutter pb-6 pt-14 md:pt-20">
      <div className="mx-auto grid max-w-[1400px] grid-cols-2 gap-y-10 md:grid-cols-12">
        <div className="col-span-2 md:col-span-5 flex flex-col items-start gap-2">
          <Link to="/" className="inline-block" data-cursor="link">
            <span className="block text-[15px] font-medium tracking-[-0.02em]">{site.name}</span>
            <span className="block text-[15px] text-muted">{site.role}</span>
          </Link>
          <CopyEmailButton email={site.email} label="Copiar Email" showAddress />
        </div>

        <div className="md:col-span-3">
          <span className="eyebrow block text-muted">{site.ui.location}</span>
          <span className="mt-3 block text-[15px]">{site.route}</span>
          <LiveClock className="eyebrow mt-2 block text-muted" />
        </div>

        <nav aria-label="Rodapé" className="md:col-span-2">
          <span className="eyebrow block text-muted">{site.ui.menu}</span>
          <ul className="mt-3 flex flex-col gap-1">
            {site.nav.map((item) => (
              <li key={item.id}>
                <a
                  href={`/#${item.id}`}
                  onClick={goTo(item.id)}
                  className="u-line inline-block py-1 text-[15px]"
                  data-cursor="link"
                >
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="col-span-2 md:col-span-2">
          <span className="eyebrow block text-muted">{site.ui.elsewhere}</span>
          <ul className="mt-3 flex flex-col gap-1">
            {site.socials.map((s) => (
              <li key={s.label}>
                <a
                  href={safeHref(s.href)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="u-line inline-block py-1 text-[15px]"
                  data-cursor="link"
                >
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mx-auto max-w-[1400px]">
        <GiantName />
        <div className="mt-6 flex flex-col gap-3 border-t hairline pt-5 text-muted sm:flex-row sm:items-center sm:justify-between">
          <span className="eyebrow">© {new Date().getFullYear()} {site.name}</span>
          <div className="flex items-center gap-5">
            <Link to="/privacy" className="eyebrow u-line">Privacidade</Link>
            <span className="eyebrow hidden md:inline">{site.coordinates}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
