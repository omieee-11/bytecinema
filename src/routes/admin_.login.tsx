import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { KeyRound, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import mark from "@/assets/mark.png";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useVault } from "@/lib/vault";

export const Route = createFileRoute("/admin_/login")({ component: AdminLogin });

function AdminLogin() {
  const navigate = useNavigate();
  const ready = useVault((state) => state.ready);
  const needsSetup = useVault((state) => state.needsSetup);
  const authenticated = useVault((state) => state.authenticated);
  const setupPassword = useVault((state) => state.setupPassword);
  const login = useVault((state) => state.login);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (ready && authenticated) void navigate({ to: "/admin", replace: true });
  }, [ready, authenticated, navigate]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    if (needsSetup && password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setBusy(true);
    try {
      if (needsSetup) await setupPassword(password);
      else await login(password);
      void navigate({ to: "/admin", replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 text-foreground">
      <div className="w-full max-w-sm">
        <Link to="/" className="flex items-center gap-3">
          <img src={mark} alt="" className="h-9 w-9 rounded-md" draggable={false} />
          <span className="font-display text-xl">StreamVault</span>
        </Link>

        <div className="mt-10 rounded-lg border border-line bg-surface p-8">
          <div className="flex h-11 w-11 items-center justify-center rounded-full bg-foreground text-background">
            {needsSetup ? <KeyRound className="h-5 w-5" aria-hidden /> : <ShieldCheck className="h-5 w-5" aria-hidden />}
          </div>
          <h1 className="font-display mt-5 text-2xl">
            {needsSetup ? "Create your admin password" : "Admin access"}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-faint">
            {needsSetup
              ? "First time on this device? Choose the password that protects your admin panel. You will use it for every future login here."
              : "Enter your admin password to manage videos, categories and site settings."}
          </p>

          {!ready ? (
            <div className="mt-6 space-y-3">
              <div className="h-11 animate-pulse rounded-md bg-skeleton" />
              <div className="h-11 animate-pulse rounded-md bg-skeleton" />
            </div>
          ) : (
            <form onSubmit={submit} className="mt-6 space-y-4">
              <div className="space-y-2">
                <Label htmlFor="password">{needsSetup ? "New password (min 6 characters)" : "Password"}</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  minLength={needsSetup ? 6 : 1}
                  autoComplete={needsSetup ? "new-password" : "current-password"}
                />
              </div>
              {needsSetup && (
                <div className="space-y-2">
                  <Label htmlFor="confirm">Repeat password</Label>
                  <Input
                    id="confirm"
                    type="password"
                    value={confirm}
                    onChange={(event) => setConfirm(event.target.value)}
                    required
                    minLength={6}
                    autoComplete="new-password"
                  />
                </div>
              )}
              {error && (
                <p className="rounded-md border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger">{error}</p>
              )}
              <Button type="submit" disabled={busy} className="w-full font-semibold">
                {busy ? "Please wait…" : needsSetup ? "Create password & enter" : "Enter admin panel"}
              </Button>
            </form>
          )}
        </div>

        <p className="mt-6 text-center text-sm text-dim">
          <Link to="/" className="hover:text-foreground">
            ← Back to the public site
          </Link>
        </p>
      </div>
    </div>
  );
}
