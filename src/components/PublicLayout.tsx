import { Link } from "@tanstack/react-router";
import { Lock } from "lucide-react";
import type { ReactNode } from "react";
import mark from "@/assets/mark.png";
import { useVault } from "@/lib/vault";

export default function PublicLayout({ children }: { children: ReactNode }) {
  const site = useVault((state) => state.settings);

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="sticky top-0 z-40 border-b border-line bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link to="/" className="flex items-center gap-3">
            <img src={mark} alt="" className="h-8 w-8 rounded-md" draggable={false} />
            <span className="font-display text-lg tracking-tight">{site.siteName}</span>
          </Link>
          <nav className="flex items-center gap-1 sm:gap-2">
            <Link
              to="/"
              className="rounded-md px-3 py-2 text-sm text-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70"
            >
              Browse
            </Link>
            <Link
              to="/admin"
              className="flex min-h-11 items-center gap-1.5 rounded-md border border-line-strong px-3 text-sm text-muted hover:border-line-hover hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden />
              Admin
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-sm text-faint">
            {site.siteName} — {site.tagline}
          </p>
          <p className="text-xs text-dim">All videos stream in-browser only. Downloading is disabled.</p>
        </div>
      </footer>
    </div>
  );
}
