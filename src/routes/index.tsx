import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowRight, Clapperboard, Search } from "lucide-react";
import { useMemo, useState } from "react";
import PublicLayout from "@/components/PublicLayout";
import VideoCard from "@/components/VideoCard";
import { Button } from "@/components/ui/button";
import { publicVideos, useVault } from "@/lib/vault";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  const ready = useVault((state) => state.ready);
  const error = useVault((state) => state.error);
  const videos = useVault((state) => state.videos);
  const site = useVault((state) => state.settings);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string | null>(null);

  const published = useMemo(() => publicVideos(videos), [videos]);
  const categories = useMemo(
    () => [...new Set(published.map((video) => video.category))].sort(),
    [published],
  );
  const hero = published.find((video) => video.featured) ?? published[0] ?? null;
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return published.filter((video) => {
      if (category && video.category !== category) return false;
      if (!q) return true;
      return (
        video.title.toLowerCase().includes(q) ||
        (video.description ?? "").toLowerCase().includes(q) ||
        video.category.toLowerCase().includes(q)
      );
    });
  }, [published, query, category]);

  return (
    <PublicLayout>
      <section className="relative overflow-hidden border-b border-line">
        <div className="absolute inset-0">
          {hero?.posterUrl && (
            <img
              src={hero.posterUrl}
              alt=""
              className="h-full w-full scale-105 object-cover opacity-30"
              draggable={false}
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-background/30" />
        </div>
        <div className="relative mx-auto flex max-w-7xl flex-col justify-end px-4 pb-14 pt-24 sm:px-6 sm:pb-20 sm:pt-32">
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-muted">{site.tagline}</p>
          <h1 className="font-display-tight mt-4 max-w-3xl text-4xl sm:text-6xl">{site.heroTitle}</h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">{site.heroSubtitle}</p>
          {hero && (
            <div className="mt-8">
              <Button asChild size="lg" className="rounded-full px-7 font-semibold">
                <Link to="/watch/$id" params={{ id: String(hero.id) }}>
                  <Clapperboard className="mr-2 h-4 w-4" aria-hidden />
                  Watch now — {hero.title}
                  <ArrowRight className="ml-2 h-4 w-4" aria-hidden />
                </Link>
              </Button>
            </div>
          )}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-2xl">The Library</h2>
          <div className="relative w-full sm:w-80">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint"
              aria-hidden
            />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search videos…"
              aria-label="Search videos"
              className="h-11 w-full rounded-full border border-line-strong bg-panel pl-10 pr-4 text-sm text-foreground placeholder:text-dim focus:border-faint focus:outline-none focus:ring-2 focus:ring-ring/30"
            />
          </div>
        </div>

        {categories.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-2">
            <FilterChip active={category === null} onClick={() => setCategory(null)}>
              All
            </FilterChip>
            {categories.map((name) => (
              <FilterChip
                key={name}
                active={category === name}
                onClick={() => setCategory(category === name ? null : name)}
              >
                {name}
              </FilterChip>
            ))}
          </div>
        )}

        {!ready ? (
          <div className="mt-10 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="animate-pulse">
                <div className="aspect-video rounded-md bg-raised" />
                <div className="mt-3 h-4 w-2/3 rounded bg-skeleton" />
                <div className="mt-2 h-3 w-1/3 rounded bg-hover" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="mt-16 text-center">
            <p className="text-muted">The library could not be loaded.</p>
            <Button variant="outline" className="mt-4" onClick={() => window.location.reload()}>
              Retry
            </Button>
          </div>
        ) : filtered.length === 0 ? (
          <div className="mt-16 flex flex-col items-center text-center">
            <Clapperboard className="h-10 w-10 text-ghost" aria-hidden />
            <p className="mt-4 font-display text-xl">Nothing here yet</p>
            <p className="mt-2 max-w-sm text-sm text-faint">
              {published.length > 0
                ? "No videos match your search. Try another word or category."
                : "Videos you publish from the admin panel will appear here for everyone on this device to watch."}
            </p>
            {published.length === 0 && (
              <Button asChild variant="outline" className="mt-6">
                <Link to="/admin">Open admin panel</Link>
              </Button>
            )}
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-x-5 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((video, index) => (
              <VideoCard key={video.id} video={video} index={index} />
            ))}
          </div>
        )}
      </section>
    </PublicLayout>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`min-h-11 rounded-full border px-4 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70 ${
        active
          ? "border-foreground bg-foreground text-background"
          : "border-line-strong text-muted hover:border-line-hover hover:text-foreground"
      }`}
    >
      {children}
    </button>
  );
}
