import { useState } from "react";
import { Navigate } from "react-router";
import { Plus, Trash2, GripVertical, X, Image, Video, Eye, EyeOff, AlertTriangle, ChevronLeft, ChevronRight, Crop, Sparkles } from "lucide-react";
import { useZoo } from "../../context/ZooContext";
import { SlideItem } from "../../data/zooStore";
import { useAuth } from "../../context/AuthContext";
import { ImageCropperModal } from "../../components/admin/ImageCropperModal";

const API_BASE_URL = ((import.meta.env.VITE_API_BASE_URL as string | undefined) || "").replace(/\/$/, "");


type NewSlide =
  | { type: "image"; src: string; alt: string }
  | { type: "video"; src: string; poster: string; alt: string };

function AddSlideModal({ onSave, onClose }: { onSave: (s: NewSlide) => void; onClose: () => void }) {
  const { token } = useAuth();
  const [type, setType] = useState<"image" | "video">("image");
  const [form, setForm] = useState({ src: "", alt: "", poster: "" });
  const [showAddCropper, setShowAddCropper] = useState(false);

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>, target: 'src' | 'poster') {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      const dataURL = reader.result as string;
      try {
        const res = await fetch(`${API_BASE_URL}/api/upload`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token || ""}`,
          },
          body: JSON.stringify({ filename: file.name, data: dataURL }),
        });
        const json = await res.json();
        if (!res.ok) {
          window.alert(json.message || "No se pudo subir el archivo.");
          return;
        }
        setForm((p) => ({ ...p, [target]: json.url }));
        if (file.type.startsWith('video')) setType('video');
      } catch (err) {
        // eslint-disable-next-line no-console
        console.error('Upload failed', err);
      }
    };
    reader.readAsDataURL(file);
  }

  function handle(e: React.ChangeEvent<HTMLInputElement>) {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.src.trim()) return;
    if (type === "image") {
      onSave({ type: "image", src: form.src, alt: form.alt });
    } else {
      onSave({ type: "video", src: form.src, alt: form.alt, poster: form.poster });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
      <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-lg" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold text-gray-900">Agregar Slide</h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Type selector */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setType("image")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 transition-colors font-semibold text-sm ${
                type === "image" ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-500 hover:border-gray-300"
              }`}
            >
              <Image size={18} /> Imagen
            </button>
            <button
              type="button"
              onClick={() => setType("video")}
              className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border-2 transition-colors font-semibold text-sm ${
                type === "video" ? "border-emerald-600 bg-emerald-50 text-emerald-700" : "border-gray-200 text-gray-500 hover:border-gray-300"
              }`}
            >
              <Video size={18} /> Video
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
              URL {type === "image" ? "de Imagen" : "de Video"} <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-2">
              <input name="src" value={form.src} onChange={handle} required
                  placeholder={type === "image" ? "URL de imagen" : "URL de video"}
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              <input type="file" accept={type === "image" ? "image/*" : "video/*"} onChange={(e) => handleFileUpload(e, 'src')} className="px-3 py-2 bg-white border border-gray-200 rounded-xl" />
            </div>
          </div>

          {type === "video" && (
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
                URL de Portada (poster)
              </label>
              <input name="poster" value={form.poster} onChange={handle}
                placeholder="/assets/images/placeholder.svg"
                className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500" />
              <input type="file" accept="image/*" onChange={(e) => handleFileUpload(e, 'poster')} className="mt-2 px-3 py-2 bg-white border border-gray-200 rounded-xl" />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-1.5">
              Texto alternativo (descripción)
            </label>
            <input name="alt" value={form.alt} onChange={handle}
              placeholder="Descripción de la imagen o video"
              className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500" />
          </div>

          {/* Preview */}
          {form.src && type === "image" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">Vista previa:</span>
                <button
                  type="button"
                  onClick={() => setShowAddCropper(true)}
                  className="px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Crop size={13} className="text-amber-700" />
                  <span>🎯 Ajustar / Centrar Imagen</span>
                </button>
              </div>
              <div
                className="h-36 rounded-xl overflow-hidden bg-stone-900 relative group cursor-pointer border border-stone-200"
                onClick={() => setShowAddCropper(true)}
                title="🎯 Clic para centrar y encuadrar imagen"
              >
                <img src={form.src} alt="preview" className="w-full h-full object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-xs font-bold gap-1.5">
                  <Crop size={16} className="text-amber-300" /> Clic para ajustar encuadre
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="px-5 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">
              Cancelar
            </button>
            <button type="submit"
              className="px-5 py-2.5 text-sm font-bold bg-emerald-700 text-white rounded-xl hover:bg-emerald-800 transition-colors">
              Agregar
            </button>
          </div>
        </form>

        {showAddCropper && form.src && (
          <ImageCropperModal
            imageUrl={form.src}
            speciesName={form.alt || "Nuevo Slide de Carrusel"}
            defaultAspectRatio="16/9"
            onSave={(croppedDataUrl) => {
              setForm((p) => ({ ...p, src: croppedDataUrl }));
              setShowAddCropper(false);
            }}
            onClose={() => setShowAddCropper(false)}
          />
        )}
      </div>
    </div>
  );
}



function PreviewModal({ slides, onClose }: { slides: SlideItem[]; onClose: () => void }) {
  const [current, setCurrent] = useState(0);
  const total = slides.length;

  if (total === 0) return null;
  const slide = slides[current];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80" onClick={onClose}>
      <div className="relative w-full max-w-3xl aspect-[4/3] rounded-2xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
        {slide.type === "image" ? (
          <img src={slide.src} alt={slide.alt} className="w-full h-full object-cover" />
        ) : (
          <video src={slide.src} poster={slide.poster} controls className="w-full h-full object-cover" />
        )}
        {total > 1 && (
          <>
            <button onClick={() => setCurrent((c) => (c - 1 + total) % total)}
              className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 text-white flex items-center justify-center">
              <ChevronLeft size={20} />
            </button>
            <button onClick={() => setCurrent((c) => (c + 1) % total)}
              className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-black/50 text-white flex items-center justify-center">
              <ChevronRight size={20} />
            </button>
          </>
        )}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5">
          {slides.map((_, i) => (
            <button key={i} onClick={() => setCurrent(i)}
              className={`rounded-full transition-all ${i === current ? "w-5 h-2 bg-white" : "w-2 h-2 bg-white/50"}`} />
          ))}
        </div>
        <button onClick={onClose} className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center">
          <X size={16} />
        </button>
      </div>
    </div>
  );
}


export function AdminHome() {
  const { slides, setSlides, currentUser } = useZoo();
  const { token } = useAuth();

  const [showAdd, setShowAdd] = useState(false);
  const [cropperSlide, setCropperSlide] = useState<{ id: string; src: string; alt: string } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [dragging, setDragging] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState<number | null>(null);

  if (currentUser.role !== "superadmin") {
    return <Navigate to="/admin/animales" replace />;
  }

  async function persistSlides(nextSlides: SlideItem[]) {
    if (!API_BASE_URL || !token) {
      throw new Error("Tu sesión administrativa no está disponible.");
    }
    const response = await fetch(`${API_BASE_URL}/api/site-content`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ carousel: nextSlides }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.message || "No se pudo guardar el carrusel.");
    setSlides(result as SlideItem[]);
  }

  async function handleSaveCroppedSlide(croppedDataUrl: string) {
    if (!cropperSlide) return;
    let finalUrl = croppedDataUrl;
    try {
      const res = await fetch(`${API_BASE_URL || ""}/api/upload`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token || ""}`,
        },
        body: JSON.stringify({
          filename: `carrusel-${(cropperSlide.alt || "slide").replace(/\s+/g, "_")}-${Date.now()}.jpg`,
          data: croppedDataUrl,
        }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.url) finalUrl = json.url;
      }
    } catch (err) {
      console.warn("Upload fallback to dataUrl", err);
    }

    const nextSlides = slides.map((s) => (s.id === cropperSlide.id ? { ...s, src: finalUrl } : s));
    try {
      await persistSlides(nextSlides);
      setCropperSlide(null);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "No se pudo guardar la imagen ajustada.");
    }
  }

  async function addSlide(data: NewSlide) {
    const id = `slide-${Date.now()}`;
    const nextSlides: SlideItem[] = data.type === "image"
      ? [...slides, { id, type: "image", src: data.src, alt: data.alt }]
      : [...slides, { id, type: "video", src: data.src, poster: data.poster, alt: data.alt }];
    try {
      await persistSlides(nextSlides);
      setShowAdd(false);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "No se pudo guardar el slide.");
    }
  }

  async function removeSlide(id: string) {
    try {
      await persistSlides(slides.filter((s) => s.id !== id));
      setDeleteTarget(null);
    } catch (error) {
      window.alert(error instanceof Error ? error.message : "No se pudo eliminar el slide.");
    }
  }

  function moveUp(index: number) {
    if (index === 0) return;
    const next = [...slides];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    void persistSlides(next).catch((error) => window.alert(error instanceof Error ? error.message : "No se pudo guardar el orden."));
  }

  function moveDown(index: number) {
    if (index === slides.length - 1) return;
    const next = [...slides];
    [next[index], next[index + 1]] = [next[index + 1], next[index]];
    void persistSlides(next).catch((error) => window.alert(error instanceof Error ? error.message : "No se pudo guardar el orden."));
  }

  // Drag-and-drop reorder
  function handleDragStart(index: number) { setDragging(index); }
  function handleDragEnter(index: number) { setDragOver(index); }
  function handleDragEnd() {
    if (dragging !== null && dragOver !== null && dragging !== dragOver) {
      const next = [...slides];
      const [moved] = next.splice(dragging, 1);
      next.splice(dragOver, 0, moved);
      void persistSlides(next).catch((error) => window.alert(error instanceof Error ? error.message : "No se pudo guardar el orden."));
    }
    setDragging(null);
    setDragOver(null);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-[#fffdf9] rounded-3xl border-2 border-[#dccab0] p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="font-adventure text-2xl sm:text-3xl font-black text-[#2b1810]">Inicio — Carrusel</h1>
          <p className="text-sm text-stone-600 font-medium mt-1">{slides.length} slide{slides.length !== 1 ? "s" : ""} en el carrusel del Home</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            onClick={() => setShowPreview(true)}
            className="flex items-center gap-2 px-4 py-2.5 border-2 border-[#dccab0] bg-white rounded-xl text-sm font-bold text-[#2b1810] hover:bg-[#f6f1e4] transition-colors cursor-pointer"
          >
            <Eye size={16} /> Vista previa
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-2 px-5 py-2.5 wood-texture-bg text-amber-200 hover:text-white border-2 border-amber-600 rounded-xl text-sm font-bold shadow-md transition-colors cursor-pointer wood-button-shadow"
          >
            <Plus size={16} className="text-amber-300" /> Agregar Slide
          </button>
        </div>
      </div>

      {/* Tip */}
      <div className="bg-amber-50/90 border-2 border-amber-200 rounded-2xl px-4 py-3 text-sm font-semibold text-amber-950 flex items-center gap-2">
        <GripVertical size={16} className="flex-shrink-0 text-amber-700" />
        Arrastra los slides para cambiar el orden, o usa las flechas ↑ ↓.
      </div>

      {/* Slides list */}
      {slides.length === 0 ? (
        <div className="bg-[#fffdf9] rounded-3xl border-2 border-dashed border-[#dccab0] p-14 text-center">
          <p className="text-stone-500 text-sm mb-4 font-medium">No hay slides en el carrusel.</p>
          <button onClick={() => setShowAdd(true)}
            className="px-5 py-2.5 wood-texture-bg text-amber-200 border-2 border-amber-600 rounded-xl text-sm font-bold cursor-pointer">
            Agregar el primero
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {slides.map((slide, i) => (
            <div
              key={slide.id}
              draggable
              onDragStart={() => handleDragStart(i)}
              onDragEnter={() => handleDragEnter(i)}
              onDragEnd={handleDragEnd}
              onDragOver={(e) => e.preventDefault()}
              className={`bg-[#fffdf9] rounded-2xl border-2 border-[#dccab0] overflow-hidden flex items-stretch gap-0 shadow-sm transition-all cursor-grab active:cursor-grabbing ${
                dragOver === i ? "ring-2 ring-amber-500 scale-[1.01]" : ""
              }`}
            >
              {/* Drag handle */}
              <div className="flex items-center px-3 text-amber-900/40 hover:text-amber-900 transition-colors border-r border-[#e8dcc8] bg-[#f6f1e4]">
                <GripVertical size={20} />
              </div>

              {/* Thumbnail */}
              <div
                className={`w-32 h-20 flex-shrink-0 relative bg-stone-900 overflow-hidden ${
                  slide.type === "image" ? "group cursor-pointer" : ""
                }`}
                title={slide.type === "image" ? "🎯 Clic para centrar o ajustar encuadre del carrusel" : ""}
                onClick={() => {
                  if (slide.type === "image") {
                    setCropperSlide({ id: slide.id, src: slide.src, alt: slide.alt });
                  }
                }}
              >
                {slide.type === "image" ? (
                  <>
                    <img src={slide.src} alt={slide.alt} className="w-full h-full object-cover"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white">
                      <Crop size={16} className="text-amber-300" />
                    </div>
                  </>
                ) : (
                  <>
                    {slide.poster && (
                      <img src={slide.poster} alt={slide.alt} className="w-full h-full object-cover"
                        onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }} />
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                      <Video size={20} className="text-white" />
                    </div>
                  </>
                )}
                {/* Order badge */}
                <span className="absolute top-1 left-1 w-5 h-5 rounded-full bg-black/60 text-white text-xs flex items-center justify-center font-bold">
                  {i + 1}
                </span>
              </div>

              {/* Info */}
              <div className="flex-1 flex items-center px-4 gap-3 min-w-0">
                <span className={`flex-shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                  slide.type === "image" ? "bg-sky-100 text-sky-700" : "bg-purple-100 text-purple-700"
                }`}>
                  {slide.type === "image" ? <><Image size={11} /> Imagen</> : <><Video size={11} /> Video</>}
                </span>
                <p className="text-sm text-gray-700 truncate">{slide.alt || <span className="italic text-gray-400">Sin descripción</span>}</p>
                <p className="text-xs text-gray-400 truncate hidden md:block">{slide.src}</p>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1.5 px-3 border-l border-gray-100 flex-shrink-0">
                {slide.type === "image" && (
                  <button
                    onClick={() => setCropperSlide({ id: slide.id, src: slide.src, alt: slide.alt })}
                    className="p-1.5 px-2.5 rounded-xl text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-300 transition-all font-bold text-xs inline-flex items-center gap-1.5 shadow-xs cursor-pointer hover:scale-102"
                    title="🎯 Centrar o encuadrar imagen para el carrusel de inicio"
                  >
                    <Crop size={14} className="text-amber-700" />
                    <span>Ajustar Imagen</span>
                  </button>
                )}
                <button onClick={() => moveUp(i)} disabled={i === 0}
                  className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-30 rounded-lg hover:bg-gray-100 transition-colors" title="Subir">
                  <ChevronLeft size={16} className="rotate-90" />
                </button>
                <button onClick={() => moveDown(i)} disabled={i === slides.length - 1}
                  className="p-1.5 text-gray-400 hover:text-gray-700 disabled:opacity-30 rounded-lg hover:bg-gray-100 transition-colors" title="Bajar">
                  <ChevronLeft size={16} className="-rotate-90" />
                </button>
                <button onClick={() => setDeleteTarget(slide.id)}
                  className="p-1.5 text-red-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Eliminar">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modals */}
      {showAdd && <AddSlideModal onSave={addSlide} onClose={() => setShowAdd(false)} />}

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={() => setDeleteTarget(null)}>
          <div className="absolute inset-0 bg-black/30 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl shadow-xl w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-4 mb-6">
              <div className="w-10 h-10 bg-red-100 rounded-xl flex items-center justify-center flex-shrink-0">
                <AlertTriangle size={20} className="text-red-600" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-900 mb-1">Eliminar Slide</h2>
                <p className="text-sm text-gray-500">¿Seguro que quieres eliminar este slide del carrusel?</p>
              </div>
            </div>
            <div className="flex justify-end gap-3">
              <button onClick={() => setDeleteTarget(null)}
                className="px-5 py-2.5 text-sm font-bold text-gray-600 hover:bg-gray-100 rounded-xl transition-colors">Cancelar</button>
              <button onClick={() => removeSlide(deleteTarget)}
                className="px-5 py-2.5 text-sm font-bold bg-red-600 text-white rounded-xl hover:bg-red-700 transition-colors">Eliminar</button>
            </div>
          </div>
        </div>
      )}

      {showPreview && <PreviewModal slides={slides} onClose={() => setShowPreview(false)} />}

      {cropperSlide && (
        <ImageCropperModal
          imageUrl={cropperSlide.src}
          speciesName={cropperSlide.alt || "Slide del Carrusel"}
          defaultAspectRatio="16/9"
          onSave={handleSaveCroppedSlide}
          onClose={() => setCropperSlide(null)}
        />
      )}
    </div>
  );
}
