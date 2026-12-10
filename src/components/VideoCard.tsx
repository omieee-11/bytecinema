import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { useRef, useState } from "react";
import { formatDuration, formatViews } from "@/lib/format";
import { useVault, type Video } from "@/lib/vault";

export default function VideoCard({ video, index }: { video: Video; index: number }) {
  const playbackUrl = useVault((state) => state.playbackUrl);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewReady, setPreviewReady] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const hoverTimer = useRef<number | null>(null);
  const cancelled = useRef(false);

  const startPreview = () => {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    cancelled.current = false;
    hoverTimer.current = window.setTimeout(() => {
      void playbackUrl(video.id)
        .then((url) => {
          if (cancelled.current) return;
          setPreviewUrl(url);
          setPreviewReady(false);
        })
        .catch(() => {});
    }, 180);
  };

  const stopPreview = () => {
    cancelled.current = true;
    if (hoverTimer.current) {
      window.clearTimeout(hoverTimer.current);
      hoverTimer.current = null;
    }
    videoRef.current?.pause();
    setPreviewUrl(null);
    setPreviewReady(false);
  };

  return (
    <Link
      to="/watch/$id"
      params={{ id: String(video.id) }}
      className="group block rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70"
      onMouseEnter={startPreview}
      onMouseLeave={stopPreview}
      onFocus={startPreview}
      onBlur={stopPreview}
    >
      <div className="relative aspect-video overflow-hidden rounded-md border border-line bg-panel transition-colors duration-200 group-hover:border-ghost">
        {video.posterUrl ? (
          <img
            src={video.posterUrl}
            alt=""
            loading="lazy"
            draggable={false}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
              previewReady ? "opacity-0" : "opacity-100"
            }`}
          />
        ) : (
          <div className="absolute inset-0 bg-raised" />
        )}
        {previewUrl && (
          <video
            ref={videoRef}
            src={previewUrl}
            muted
            loop
            playsInline
            preload="auto"
            onCanPlay={() => {
              setPreviewReady(true);
              videoRef.current?.play().catch(() => {});
            }}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
              previewReady ? "opacity-100" : "opacity-0"
            }`}
          />
        )}
        <div className="absolute inset-0 flex items-center justify-center bg-background/0 transition-colors duration-200 group-hover:bg-background/25">
          <span className="flex h-12 w-12 scale-90 items-center justify-center rounded-full bg-foreground text-background opacity-0 transition-all duration-200 group-hover:scale-100 group-hover:opacity-100">
            <Play className="ml-0.5 h-5 w-5" fill="currentColor" aria-hidden />
          </span>
        </div>
        <span className="absolute bottom-2 right-2 rounded bg-background/80 px-1.5 py-0.5 text-xs font-medium tabular-nums">
          {formatDuration(video.duration)}
        </span>
        <span className="absolute left-3 top-3 text-[10px] font-semibold tracking-[0.2em] text-foreground/35 transition-colors duration-200 group-hover:text-foreground/70">
          {String(index + 1).padStart(2, "0")}
        </span>
      </div>
      <div className="pb-1 pt-3">
        <h3 className="line-clamp-1 font-display text-[15px] leading-snug text-muted transition-colors duration-200 group-hover:text-foreground">
          {video.title}
        </h3>
        <p className="mt-1 text-xs text-faint">
          {video.category} · {formatViews(video.views)} views
        </p>
      </div>
    </Link>
  );
}
