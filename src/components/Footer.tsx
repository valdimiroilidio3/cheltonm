import { type MouseEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useCms, useSite } from "@/admin/store";
import { useApp } from "@/lib/app-context";
import { LiveClock } from "./LiveClock";
import { CopyEmailButton } from "./Toast";

import { TextScanner } from "@/components/ui/animated-text-10";

/** Giant name using TextScanner laser animation with universal mobile compatibility */
function GiantName() {
  const { content } = useCms();
  const site = content.site;
  const footerScale = content.design.fontSizeGiantFooter ?? 1.0;
  const footerFont = content.design.fontGiantFooterFamily || content.design.fontHeading;
  const textToDisplay = (site.giantFooterText || site.name).toUpperCase();

  return (
    <div className="relative mt-16 overflow-hidden md:mt-24 py-6 flex justify-center items-center w-full">
      <div
        style={{
          fontSize: `calc(clamp(32px, 9vw, 168px) * ${footerScale})`,
          fontFamily: footerFont ? `'${footerFont}', sans-serif` : undefined,
        }}
        className="display flex select-none justify-center items-center leading-[0.85] tracking-[-0.06em] w-full text-center overflow-visible"
      >
        <TextScanner
          text={textToDisplay}
          className="w-full text-center display font-black tracking-[-0.04em] uppercase"
          inkColor="#1F3BFF"
          accentColor="#0066FF"
          duration={2.4}
        />
      </div>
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
                  href={s.href}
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
