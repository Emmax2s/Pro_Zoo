import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { ArrowUpRight, ChevronDown, Menu, X } from "lucide-react";
import {
  InstitutionalDocument,
  loadStoredDocuments,
} from "../../services/documentStore";
import { DocumentModal } from "../ui/DocumentModal";
import logoChiapasGob from "../../../assets/logo-chiapas-gob.png";
import logoCoordinacionZoomat from "../../../assets/logo-coordinacion-zoomat.png";

export function Navigation() {
  const { t } = useTranslation();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [transparencyOpen, setTransparencyOpen] = useState(false);
  const [documents, setDocuments] = useState<InstitutionalDocument[]>(loadStoredDocuments());
  const [selectedDoc, setSelectedDoc] = useState<InstitutionalDocument | null>(null);

  useEffect(() => {
    const handleUpdate = () => setDocuments(loadStoredDocuments());
    window.addEventListener("zoomat-documents-changed", handleUpdate);
    window.addEventListener("storage", handleUpdate);
    return () => {
      window.removeEventListener("zoomat-documents-changed", handleUpdate);
      window.removeEventListener("storage", handleUpdate);
    };
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setTransparencyOpen(false);
  }, [location.pathname]);

  const openDocument = (id: string, category = "transparencia", title = id) => {
    const document = documents.find((item) => item.id === id);
    setSelectedDoc(document ?? {
      id,
      category,
      title,
      description: "Documento oficial del Gobierno de Chiapas.",
    });
    setTransparencyOpen(false);
    setMobileMenuOpen(false);
  };

  const transparencyDocs = documents.filter((item) => item.category === "transparencia");
  const primaryLinks = [
    { to: "/", label: t("nav.home"), active: location.pathname === "/" },
    { to: "/nosotros", label: t("nav.about"), active: location.pathname.startsWith("/nosotros") || location.pathname.startsWith("/quienes-somos") },
    { to: "/comite-de-etica", label: t("nav.ethics"), active: location.pathname.startsWith("/comite-de-etica") },
    { to: "/contacto", label: t("nav.contact"), active: location.pathname.startsWith("/contacto") },
  ];
  const secondaryLinks = [
    { to: "/especies", label: t("nav.animals") },
    { to: "/mapa", label: t("nav.map") },
    { to: "/visita", label: t("nav.visit") },
  ];

  return (
    <>
      <header className="institutional-header sticky top-0 z-50 bg-white font-sans">
        <div className="bg-[#202427] text-white">
          <div className="mx-auto flex h-10 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <a
              href="https://www.chiapas.gob.mx"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center"
            >
              <img src={logoChiapasGob} alt="Chiapas.gob.mx" className="h-6 w-auto object-contain" />
            </a>
            <div className="flex items-center gap-3 text-[11px] tracking-wide sm:gap-6 sm:text-xs">
              <a href="https://www.chiapas.gob.mx/tramites" target="_blank" rel="noopener noreferrer" className="hidden text-white/85 transition-colors hover:text-white sm:inline">
                {t("nav.procedures")}
              </a>
              <a href="https://www.chiapas.gob.mx/gobierno" target="_blank" rel="noopener noreferrer" className="hidden text-white/85 transition-colors hover:text-white sm:inline">
                {t("nav.government")}
              </a>
              <a href="https://www.chiapas.gob.mx/participa" target="_blank" rel="noopener noreferrer" className="hidden text-white/85 transition-colors hover:text-white md:inline">
                {t("nav.participate")}
              </a>
            </div>
          </div>
        </div>

        <div className="border-b border-[#dedfd5] bg-white">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:h-20 sm:px-6 lg:px-8">
            <Link to="/" className="flex min-w-0 items-center">
              <img
                src={logoCoordinacionZoomat}
                alt={t("nav.coordinationAlt")}
                className="h-12 w-auto max-w-[190px] object-contain object-left sm:h-[60px] sm:max-w-[242px]"
              />
            </Link>

            <nav aria-label="Navegación principal" className="hidden min-w-0 flex-1 items-center justify-center gap-2 lg:flex xl:gap-4">
              {primaryLinks.slice(0, 3).map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  aria-current={link.active ? "page" : undefined}
                  className={`whitespace-nowrap text-xs font-semibold transition-colors hover:text-[#285943] xl:text-sm ${
                    link.active ? "text-[#202427] underline decoration-[#285943] decoration-2 underline-offset-8" : "text-[#202427]"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setTransparencyOpen((open) => !open)}
                  className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-semibold text-[#202427] transition-colors hover:text-[#285943] xl:text-sm"
                  aria-expanded={transparencyOpen}
                >
                  {t("nav.transparency")}
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                {transparencyOpen && (
                  <div className="absolute left-0 top-full z-[60] mt-2 max-h-80 w-72 overflow-y-auto rounded-md border border-[#d9dfd9] bg-white py-2 text-sm text-[#202427] shadow-xl">
                    {transparencyDocs.length ? transparencyDocs.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openDocument(item.id)}
                        className="w-full px-4 py-2 text-left transition-colors hover:bg-[#f1f3ed]"
                      >
                        {item.title}
                      </button>
                    )) : (
                      <button type="button" onClick={() => openDocument("transparencia-portal")} className="w-full px-4 py-2 text-left hover:bg-[#f1f3ed]">
                        {t("nav.transparencyPortal")}
                      </button>
                    )}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => openDocument("datos-personales-aviso-privacidad", "datos_personales", t("footer.privacyNotice"))}
                className="whitespace-nowrap text-xs font-semibold text-[#202427] transition-colors hover:text-[#285943] xl:text-sm"
              >
                {t("nav.personalData")}
              </button>
              <Link
                to={primaryLinks[3].to}
                aria-current={primaryLinks[3].active ? "page" : undefined}
                className={`whitespace-nowrap text-xs font-semibold transition-colors hover:text-[#285943] xl:text-sm ${
                  primaryLinks[3].active ? "text-[#202427] underline decoration-[#285943] decoration-2 underline-offset-8" : "text-[#202427]"
                }`}
              >
                {primaryLinks[3].label}
              </Link>
            </nav>

            <div className="flex shrink-0 items-center lg:hidden">
              <button
                type="button"
                onClick={() => setMobileMenuOpen((open) => !open)}
                className="flex h-11 w-11 items-center justify-center rounded-md text-[#202427] hover:bg-[#f5f4ec] lg:hidden"
                aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
              </button>
            </div>
          </div>

          {mobileMenuOpen && (
            <div className="border-t border-[#dedfd5] bg-white px-4 py-4 shadow-lg lg:hidden">
              <nav aria-label="Navegación móvil" className="mx-auto grid max-w-7xl grid-cols-2 gap-1 sm:grid-cols-3">
                {primaryLinks.slice(0, 3).map((link) => (
                  <Link
                    key={link.to}
                    to={link.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`rounded-md px-3 py-3 text-sm font-semibold ${
                      link.active ? "bg-[#e8eee5] text-[#12372a]" : "text-[#202427] hover:bg-[#f5f4ec]"
                    }`}
                  >
                    {link.label}
                  </Link>
                ))}
                <details className="col-span-full rounded-md border-t border-[#dedfd5] px-3 py-3">
                  <summary className="cursor-pointer text-sm font-semibold text-[#202427]">{t("nav.transparency")}</summary>
                  <div className="mt-2 grid gap-1 pl-2">
                    {transparencyDocs.length ? transparencyDocs.map((item) => (
                      <button key={item.id} type="button" onClick={() => openDocument(item.id)} className="py-2 text-left text-xs text-[#505956] hover:text-[#285943]">
                        {item.title}
                      </button>
                    )) : (
                      <button type="button" onClick={() => openDocument("transparencia-portal")} className="py-2 text-left text-xs text-[#505956] hover:text-[#285943]">
                        {t("nav.transparencyPortal")}
                      </button>
                    )}
                  </div>
                </details>
                <button
                  type="button"
                  onClick={() => openDocument("datos-personales-aviso-privacidad", "datos_personales", t("footer.privacyNotice"))}
                  className="rounded-md px-3 py-3 text-left text-sm font-semibold text-[#202427] hover:bg-[#f5f4ec]"
                >
                  {t("nav.personalData")}
                </button>
                <Link
                  to={primaryLinks[3].to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`rounded-md px-3 py-3 text-sm font-semibold ${
                    primaryLinks[3].active ? "bg-[#e8eee5] text-[#12372a]" : "text-[#202427] hover:bg-[#f5f4ec]"
                  }`}
                >
                  {primaryLinks[3].label}
                </Link>
                <a href="https://www.chiapas.gob.mx/participa" target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 rounded-md px-3 py-3 text-sm font-semibold text-[#202427] hover:bg-[#f5f4ec]">
                  {t("nav.participate")}
                  <ArrowUpRight className="h-4 w-4" />
                </a>
                <div className="col-span-full grid grid-cols-2 gap-1 border-t border-[#dedfd5] pt-2 sm:grid-cols-3">
                  {secondaryLinks.map((link) => (
                    <Link key={link.to} to={link.to} onClick={() => setMobileMenuOpen(false)} className="rounded-md px-3 py-3 text-sm font-semibold text-[#505956] hover:bg-[#f5f4ec]">
                      {link.label}
                    </Link>
                  ))}
                </div>
              </nav>
            </div>
          )}
        </div>
      </header>

      <DocumentModal document={selectedDoc} onClose={() => setSelectedDoc(null)} />
    </>
  );
}
