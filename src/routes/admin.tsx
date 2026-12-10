import { Link, Navigate, Outlet, createFileRoute, useNavigate, useRouterState } from "@tanstack/react-router";
import { Clapperboard, ExternalLink, Film, LayoutDashboard, LogOut, Settings, Upload } from "lucide-react";
import { useEffect } from "react";
import mark from "@/assets/mark.png";
import { Button } from "@/components/ui/button";
import { useVault } from "@/lib/vault";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({ component: AdminLayout });

const NAV = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/videos", label: "Videos", icon: Film, end: false },
  { to: "/admin/upload", label: "Upload", icon: Upload, end: false },
  { to: "/admin/settings", label: "Settings", icon: Settings, end: false },
] as const;

function AdminLayout() {
  const ready = useVault((state) => state.ready);
  const needsSetup = useVault((state) => state.needsSetup);
  const authenticated = useVault((state) => state.authenticated);
  const logout = useVault((state) => state.logout);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  useEffect(() => {
    document.title = "Admin · StreamVault";
  }, []);

  if (!ready) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background text-foreground">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-line-strong border-t-foreground" />
      </div>
    );
  }

  if (needsSetup || !authenticated) return <Navigate to="/admin/login" replace />;

  const signOut = () => {
    logout();
    void navigate({ to: "/admin/login", replace: true });
  };

  return (
    <div className="min-h-dvh bg-background text-foreground lg:flex">
      <aside className="border-b border-line lg:sticky lg:top-0 lg:w-60 lg:self-start lg:border-b-0 lg:border-r lg:min-h-dvh">
        <div className="flex h-full flex-col">
          <div className="flex items-center px-5 py-5">
            <Link to="/admin" className="flex items-center gap-3">
              <img src={mark} alt="" className="h-8 w-8 rounded-md" draggable={false} />
              <span className="font-display text-lg">Admin</span>
            </Link>
          </div>
          <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-col lg:px-3 lg:py-2">
            {NAV.map(({ to, label, icon: Icon, end }) => {
              const active = isActive(pathname, to, end);
              return (
                <Link
                  key={to}
                  to={to}
                  className={cn(
                    "flex min-h-11 shrink-0 items-center gap-3 rounded-md px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70",
                    active ? "bg-foreground font-semibold text-background" : "text-muted hover:bg-hover hover:text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto hidden flex-col gap-1 p-3 lg:flex">
            <Button asChild variant="outline" className="justify-start">
              <Link to="/">
                <ExternalLink className="mr-2 h-4 w-4" aria-hidden />
                View public site
              </Link>
            </Button>
            <Button variant="outline" onClick={signOut} className="justify-start">
              <LogOut className="mr-2 h-4 w-4" aria-hidden />
              Log out
            </Button>
          </div>
        </div>
      </aside>

      <div className="flex items-center gap-2 border-b border-line px-4 py-2 lg:hidden">
        <Button asChild variant="outline" size="sm">
          <Link to="/">
            <Clapperboard className="mr-1.5 h-3.5 w-3.5" aria-hidden />
            Public site
          </Link>
        </Button>
        <Button variant="outline" size="sm" onClick={signOut}>
          <LogOut className="mr-1.5 h-3.5 w-3.5" aria-hidden />
          Log out
        </Button>
      </div>

      <main className="flex-1 px-4 py-8 sm:px-8 lg:px-10 lg:py-10">
        <div className="mx-auto max-w-5xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function isActive(pathname: string, to: string, end: boolean) {
  const path = pathname.replace(/\/$/, "") || "/";
  const target = to.replace(/\/$/, "") || "/";
  if (end) return path === target;
  return path === target || path.startsWith(`${target}/`);
}

