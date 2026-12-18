import { useEffect, useRef } from "react";
import { MapPin } from "lucide-react";
import { ZOOMAT_DIRECTIONS_URL, ZOOMAT_MAP_EMBED_URL } from "../utils/zoomatLocation";

interface GoogleMapsEmbedProps {
  title: string;
  className: string;
  openMapLabel: string;
  unsupportedMessage: string;
}

const supportsCredentialless =
  typeof HTMLIFrameElement !== "undefined" &&
  "credentialless" in HTMLIFrameElement.prototype;

export function GoogleMapsEmbed({
  title,
  className,
  openMapLabel,
  unsupportedMessage,
}: GoogleMapsEmbedProps) {
  const frameRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !supportsCredentialless) return;

    frame.setAttribute("credentialless", "");
    frame.src = ZOOMAT_MAP_EMBED_URL;
  }, []);

  if (!supportsCredentialless) {
    return (
      <div className={`${className} flex flex-col items-center justify-center gap-3 bg-[#e8eee5] px-6 text-center`}>
        <MapPin aria-hidden="true" className="h-8 w-8 text-[#285943]" />
        <p className="max-w-xs text-sm leading-6 text-[#505956]">{unsupportedMessage}</p>
        <a
          href={ZOOMAT_DIRECTIONS_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center justify-center rounded-[5px] bg-[#285943] px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-[#12372a]"
        >
          {openMapLabel}
        </a>
      </div>
    );
  }

  return (
    <iframe
      ref={frameRef}
      title={title}
      className={className}
      loading="lazy"
      referrerPolicy="no-referrer-when-downgrade"
      allowFullScreen
    />
  );
}
