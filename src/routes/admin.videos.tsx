import { Link, createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Pencil, Search, Star, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatDate, formatDuration, formatSize, formatViews } from "@/lib/format";
import { useVault, type Video } from "@/lib/vault";

export const Route = createFileRoute("/admin/videos")({ component: AdminVideos });

function AdminVideos() {
  const videos = useVault((state) => state.videos);
  const updateVideo = useVault((state) => state.updateVideo);
  const removeVideo = useVault((state) => state.removeVideo);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Video | null>(null);
  const [deleting, setDeleting] = useState<Video | null>(null);
  const [form, setForm] = useState({ title: "", description: "", category: "" });
  const [published, setPublished] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const categories = useMemo(
    () => [...new Set(videos.map((video) => video.category))].sort(),
    [videos],
  );
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...videos]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((video) => !q || video.title.toLowerCase().includes(q) || video.category.toLowerCase().includes(q));
  }, [videos, query]);

  useEffect(() => {
    document.title = "Videos · Admin";
  }, []);

  const openEdit = (video: Video) => {
    setEditing(video);
    setForm({ title: video.title, description: video.description ?? "", category: video.category });
    setPublished(video.published);
    setFeatured(video.featured);
    setError(null);
  };

  const saveEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (!editing) return;
    setSaving(true);
    setError(null);
    try {
      await updateVideo({
        id: editing.id,
        title: form.title.trim(),
        description: form.description.trim() || null,
        category: form.category.trim() || "General",
        published,
        featured,
      });
      setEditing(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl">Videos</h1>
          <p className="mt-2 text-sm text-faint">Edit details, publish or hide, feature, or remove videos.</p>
        </div>
        <Button asChild className="font-semibold">
          <Link to="/admin/upload">Upload new</Link>
        </Button>
      </div>

      <div className="relative mt-6 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by title or category…"
          className="pl-10"
        />
      </div>

      {filtered.length === 0 ? (
        <p className="mt-10 text-center text-sm text-faint">
          {videos.length ? "No videos match your search." : "No videos yet — upload your first one."}
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-lg border border-line">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs uppercase tracking-wider text-faint">
                <th className="px-4 py-3 font-medium">Video</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Views</th>
                <th className="px-4 py-3 font-medium">Size</th>
                <th className="px-4 py-3 font-medium">Added</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((video) => (
                <tr key={video.id} className="border-b border-hover last:border-0 hover:bg-panel">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="relative h-12 w-20 shrink-0 overflow-hidden rounded bg-skeleton">
                        {video.posterUrl && <img src={video.posterUrl} alt="" className="h-full w-full object-cover" />}
                        <span className="absolute bottom-0.5 right-0.5 rounded bg-background/80 px-1 text-[10px] tabular-nums">
                          {formatDuration(video.duration)}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="flex max-w-[260px] items-center gap-1.5 truncate font-medium">
                          {video.title}
                          {video.featured && <Star className="h-3.5 w-3.5 shrink-0" fill="currentColor" aria-hidden />}
                        </p>
                        <p className="text-xs text-faint">#{video.id}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted">{video.category}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                        video.published ? "bg-foreground text-background" : "border border-line-strong text-faint"
                      }`}
                    >
                      {video.published ? "Live" : "Hidden"}
                    </span>
                  </td>
                  <td className="px-4 py-3 tabular-nums text-muted">{formatViews(video.views)}</td>
                  <td className="px-4 py-3 tabular-nums text-muted">{formatSize(video.size)}</td>
                  <td className="px-4 py-3 text-muted">{formatDate(video.createdAt)}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-1">
                      <Button asChild variant="ghost" size="icon" aria-label={`Open ${video.title}`}>
                        <Link to="/watch/$id" params={{ id: String(video.id) }} target="_blank">
                          <ExternalLink className="h-4 w-4" aria-hidden />
                        </Link>
                      </Button>
                      <Button variant="ghost" size="icon" aria-label={`Edit ${video.title}`} onClick={() => openEdit(video)}>
                        <Pencil className="h-4 w-4" aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={`Delete ${video.title}`}
                        className="hover:text-danger"
                        onClick={() => setDeleting(video)}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={!!editing} onOpenChange={(open) => !open && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit video</DialogTitle>
          </DialogHeader>
          <form onSubmit={saveEdit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title</Label>
              <Input id="edit-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-desc">Description</Label>
              <Textarea
                id="edit-desc"
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                rows={3}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-cat">Category</Label>
              <Input
                id="edit-cat"
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
                list="category-suggestions"
                required
              />
              <datalist id="category-suggestions">
                {categories.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
            <div className="flex min-h-11 items-center justify-between rounded-md border border-line px-4 py-3">
              <Label htmlFor="edit-published">Visible on public site</Label>
              <Switch id="edit-published" checked={published} onCheckedChange={setPublished} />
            </div>
            <div className="flex min-h-11 items-center justify-between rounded-md border border-line px-4 py-3">
              <Label htmlFor="edit-featured">Feature in hero (pinned to top)</Label>
              <Switch id="edit-featured" checked={featured} onCheckedChange={setFeatured} />
            </div>
            {error && <p className="rounded-md border border-danger-line bg-danger-bg px-3 py-2 text-sm text-danger">{error}</p>}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="font-semibold">
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && setDeleting(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this video?</AlertDialogTitle>
            <AlertDialogDescription>
              “{deleting?.title}” and its stored file will be permanently removed from this device. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleting) void removeVideo(deleting.id);
                setDeleting(null);
              }}
            >
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
