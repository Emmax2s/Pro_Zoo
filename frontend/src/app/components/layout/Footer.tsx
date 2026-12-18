import { ArrowUp, ExternalLink, MapPin } from "lucide-react";
import { Link } from "react-router";
import { useTranslation } from "react-i18next";
import logoChiapasGob from "../../../assets/logo-chiapas-gob.png";

export function Footer() {
  const { t } = useTranslation();

  return (
    <>
      <footer className="bg-[#202427] text-[#e2e8e4]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 border-b border-[#516059] pb-6 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-5">
              <div>
                <Link to="/" className="text-3xl font-extrabold tracking-tight text-white">ZooMAT</Link>
                <p className="mt-1 text-xs text-[#c1cbc5]">Zoológico Regional Miguel Álvarez del Toro</p>
                <p className="text-xs text-[#c1cbc5]">Tuxtla Gutiérrez, Chiapas</p>
              </div>
              <span className="hidden h-12 border-l border-[#516059] sm:block" aria-hidden="true" />
              <a href="https://www.chiapas.gob.mx" target="_blank" rel="noopener noreferrer" aria-label="Gobierno de Chiapas">
                <img src={logoChiapasGob} alt="Gobierno de Chiapas" className="h-12 w-auto object-contain" />
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs">
              <Link to="/visita" className="inline-flex items-center gap-1.5 hover:text-white">
                {t("footer.visitZoo")}
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
              <Link to="/mapa" className="inline-flex items-center gap-1.5 hover:text-white">
                <MapPin className="h-3.5 w-3.5" />
                {t("nav.map")}
              </Link>
              <button type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="inline-flex items-center gap-1.5 hover:text-white">
                {t("footer.backToTop")}
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-4 text-[11px] text-[#c1cbc5] sm:flex-row sm:items-center sm:justify-between">
            <p>{t("footer.rights")} © {new Date().getFullYear()} ZooMAT</p>
            <p>{t("footer.demoVersion")}</p>
          </div>
        </div>
      </footer>

    </>
  );
}
