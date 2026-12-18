import { useState, useEffect } from "react";
import { Link } from "react-router";
import { 
  MapPin, Phone, Globe, ExternalLink, FileText, Download, 
  Eye, Facebook, ChevronRight, ShieldCheck, Building2, BookOpen
} from "lucide-react";
import { 
  loadSexenioInfo, 
  loadStoredDocuments, 
  SexenioInfo, 
  InstitutionalDocument,
  DEFAULT_SEXENIO_INFO 
} from "../services/documentStore";
import { DocumentModal } from "../components/ui/DocumentModal";
import { useZoo } from "../context/ZooContext";

export function AboutUs() {
  const { currentLang } = useZoo();
  const isEs = currentLang === "es";
  const [sexenio, setSexenio] = useState<SexenioInfo>(loadSexenioInfo());
  const [documents, setDocuments] = useState<InstitutionalDocument[]>(loadStoredDocuments());
  const [selectedDoc, setSelectedDoc] = useState<InstitutionalDocument | null>(null);

  useEffect(() => {
    const handleSexenio = () => setSexenio(loadSexenioInfo());
    const handleDocs = () => setDocuments(loadStoredDocuments());

    window.addEventListener("zoomat-sexenio-changed", handleSexenio);
    window.addEventListener("zoomat-documents-changed", handleDocs);

    return () => {
      window.removeEventListener("zoomat-sexenio-changed", handleSexenio);
      window.removeEventListener("zoomat-documents-changed", handleDocs);
    };
  }, []);

  const getDoc = (id: string): InstitutionalDocument | undefined => {
    return documents.find((d) => d.id === id);
  };

  const handleDocClick = (id: string, fallbackTitle: string, fallbackUrl?: string) => {
    const found = getDoc(id);
    if (found) {
      setSelectedDoc(found);
    } else {
      setSelectedDoc({
        id,
        category: "quienes_somos",
        title: fallbackTitle,
        description: "Documento oficial de la Coordinación Estatal para el Mejoramiento del ZooMAT.",
        pdfUrl: fallbackUrl || "",
      });
    }
  };

  const organigramaDoc = getDoc("qs-organigrama-pdf");
  const codigoEticaDoc = getDoc("qs-codigo-etica-pdf");

  return (
    <div className="min-h-screen bg-[#f5f4ec] py-6 font-sans text-[#202427] sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        <section id="historia-zoomat" className="py-10 sm:py-14">
          <div className="mb-6">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#285943]">{isEs ? "El legado continúa" : "The legacy continues"}</p>
            <h2 className="mt-2 font-adventure text-2xl font-extrabold text-[#202427] sm:text-3xl">
              {isEs ? "Una historia de conservación" : "A history of conservation"}
            </h2>
          </div>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {(isEs ? [
              ["1942", "Una misión que comienza", "El compromiso con la fauna silvestre de Chiapas guía la labor del ZooMAT."],
              ["Historia natural", "Conocer para proteger", "El museo y el trabajo científico acercan a la comunidad a la riqueza natural del estado."],
              ["El Zapotal", "Un entorno para la fauna", "El zoológico se integra a la reserva natural y a sus paisajes de selva."],
              ["Hoy", "Un legado vivo", "Conservación, investigación y educación ambiental mantienen vigente esta misión."],
            ] : [
              ["1942", "A mission begins", "A commitment to Chiapas wildlife guides ZooMAT's work."],
              ["Natural history", "Knowledge for protection", "The museum and scientific work connect the community with the state's natural wealth."],
              ["El Zapotal", "A home for wildlife", "The zoo becomes part of the nature reserve and its forest landscapes."],
              ["Today", "A living legacy", "Conservation, research and environmental education carry this mission forward."],
            ]).map(([period, title, description]) => (
              <article key={period} className="relative border-t-2 border-[#c49a45] bg-white px-4 pb-5 pt-4">
                <span className="absolute -top-[7px] left-4 h-3 w-3 rounded-full border-2 border-[#c49a45] bg-[#f5f4ec]" />
                <span className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#285943]">{period}</span>
                <h3 className="mt-2 text-base font-extrabold text-[#202427]">{title}</h3>
                <p className="mt-2 text-xs leading-5 text-[#505956]">{description}</p>
              </article>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* ── COLUMNA IZQUIERDA: TITULAR, DATOS DE CONTACTO Y NORMATIVIDAD (4 COLS) ── */}
          <aside className="reveal-on-scroll lg:col-span-4 space-y-6">
            <div className="interactive-card bg-white rounded-2xl border border-stone-200/90 shadow-sm hover:shadow-xl hover:border-emerald-700/40 p-6 overflow-hidden transition-all duration-300 will-change-transform">
              {/* Foto y Nombre del Director General */}
              <div className="text-center">
                <div className="relative inline-block mx-auto mb-4 group">
                  <img
                    src={sexenio.directorPhoto || "/assets/images/DirZoo.jpg"}
                    alt={sexenio.directorName}
                    className="w-48 h-56 sm:w-52 sm:h-60 object-cover object-top rounded-xl border-4 border-stone-100 shadow-md mx-auto group-hover:scale-102 transition-transform duration-500 ease-out will-change-transform"
                    onError={(e) => {
                      // Fallback if image fails
                      (e.target as HTMLImageElement).src = "/assets/images/DirZoo.jpg";
                    }}
                  />
                  <div className="absolute -bottom-2 -right-2 bg-[#731c34] text-white p-2 rounded-xl shadow-md group-hover:scale-110 transition-transform duration-200">
                    <Building2 className="w-4 h-4" />
                  </div>
                </div>

                <h3 className="text-lg font-bold text-stone-900 leading-snug">
                  {sexenio.directorName}
                </h3>
                <p className="text-sm text-stone-600 font-medium mt-0.5">
                  {sexenio.directorTitle}
                </p>
              </div>

              <hr className="my-5 border-emerald-700/60 border-t-2" />

              {/* Ubicación y Contacto */}
              <div className="space-y-4 text-stone-700">
                <h4 className="text-base font-bold text-[#731c34] uppercase tracking-wide">
                  Ubicación
                </h4>
                
                <div className="flex items-start gap-3 text-sm group hover:translate-x-1 transition-transform duration-200">
                  <div className="p-2 rounded-lg bg-stone-100 text-[#731c34] flex-shrink-0 mt-0.5 group-hover:bg-[#731c34] group-hover:text-white transition-colors duration-200">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <p className="leading-relaxed text-stone-700">{sexenio.location}</p>
                </div>

                <div className="flex items-start gap-3 text-sm group hover:translate-x-1 transition-transform duration-200">
                  <div className="p-2 rounded-lg bg-stone-100 text-[#731c34] flex-shrink-0 mt-0.5 group-hover:bg-[#731c34] group-hover:text-white transition-colors duration-200">
                    <Phone className="w-4 h-4" />
                  </div>
                  <p className="leading-relaxed text-stone-700">{sexenio.phone}</p>
                </div>

                <div className="flex items-start gap-3 text-sm group hover:translate-x-1 transition-transform duration-200">
                  <div className="p-2 rounded-lg bg-stone-100 text-[#731c34] flex-shrink-0 mt-0.5 group-hover:bg-[#731c34] group-hover:text-white transition-colors duration-200">
                    <Globe className="w-4 h-4" />
                  </div>
                  <a
                    href={sexenio.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#731c34] hover:underline break-all"
                  >
                    {sexenio.website}
                  </a>
                </div>
              </div>

              <hr className="my-5 border-emerald-700/60 border-t-2" />

              {/* Redes Sociales */}
              <div className="space-y-3">
                <h4 className="text-base font-bold text-[#731c34] uppercase tracking-wide">
                  Redes Sociales
                </h4>
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-blue-50 text-blue-700 flex-shrink-0">
                    <Facebook className="w-4 h-4" />
                  </div>
                  <a
                    href={sexenio.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-stone-700 hover:text-blue-700 font-semibold text-sm transition-colors"
                  >
                    Facebook ZooMAT Oficial
                  </a>
                </div>
              </div>

              <hr className="my-5 border-emerald-700/60 border-t-2" />

              {/* Tabla de Normatividad Institucional */}
              <div className="space-y-3">
                <h4 className="text-base font-bold text-[#731c34] uppercase tracking-wide flex items-center justify-between">
                  <span>Normatividad</span>
                  <BookOpen className="w-4 h-4 text-emerald-700" />
                </h4>

                <div className="border border-stone-200 rounded-xl overflow-hidden divide-y divide-stone-200 shadow-xs">
                  {[
                    { id: "qs-marco-normativo", label: "Marco Normativo" },
                    { id: "qs-decreto-creacion", label: "Decreto de creación" },
                    { id: "qs-reglamento-interior", label: "Reglamento interior" },
                    { id: "qs-dictamen", label: "Dictamen CEMZOOMAT" },
                    { id: "qs-manual-induccion", label: "Manual de inducción" },
                    { id: "qs-manual-organizacion", label: "Manual de organización" },
                    { id: "qs-manual-procedimientos", label: "Manual de procedimientos" },
                  ].map((norma) => {
                    const doc = getDoc(norma.id);
                    return (
                      <button
                        key={norma.id}
                        onClick={() => handleDocClick(norma.id, norma.label, doc?.pdfUrl)}
                        className="w-full text-left px-3.5 py-2.5 text-xs sm:text-sm font-medium text-stone-700 hover:bg-[#731c34] hover:text-white hover:translate-x-1 transition-all duration-200 flex items-center justify-between group cursor-pointer will-change-transform"
                      >
                        <span className="truncate pr-2">{norma.label}</span>
                        {doc?.pdfUrl ? (
                          <span className="text-[10px] bg-red-100 text-red-700 group-hover:bg-white group-hover:text-[#731c34] font-bold px-1.5 py-0.5 rounded">
                            PDF
                          </span>
                        ) : (
                          <FileText className="w-3.5 h-3.5 opacity-40 group-hover:opacity-100" />
                        )}
                      </button>
                    );
                  })}
                  <Link
                    to="/comite-de-etica"
                    className="w-full text-left px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-700 hover:text-white hover:translate-x-1 transition-all duration-200 flex items-center justify-between group will-change-transform"
                  >
                    <span>Código de Ética y Conducta</span>
                    <ChevronRight className="w-4 h-4 opacity-70 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>

              <hr className="my-5 border-emerald-700/60 border-t-2" />

              {/* Enlace al Directorio Oficial de Funcionarios */}
              <div className="bg-stone-50 rounded-xl p-4 border border-stone-200 hover:border-stone-300 transition-colors duration-200">
                <h4 className="text-sm font-bold text-stone-900 mb-1">Directorio</h4>
                <p className="text-xs text-stone-600 leading-relaxed mb-3">
                  Conoce el directorio de funcionarios de la Coordinación Estatal para el Mejoramiento del ZooMAT.
                </p>
                <a
                  href={sexenio.directoryUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#731c34] hover:text-stone-900 transition-colors"
                >
                  <span>Consultar Directorio en Línea</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </aside>

          {/* ── COLUMNA DERECHA: BIENVENIDOS, MISIÓN, VISIÓN, ORGANIGRAMA Y CÓDIGO (8 COLS) ── */}
          <main className="reveal-on-scroll lg:col-span-8 space-y-6">
            <div className="interactive-card bg-white rounded-2xl border border-stone-200/90 shadow-sm p-6 sm:p-8 space-y-8 hover:border-emerald-700/30 transition-colors duration-300">
              
              {/* Sección Bienvenidos */}
              <section className="reveal-on-scroll">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                  Bienvenidos al ZooMAT
                </h2>
                <hr className="my-3 border-emerald-700/60 border-t-2 w-full" />
                <div className="space-y-4 text-stone-700 text-base leading-relaxed text-justify">
                  <p>{sexenio.welcomeP1}</p>
                  <p>{sexenio.welcomeP2}</p>
                </div>
              </section>

              {/* Sección Nuestra Misión */}
              <section className="reveal-on-scroll">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                  Nuestra Misión
                </h2>
                <hr className="my-3 border-emerald-700/60 border-t-2 w-full" />
                <p className="text-stone-700 text-base leading-relaxed text-justify">
                  {sexenio.mision}
                </p>
              </section>

              {/* Sección Nuestra Visión */}
              <section className="reveal-on-scroll">
                <h2 className="text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
                  Nuestra Visión
                </h2>
                <hr className="my-3 border-emerald-700/60 border-t-2 w-full" />
                <p className="text-stone-700 text-base leading-relaxed text-justify">
                  {sexenio.vision}
                </p>
              </section>

              {/* Sección Organigrama */}
              <section className="reveal-on-scroll">
                <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight">
                  Organigrama de la Coordinación Estatal para el Mejoramiento del ZooMAT
                </h2>
                <hr className="my-3 border-emerald-700/60 border-t-2 w-full" />
                
                <div className="my-4 bg-stone-50 p-3 sm:p-4 rounded-xl border border-stone-200 text-center">
                  <img
                    src={sexenio.organigramaImage || "/assets/images/OrgZoomat_23.jpg"}
                    alt="Organigrama ZooMAT"
                    className="max-h-[500px] w-auto mx-auto object-contain rounded-lg shadow-sm border border-stone-200 hover:scale-[1.01] transition-transform duration-300"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = "/assets/images/OrgZoomat_23.jpg";
                    }}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={() => handleDocClick("qs-organigrama-pdf", "Organigrama Institucional ZooMAT", organigramaDoc?.pdfUrl)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#731c34] hover:bg-[#591427] text-white text-xs sm:text-sm font-bold shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0.5 active:scale-97 transition-all duration-200 cursor-pointer will-change-transform"
                  >
                    <Download className="w-4 h-4 text-amber-300" />
                    <span>Descargar Organigrama (PDF {organigramaDoc?.fileSize || "115 KB"})</span>
                  </button>

                  {organigramaDoc?.pdfUrl && (
                    <button
                      onClick={() => setSelectedDoc(organigramaDoc)}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 text-stone-700 text-xs sm:text-sm font-bold shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0.5 active:scale-97 transition-all duration-200 cursor-pointer will-change-transform"
                    >
                      <Eye className="w-4 h-4 text-stone-500" />
                      <span>Ver en línea</span>
                    </button>
                  )}
                </div>
              </section>

              {/* Sección Código de Ética */}
              <section className="reveal-on-scroll">
                <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight">
                  Código de Ética
                </h2>
                <hr className="my-3 border-emerald-700/60 border-t-2 w-full" />
                
                <p className="text-sm text-stone-600 mb-4">
                  Consulta el Código de Ética y Conducta aplicable a las y los servidores públicos de la Coordinación Estatal para el Mejoramiento del ZooMAT.
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => handleDocClick("qs-codigo-etica-pdf", "Código de Ética y Conducta", codigoEticaDoc?.pdfUrl)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-900 text-white text-xs sm:text-sm font-bold shadow-sm hover:shadow-md hover:-translate-y-0.5 active:translate-y-0.5 active:scale-97 transition-all duration-200 cursor-pointer will-change-transform"
                  >
                    <Download className="w-4 h-4 text-emerald-200" />
                    <span>Descargar Código de Ética (PDF {codigoEticaDoc?.fileSize || "2.29 MB"})</span>
                  </button>

                  <Link
                    to="/comite-de-etica"
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#731c34] text-[#731c34] hover:bg-[#731c34] hover:text-white text-xs sm:text-sm font-bold shadow-xs hover:shadow-md hover:-translate-y-0.5 active:translate-y-0.5 active:scale-97 transition-all duration-200 will-change-transform"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>Ir a la sección Comité de Ética</span>
                  </Link>
                </div>
              </section>

            </div>
          </main>

        </div>
      </div>

      {/* Modal para visualizar o descargar cualquier documento */}
      {selectedDoc && (
        <DocumentModal
          document={selectedDoc}
          isOpen={Boolean(selectedDoc)}
          onClose={() => setSelectedDoc(null)}
        />
      )}
    </div>
  );
}
export default AboutUs;
