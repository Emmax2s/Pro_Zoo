import { useEffect, useMemo, useState } from "react";
import { Printer, Eye, PawPrint, Users, PieChart as PieIcon, BarChart2, QrCode, Globe } from "lucide-react";
import { Link, Navigate } from "react-router";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { useZoo } from "../../context/ZooContext";
import { useAuth } from "../../context/AuthContext";
import { normalizeApiAssetUrl } from "../../utils/normalizeApiAssetUrl";
import type { Animal } from "../../data/zooStore";

const API_BASE_URL = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || "").replace(/\/$/, "");

type PeriodKey = "dia" | "semana" | "mes" | "año";

const PERIODS: { key: PeriodKey; label: string; multiplier: number }[] = [
  { key: "dia", label: "Día", multiplier: 1 },
  { key: "semana", label: "Semana", multiplier: 7 },
  { key: "mes", label: "Mes", multiplier: 30 },
  { key: "año", label: "Año", multiplier: 365 },
];

const COLORS_CATEGORY = ["#527b65", "#78947b", "#97a88d", "#8ba6a0", "#b2a47d", "#7b8980"];
const COLORS_STATUS = ["#b97870", "#c1ae81", "#78947b", "#8ba6a0"];
const COLORS_ENCLOSURE = ["#527b65", "#8ba6a0", "#b2a47d", "#78947b", "#b97870", "#7b8980"];
const COLORS_VISITORS = ["#527b65", "#8ba6a0", "#c1ae81", "#78947b", "#b97870"];

type VisitSummary = {
  speciesId: number;
  qrScans?: number;
  totalVisits: number;
  uniqueVisitors: number;
  averageDuration: number;
};

export function AdminDashboard() {
  const { animals, setAnimals, users, setUsers, currentUser, enclosures } = useZoo();
  const { token } = useAuth();

  const [selectedPeriod, setSelectedPeriod] = useState<PeriodKey>("mes");
  const [visitSummary, setVisitSummary] = useState<VisitSummary[]>([]);
  const [totalVisitors, setTotalVisitors] = useState<number>(0);
  const [totalQrScansApi, setTotalQrScansApi] = useState<number | null>(null);

  useEffect(() => {
    if (!token || currentUser.role !== "superadmin") return;
    let active = true;

    fetch(`${API_BASE_URL}/api/species/manage/all`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) return null;
        return response.json();
      })
      .then((speciesList) => {
        if (!active || !Array.isArray(speciesList)) return;
        setAnimals(
          speciesList.map((species: Record<string, unknown>): Animal => ({
            id: Number(species.id),
            name: String(species.name || ""),
            scientificName: String(species.species || ""),
            category: (species.category as Animal["category"]) || "Mamífero",
            status: (species.conservation as Animal["status"]) || "Preocupación Menor",
            habitat: String(species.habitat || ""),
            diet: String(species.diet || ""),
            funFact: String(species.description || ""),
            image: normalizeApiAssetUrl(String(species.imageUrl || "")),
            mediaImages: Array.isArray(species.mediaImages)
              ? species.mediaImages.slice(0, 4).map((u) => normalizeApiAssetUrl(String(u)))
              : [],
            mediaVideos: Array.isArray(species.mediaVideos)
              ? species.mediaVideos.slice(0, 2).map((u) => normalizeApiAssetUrl(String(u)))
              : [],
            lsmVideoUrl: normalizeApiAssetUrl(String(species.lsmVideoUrl || "")),
            audioUrl: normalizeApiAssetUrl(String(species.audioDescriptionUrl || "")),
            enclosureId: (species.enclosureId as string | null) ?? null,
            isVisibleToPublic: species.isVisibleToPublic !== false,
          }))
        );
      })
      .catch(() => {});

    fetch(`${API_BASE_URL}/api/admin/list`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
      .then(async (response) => {
        if (!response.ok) return null;
        return response.json();
      })
      .then((userList) => {
        if (!active || !Array.isArray(userList)) return;
        setUsers(
          userList.map((user: Record<string, unknown>) => {
            const rawEncId = user.enclosureId ? String(user.enclosureId) : null;
            const encIds = Array.isArray(user.enclosureIds) && user.enclosureIds.length > 0
              ? user.enclosureIds.map(String)
              : rawEncId
              ? rawEncId.split(",").map((s) => s.trim()).filter(Boolean)
              : [];

            return {
              id: Number(user.id),
              name: String(user.name || user.username || ""),
              email: String(user.email || ""),
              role: user.role === "enclosure_admin" ? "enclosure_admin" : "superadmin",
              enclosureId: rawEncId,
              enclosureIds: encIds,
              status: user.isActive ? "Activo" : "Inactivo",
            };
          })
        );
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [currentUser.role, setAnimals, setUsers, token]);

  useEffect(() => {
    const periodDays = selectedPeriod === "dia" ? 1 : selectedPeriod === "semana" ? 7 : selectedPeriod === "mes" ? 30 : 365;
    const controller = new AbortController();

    if (token) {
      fetch(`${API_BASE_URL}/api/analytics/all/summary?periodKey=${encodeURIComponent(selectedPeriod)}&period=${periodDays}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store",
        signal: controller.signal,
      })
        .then(async (response) => {
          const data = await response.json().catch(() => ({}));
          if (!response.ok) throw new Error(data.message || "No se pudieron cargar las visitas.");
          return data;
        })
        .then((data) => {
          const rows: VisitSummary[] = Array.isArray(data.summary) ? data.summary : [];
          setVisitSummary(rows);
          if (typeof data.totalVisits === "number") {
            setTotalVisitors(data.totalVisits);
          } else {
            setTotalVisitors(rows.reduce((acc, item) => acc + (Number(item.totalVisits) || 0), 0));
          }
          if (typeof data.totalQrScans === "number") {
            setTotalQrScansApi(data.totalQrScans);
          } else if (rows.some((item) => typeof item.qrScans === "number")) {
            setTotalQrScansApi(rows.reduce((acc, item) => acc + (Number(item.qrScans) || 0), 0));
          } else {
            setTotalQrScansApi(null);
          }
        })
        .catch((error) => {
          if (error instanceof DOMException && error.name === "AbortError") return;
          console.error("Unable to load analytics from API:", error);
          setVisitSummary([]);
          setTotalVisitors(0);
          setTotalQrScansApi(null);
        });
    } else {
      setVisitSummary([]);
      setTotalVisitors(0);
      setTotalQrScansApi(null);
    }

    return () => {
      controller.abort();
    };
  }, [selectedPeriod, token]);

  const visitsBySpecies = useMemo(
    () => new Map(visitSummary.map((summary) => [summary.speciesId, summary])),
    [visitSummary]
  );
  const scopedAnimals = useMemo(() => {
    if (currentUser.role === "superadmin") return animals;
    return animals.filter((a) => a.enclosureId === currentUser.enclosureId);
  }, [animals, currentUser.enclosureId, currentUser.role]);

  const totalQrVisits = useMemo(() => {
    if (currentUser.role === "superadmin" && totalQrScansApi !== null) {
      return totalQrScansApi;
    }
    const hasExplicitQrField = visitSummary.some((item) => typeof item.qrScans === "number");
    return scopedAnimals.reduce((sum, animal) => {
      const entry = visitsBySpecies.get(animal.id);
      if (!entry) return sum;
      return sum + (hasExplicitQrField ? entry.qrScans ?? 0 : entry.totalVisits);
    }, 0);
  }, [currentUser.role, scopedAnimals, totalQrScansApi, visitSummary, visitsBySpecies]);

  const periodMeta = PERIODS.find((p) => p.key === selectedPeriod) ?? PERIODS[2];

  const ranking = useMemo(() => {
    return scopedAnimals
      .map((a) => ({
        ...a,
        visitors: visitsBySpecies.get(a.id)?.totalVisits ?? 0,
      }))
      .sort((a, b) => b.visitors - a.visitors);
  }, [scopedAnimals, visitsBySpecies]);

  const mostVisited = ranking.slice(0, 3);
  const leastVisited = [...ranking].reverse().slice(0, 3).reverse();

  const totalsByPeriod = useMemo(() => {
    const total = scopedAnimals.reduce((sum, a) => sum + (visitsBySpecies.get(a.id)?.totalVisits ?? 0), 0);
    return PERIODS.map((p) => ({
      key: p.key,
      label: p.label,
      total: p.key === selectedPeriod ? total : 0,
    }));
  }, [scopedAnimals, selectedPeriod, visitsBySpecies]);

  // Gráficas de pastel
  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    scopedAnimals.forEach((a) => {
      counts[a.category] = (counts[a.category] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [scopedAnimals]);

  const statusData = useMemo(() => {
    const counts: Record<string, number> = {};
    scopedAnimals.forEach((a) => {
      counts[a.status] = (counts[a.status] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [scopedAnimals]);

  const enclosureData = useMemo(() => {
    const counts: Record<string, number> = {};
    scopedAnimals.forEach((a) => {
      const enc = enclosures.find((e) => e.id === a.enclosureId)?.name || "General";
      counts[enc] = (counts[enc] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [enclosures, scopedAnimals]);

  const visitorCategoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    scopedAnimals.forEach((a) => {
      const visits = visitsBySpecies.get(a.id)?.totalVisits ?? 0;
      counts[a.category] = (counts[a.category] || 0) + visits;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [scopedAnimals, visitsBySpecies]);

  function printDashboardReport() {
    if (currentUser.role !== "superadmin") return;
    const hasExplicitQrField = visitSummary.some((item) => typeof item.qrScans === "number");
    const rows = animals.map((a) => {
      const enclosure = enclosures.find((e) => e.id === a.enclosureId);
      const entry = visitsBySpecies.get(a.id);
      const qrScans = hasExplicitQrField ? (entry?.qrScans ?? 0) : (entry?.totalVisits ?? 0);
      const visits = entry?.totalVisits ?? 0;
      return `<tr><td>${a.id}</td><td>${a.name}</td><td>${a.scientificName}</td><td>${a.category}</td><td>${enclosure?.name ?? "Sin recinto"}</td><td>${qrScans}</td><td>${visits}</td></tr>`;
    }).join("");
    const reportWindow = window.open("", "_blank");
    if (!reportWindow) return;
    reportWindow.document.write(`
      <html><head><title>Reporte de visitas ZooMAT</title>
      <style>body{font-family:Arial;margin:30px;color:#002B20}h1{color:#006B49}table{width:100%;border-collapse:collapse}th{background:#006B49;color:#fff}th,td{padding:8px;border:1px solid #d1d5db;text-align:left}</style>
      </head><body><h1>Reporte de visitas ZooMAT</h1><p>Periodo: ${periodMeta.label} | Emitido: ${new Date().toLocaleString("es-MX")}</p>
      <table><thead><tr><th>ID</th><th>Animal</th><th>Nombre científico</th><th>Categoría</th><th>Recinto</th><th>Escaneos QR</th><th>Visitas Totales</th></tr></thead><tbody>${rows}</tbody></table>
      <script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>
    `);
    reportWindow.document.close();
  }

  const administratorCount = users.filter(
    (u) => u.role === "superadmin" || u.role === "enclosure_admin"
  ).length;

  if (currentUser.role !== "superadmin") {
    return <Navigate to="/admin/animales" replace />;
  }

  return (
    <div className="space-y-8">

      {/*  Dashboard */}
      <div className="bg-[#fffdf9] rounded-3xl border-2 border-[#dccab0] p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-adventure text-2xl sm:text-3xl font-black text-[#2b1810] tracking-tight">Dashboard</h1>
          <p className="text-sm text-stone-600 font-medium mt-1">
            {currentUser.role === "superadmin"
              ? "Resumen de visitas y métricas por especie y recinto"
              : "Resumen de visitas de tus especies"}
          </p>
        </div>
        {currentUser.role === "superadmin" && (
          <button
            onClick={printDashboardReport}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl wood-texture-bg text-amber-200 hover:text-white border-2 border-amber-600 text-sm font-bold shadow-md transition-all cursor-pointer wood-button-shadow"
          >
            <Printer size={18} className="text-amber-300" /> Descargar Reporte PDF
          </button>
        )}
      </div>

      {/* Periodo de selección */}
      <div className="bg-[#fffdf9] rounded-2xl shadow-sm border-2 border-[#dccab0] p-4 flex flex-wrap items-center gap-3">
        <span className="text-xs font-black uppercase text-[#2b1810] tracking-wider mr-2">Filtrar periodo:</span>
        {PERIODS.map((p) => (
          <button
            key={p.key}
            onClick={() => setSelectedPeriod(p.key)}
            className={`px-5 py-2 rounded-xl text-sm font-black transition-all cursor-pointer ${
              selectedPeriod === p.key ? "bg-[#2b1810] text-amber-300 shadow-md" : "bg-[#f6f1e4] text-[#2b1810] hover:bg-amber-100 border border-[#dccab0]"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="interactive-card bg-[#fffdf9] p-6 rounded-2xl shadow-sm border-2 border-[#dccab0] flex items-center gap-5">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-900 border border-emerald-300 rounded-2xl flex items-center justify-center shrink-0">
            <PawPrint size={28} />
          </div>
          <div>
            <p className="text-xs text-stone-500 font-bold uppercase tracking-wider">Especies registradas</p>
            <p className="text-3xl font-black text-[#2b1810] mt-0.5">{scopedAnimals.length}</p>
          </div>
        </div>

        <div className="interactive-card bg-[#fffdf9] p-6 rounded-2xl shadow-sm border-2 border-[#dccab0] flex items-center gap-5">
          <div className="w-14 h-14 bg-amber-100 text-amber-900 border border-amber-300 rounded-2xl flex items-center justify-center shrink-0">
            <Globe size={28} />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-stone-500 font-bold uppercase tracking-wider">Visitantes del Sitio ({periodMeta.label})</p>
            <p className="text-3xl font-black text-[#2b1810] mt-0.5">{totalVisitors.toLocaleString("es-MX")}</p>
            <p className="text-[11px] text-amber-800 font-semibold mt-0.5">
              Tráfico activo web ZooMAT
            </p>
          </div>
        </div>

        <div className="interactive-card bg-[#fffdf9] p-6 rounded-2xl shadow-sm border-2 border-[#dccab0] flex items-center gap-5">
          <div className="w-14 h-14 bg-purple-100 text-purple-900 border border-purple-300 rounded-2xl flex items-center justify-center shrink-0">
            <QrCode size={28} />
          </div>
          <div className="min-w-0">
            <p className="text-xs text-stone-500 font-bold uppercase tracking-wider">Escaneos QR ({periodMeta.label})</p>
            <p className="text-3xl font-black text-[#2b1810] mt-0.5">{totalQrVisits.toLocaleString("es-MX")}</p>
            <p className="text-[11px] text-purple-800 font-semibold mt-0.5">
              {totalQrVisits ? "Lecturas en recintos" : "Sin escaneos aún"}
            </p>
          </div>
        </div>

        <div className="interactive-card bg-[#fffdf9] p-6 rounded-2xl shadow-sm border-2 border-[#dccab0] flex items-center gap-5">
          <div className="w-14 h-14 bg-sky-100 text-sky-900 border border-sky-300 rounded-2xl flex items-center justify-center shrink-0">
            <Users size={28} />
          </div>
          <div>
            <p className="text-xs text-stone-500 font-bold uppercase tracking-wider">Administradores</p>
            <p className="text-3xl font-black text-[#2b1810] mt-0.5">{administratorCount}</p>
          </div>
        </div>
      </div>

      {/*  Grafiocas de pastel  */}
      <div className="space-y-6">
        <div className="flex items-center gap-3 border-b-2 border-[#dccab0] pb-3">
          <PieIcon className="w-7 h-7 text-emerald-800" />
          <h2 className="font-adventure text-2xl font-black text-[#2b1810]">Gráficas de Pastel - Análisis de Especies y Visitas</h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Gráfica 1: Distribución  por categoría */}
          <div className="interactive-card bg-[#fffdf9] rounded-3xl p-6 shadow-md border-2 border-[#dccab0] flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-black text-emerald-950 mb-1">Especies por Categoría</h3>
              <p className="text-xs text-gray-500 font-medium mb-4">Proporción de fauna por grupo taxonómico (Mamíferos, Aves, Reptiles, Anfibios)</p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    innerRadius={45}
                    dataKey="value"
                    paddingAngle={3}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_CATEGORY[index % COLORS_CATEGORY.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => [`${val} especies`, "Cantidad"]} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Gráfica 2: Distribución por Estado de Conservación */}
          <div className="interactive-card bg-[#fffdf9] rounded-3xl p-6 shadow-md border-2 border-[#dccab0] flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-black text-emerald-950 mb-1">Estado de Conservación</h3>
              <p className="text-xs text-gray-500 font-medium mb-4">Distribución por estatus de riesgo y protección (NOM-059)</p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    innerRadius={45}
                    dataKey="value"
                    paddingAngle={3}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_STATUS[index % COLORS_STATUS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => [`${val} especies`, "Especies"]} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Gráfica 3: Distribución por Recintos */}
          <div className="interactive-card bg-[#fffdf9] rounded-3xl p-6 shadow-md border-2 border-[#dccab0] flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-black text-emerald-950 mb-1">Especies por Recinto / Zona</h3>
              <p className="text-xs text-gray-500 font-medium mb-4">Proporción de animales albergados en cada recinto del parque</p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={enclosureData}
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    innerRadius={40}
                    dataKey="value"
                    paddingAngle={3}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {enclosureData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_ENCLOSURE[index % COLORS_ENCLOSURE.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => [`${val} especies`, "Especies"]} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Gráfica 4: Porcentaje de Visitantes por Categoría */}
          <div className="interactive-card bg-[#fffdf9] rounded-3xl p-6 shadow-md border-2 border-[#dccab0] flex flex-col justify-between">
            <div>
              <h3 className="text-xl font-black text-emerald-950 mb-1">Afluencia Estimada por Categoría ({periodMeta.label})</h3>
              <p className="text-xs text-gray-500 font-medium mb-4">Interés y volumen de interacción del público según tipo de fauna</p>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={visitorCategoryData}
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    innerRadius={45}
                    dataKey="value"
                    paddingAngle={3}
                    label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  >
                    {visitorCategoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS_VISITORS[index % COLORS_VISITORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(val: number) => [`${val.toLocaleString("es-MX")} personas`, "Visitantes"]} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Rankings de Visitas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="interactive-card bg-[#fffdf9] rounded-2xl shadow-sm border-2 border-[#dccab0] p-6">
          <h2 className="font-adventure text-lg font-black text-[#2b1810] mb-4 flex items-center gap-2">
            <span>🔥 Especies más visitadas</span> ({periodMeta.label})
          </h2>
          <div className="space-y-3">
            {mostVisited.length === 0 ? (
              <p className="text-sm text-gray-500">No hay animales para mostrar.</p>
            ) : (
              mostVisited.map((item, idx) => (
                <div key={item.id} className="flex items-center justify-between border border-emerald-200 rounded-xl px-4 py-3 bg-emerald-50/70">
                  <p className="text-sm font-bold text-gray-900">{idx + 1}. {item.name}</p>
                  <p className="text-sm font-black text-emerald-800">{item.visitors.toLocaleString("es-MX")} visitantes</p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="bg-[#fffdf9] rounded-2xl shadow-sm border-2 border-[#dccab0] p-6">
          <h2 className="font-adventure text-lg font-black text-[#2b1810] mb-4 flex items-center gap-2">
            <span>Especies menos visitadas</span> ({periodMeta.label})
          </h2>
          <div className="space-y-3">
            {leastVisited.length === 0 ? (
              <p className="text-sm text-gray-500">No hay animales para mostrar.</p>
            ) : (
              leastVisited.map((item, idx) => (
                <div key={item.id} className="flex items-center justify-between border border-amber-200 rounded-xl px-4 py-3 bg-amber-50/70">
                  <p className="text-sm font-bold text-gray-900">{idx + 1}. {item.name}</p>
                  <p className="text-sm font-black text-amber-900">{item.visitors.toLocaleString("es-MX")} visitantes</p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
        <div className="bg-[#fffdf9] rounded-2xl shadow-sm border-2 border-[#dccab0] p-6">
          <h2 className="font-adventure text-lg font-black text-[#2b1810] mb-4">Acciones Rápidas</h2>
          <div className="flex flex-col gap-3">
            <Link to="/admin/animales" className="w-full bg-[#f6f1e4] border-2 border-[#dccab0] text-[#2b1810] p-4 rounded-xl flex items-center justify-between hover:border-emerald-700 hover:bg-emerald-50 transition-colors font-bold">
              <span>Gestionar especies y códigos QR</span>
              <PawPrint size={20} className="text-emerald-800" />
            </Link>
            {currentUser.role === "superadmin" && (
              <Link to="/admin/usuarios" className="w-full bg-[#f6f1e4] border-2 border-[#dccab0] text-[#2b1810] p-4 rounded-xl flex items-center justify-between hover:border-amber-600 hover:bg-amber-50 transition-colors font-bold">
                <span>Gestionar usuarios administradores</span>
                <Users size={20} className="text-amber-800" />
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
