import { useEffect, useState, type ImgHTMLAttributes } from "react";
import { ImageOff } from "lucide-react";

type ResilientImageProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "onError"> & {
  src?: string | null;
  fallbackSrc?: string;
};

export function ResilientImage({ src, fallbackSrc, className, alt, ...props }: ResilientImageProps) {
  const cleanSrc = typeof src === "string" ? src.trim() : "";
  const cleanFallback = typeof fallbackSrc === "string" ? fallbackSrc.trim() : "";
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [failedFallback, setFailedFallback] = useState(false);

  useEffect(() => {
    setFailedSrc(null);
    setFailedFallback(false);
  }, [cleanSrc, cleanFallback]);

  const usingFallback = !cleanSrc || failedSrc === cleanSrc;
  const activeSrc = !usingFallback ? cleanSrc : !failedFallback ? cleanFallback : "";

  if (!activeSrc) {
    if (props["aria-hidden"]) {
      return null;
    }
    return (
      <div
        role="img"
        aria-label={alt || "Sin imagen"}
        className={`flex flex-col items-center justify-center gap-1.5 bg-[#edf0ee] text-[#6d7a72] ${className || ""}`}
      >
        <ImageOff className="h-7 w-7 opacity-60" aria-hidden="true" />
        <span className="text-xs font-semibold tracking-wide">Sin imagen</span>
      </div>
    );
  }

  return (
    <img
      {...props}
      src={activeSrc}
      alt={alt}
      className={className}
      onError={() => {
        if (!usingFallback) {
          setFailedSrc(cleanSrc);
        } else {
          setFailedFallback(true);
        }
      }}
    />
  );
}
