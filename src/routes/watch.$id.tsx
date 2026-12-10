import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft, Eye, ShieldCheck } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import PublicLayout from "@/components/PublicLayout";
import VideoCard from "@/components/VideoCard";
import { formatDate, formatDuration, formatSize, formatViews } from "@/lib/format";
import { publicVideos, useVault } from "@/lib/vault";

const countedViews = new Set<number>();

export const Route = createFileRoute("/watch/$id")({ component: Watch });

function Watch() {
  const { id } = Route.useParams();
  const videoId = Number(id);
  const valid = Number.isInteger(videoId) && videoId > 0;
  const ready = useVault((state) => state.ready);
  const videos = useVault((state) => state.videos);
  const registerView = useVault((state) => state.registerView);
  const playbackUrl = useVault((state) => state.playbackUrl);
  const [url, setUrl] = useState<string | null>(null);
  const [streamError, setStreamError] = useState(false);

  const video = useMemo(
    () => (valid ? videos.find((row) => row.id === videoId && row.published) : undefined),
    [videos, valid, videoId],
  );

  const related = useMemo(() => {
    return publicVideos(videos)
      .filter((row) => row.id !== videoId)
      .sort((a, b) => {
        const rank = (row: { category: string }) => (row.category === video?.category ? 0 : 1);
        return rank(a) - rank(b) || b.id - a.id;
      })
      .slice(0, 6);
  }, [videos, videoId, video?.category]);

  useEffect(() => {
    if (!ready || !valid || countedViews.has(videoId)) return;
    countedViews.add(videoId);
    void registerView(videoId);
  }, [ready, valid, videoId, registerView]);

  useEffect(() => {
    if (!ready || !video) return;
    let cancel = false;
    setUrl(null);
    setStreamError(false);
    void playbackUrl(video.id)
      .then((next) => {
        if (!cancel) setUrl(next);
      })
      .catch(() => {
        if (!cancel) setStreamError(true);
      });
    return () => {
      cancel = true;
    };
  }, [ready, video, playbackUrl]);

  useEffect(() => {
    const block = (event: Event) => event.preventDefault();
    document.addEventListener("contextmenu", block);
    document.addEventListener("dragstart", block);
    return () => {
      document.removeEventListener("contextmenu", block);
      document.removeEventListener("dragstart", block);
    };
  }, []);

  return (
    <PublicLayout>
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center gap-2 rounded text-sm text-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Back to library
        </Link>

        {!ready ? (
          <div className="mt-8 aspect-video w-full animate-pulse rounded-md bg-raised" />
        ) : !valid || !video ? (
          <div className="mt-16 text-center">
            <p className="font-display text-2xl">Video not found</p>
            <p className="mt-2 text-sm text-faint">This video may have been removed or unpublished.</p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_340px]">
            <div className="no-select">
              <div className="overflow-hidden rounded-md border border-line bg-background">
                {url ? (
                  <video
                    key={url}
                    src={url}
                    poster={video.posterUrl ?? undefined}
                    controls
                    autoPlay
                    playsInline
                    controlsList="nodownload noremoteplayback"
                    disablePictureInPicture
                    onContextMenu={(event) => event.preventDefault()}
                    className="aspect-video w-full bg-background"
                  />
                ) : (
                  <div className="flex aspect-video w-full items-center justify-center bg-panel text-sm text-faint">
                    {streamError ? "This stream could not be opened." : "Preparing your stream…"}
                  </div>
                )}
              </div>

              <div className="mt-6">
                <div className="flex flex-wrap items-center gap-3 text-xs text-faint">
                  <span className="rounded-full border border-line-strong px-3 py-1">{video.category}</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="h-3.5 w-3.5" aria-hidden />
                    {formatViews(video.views)} views
                  </span>
                  <span>{formatDuration(video.duration)}</span>
                  {video.size > 0 && <span>{formatSize(video.size)}</span>}
                  <span>{formatDate(video.createdAt)}</span>
                </div>
                <h1 className="font-display mt-4 text-2xl sm:text-4xl">{video.title}</h1>
                {video.description && (
                  <p className="mt-4 max-w-2xl whitespace-pre-line text-[15px] leading-relaxed text-muted">
                    {video.description}
                  </p>
                )}
                <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-line-strong px-4 py-2 text-xs text-faint">
                  <ShieldCheck className="h-4 w-4" aria-hidden />
                  Stream-only playback — saving, downloading and picture-in-picture are disabled.
                </p>
              </div>
            </div>

            <aside>
              <h2 className="font-display text-lg">Up next</h2>
              {related.length === 0 ? (
                <p className="mt-4 text-sm text-faint">No other videos yet.</p>
              ) : (
                <div className="mt-4 flex flex-col gap-6">
                  {related.map((row, index) => (
                    <VideoCard key={row.id} video={row} index={index} />
                  ))}
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
