import { Link, createFileRoute } from "@tanstack/react-router";
import { Eye, Film, HardDrive, Upload } from "lucide-react";
import { formatDate, formatSize, formatViews } from "@/lib/format";
import { libraryStats, useVault } from "@/lib/vault";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/admin/")({ component: AdminOverview });

function AdminOverview() {
  const videos = useVault((state) => state.videos);
  const stats = libraryStats(videos);
  const recent = [...videos].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

  const cards = [
    { label: "Total videos", value: String(stats.count), icon: Film },
    { label: "Published", value: String(stats.published), icon: Upload },
    { label: "Total views", value: formatViews(stats.totalViews), icon: Eye },
    { label: "Storage used", value: formatSize(stats.totalSize), icon: HardDrive },
  ];

  return (
    <div>
      <h1 className="font-display text-3xl">Overview</h1>
      <p className="mt-2 text-sm text-faint">Everything about your video library at a glance.</p>

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-lg border border-line bg-surface p-5">
            <Icon className="h-5 w-5 text-faint" aria-hidden />
            <p className="font-display mt-4 text-3xl tabular-nums">{value}</p>
            <p className="mt-1 text-xs uppercase tracking-wider text-faint">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-10 flex items-center justify-between gap-3">
        <h2 className="font-display text-xl">Recently added</h2>
        <Button asChild variant="outline" size="sm">
          <Link to="/admin/videos">Manage all</Link>
        </Button>
      </div>

      {recent.length === 0 ? (
        <div className="mt-6 rounded-lg border border-dashed border-line-strong p-10 text-center">
          <p className="text-muted">No videos yet.</p>
          <Button asChild className="mt-4 font-semibold">
            <Link to="/admin/upload">Upload your first video</Link>
          </Button>
        </div>
      ) : (
        <div className="mt-4 overflow-hidden rounded-lg border border-line">
          {recent.map((video, index) => (
            <Link
              key={video.id}
              to="/watch/$id"
              params={{ id: String(video.id) }}
              className={`flex items-center gap-4 px-4 py-3 transition-colors hover:bg-panel ${
                index > 0 ? "border-t border-line" : ""
              }`}
            >
              <span className="w-6 text-xs tabular-nums text-dim">{String(index + 1).padStart(2, "0")}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{video.title}</p>
                <p className="text-xs text-faint">
                  {video.category} · {formatViews(video.views)} views · {formatDate(video.createdAt)}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  video.published ? "bg-foreground text-background" : "border border-line-strong text-faint"
                }`}
              >
                {video.published ? "Live" : "Hidden"}
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
