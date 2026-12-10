import { createFileRoute } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_SETTINGS, useVault, type SiteSettings } from "@/lib/vault";

export const Route = createFileRoute("/admin/settings")({ component: AdminSettings });

function AdminSettings() {
  const settings = useVault((state) => state.settings);
  const updateSettings = useVault((state) => state.updateSettings);
  const changePassword = useVault((state) => state.changePassword);

  const [siteForm, setSiteForm] = useState<SiteSettings>(DEFAULT_SETTINGS);
  const [siteSaved, setSiteSaved] = useState(false);
  const [siteBusy, setSiteBusy] = useState(false);
  const [siteError, setSiteError] = useState<string | null>(null);

  const [pwForm, setPwForm] = useState({ current: "", next: "", confirm: "" });
  const [pwSaved, setPwSaved] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  useEffect(() => {
    setSiteForm(settings);
  }, [settings]);

  useEffect(() => {
    document.title = "Settings · Admin";
  }, []);

  const saveSite = async (event: FormEvent) => {
    event.preventDefault();
    setSiteBusy(true);
    setSiteError(null);
    setSiteSaved(false);
    try {
      await updateSettings(siteForm);
      setSiteSaved(true);
    } catch (err) {
      setSiteError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSiteBusy(false);
    }
  };

  const savePassword = async (event: FormEvent) => {
    event.preventDefault();
    setPwError(null);
    setPwSaved(false);
    if (pwForm.next.length < 6) {
      setPwError("New password must be at least 6 characters");
      return;
    }
    if (pwForm.next !== pwForm.confirm) {
      setPwError("New passwords do not match");
      return;
    }
    setPwBusy(true);
    try {
      await changePassword(pwForm.current, pwForm.next);
      setPwForm({ current: "", next: "", confirm: "" });
      setPwSaved(true);
    } catch (err) {
      setPwError(err instanceof Error ? err.message : "Change failed");
    } finally {
      setPwBusy(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <h1 className="font-display text-3xl">Settings</h1>
      <p className="mt-2 text-sm text-faint">Your site name, hero text and admin password — no code required.</p>

      <form onSubmit={saveSite} className="mt-8 space-y-5">
        <h2 className="font-display text-xl">Site identity</h2>
        <Field label="Site name" id="set-name">
          <Input
            id="set-name"
            value={siteForm.siteName}
            onChange={(event) => setSiteForm({ ...siteForm, siteName: event.target.value })}
            required
          />
        </Field>
        <Field label="Tagline (shown in header and footer)" id="set-tagline">
          <Input
            id="set-tagline"
            value={siteForm.tagline}
            onChange={(event) => setSiteForm({ ...siteForm, tagline: event.target.value })}
          />
        </Field>
        <Field label="Hero heading (big text on the home page)" id="set-hero">
          <Input
            id="set-hero"
            value={siteForm.heroTitle}
            onChange={(event) => setSiteForm({ ...siteForm, heroTitle: event.target.value })}
          />
        </Field>
        <Field label="Hero subtitle" id="set-hero-sub">
          <Textarea
            id="set-hero-sub"
            value={siteForm.heroSubtitle}
            onChange={(event) => setSiteForm({ ...siteForm, heroSubtitle: event.target.value })}
            rows={2}
          />
        </Field>
        {siteError && <p className="rounded-md border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger">{siteError}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={siteBusy} className="font-semibold">
            {siteBusy ? "Saving…" : "Save site settings"}
          </Button>
          {siteSaved && (
            <span className="inline-flex items-center gap-1.5 text-sm">
              <Check className="h-4 w-4" aria-hidden /> Saved
            </span>
          )}
        </div>
      </form>

      <Separator className="my-10" />

      <form onSubmit={savePassword} className="space-y-5">
        <h2 className="font-display text-xl">Change admin password</h2>
        <p className="text-sm text-faint">Changing the password signs out every other session on this device.</p>
        <Field label="Current password" id="pw-current">
          <Input
            id="pw-current"
            type="password"
            value={pwForm.current}
            onChange={(event) => setPwForm({ ...pwForm, current: event.target.value })}
            required
            autoComplete="current-password"
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="New password" id="pw-next">
            <Input
              id="pw-next"
              type="password"
              value={pwForm.next}
              onChange={(event) => setPwForm({ ...pwForm, next: event.target.value })}
              required
              minLength={6}
              autoComplete="new-password"
            />
          </Field>
          <Field label="Repeat new password" id="pw-confirm">
            <Input
              id="pw-confirm"
              type="password"
              value={pwForm.confirm}
              onChange={(event) => setPwForm({ ...pwForm, confirm: event.target.value })}
              required
              minLength={6}
              autoComplete="new-password"
            />
          </Field>
        </div>
        {pwError && <p className="rounded-md border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger">{pwError}</p>}
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={pwBusy} className="font-semibold">
            {pwBusy ? "Updating…" : "Update password"}
          </Button>
          {pwSaved && (
            <span className="inline-flex items-center gap-1.5 text-sm">
              <Check className="h-4 w-4" aria-hidden /> Password updated
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
    </div>
  );
}
