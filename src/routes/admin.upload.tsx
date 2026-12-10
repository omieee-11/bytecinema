import { Link, createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, CloudUpload, FileVideo, Link2, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatSize } from "@/lib/format";
import { useVault } from "@/lib/vault";

export const Route = createFileRoute("/admin/upload")({ component: AdminUpload });

const MAX_SIZE = 100 * 1024 * 1024;

type Stage =
  | { step: "pick" }
  | { step: "details"; file: File }
  | { step: "uploading"; file: File; progress: number; label: string }
  | { step: "done"; id: number; title: string }
  | { step: "error"; message: string };

function probeVideo(file: File): Promise<{ duration: number; poster: Blob | null }> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    video.preload = "auto";
    video.src = url;

    const finish = (duration: number, poster: Blob | null) => {
      URL.revokeObjectURL(url);
      resolve({ duration: Math.round(duration || 0), poster });
    };

    const timer = window.setTimeout(() => finish(0, null), 8000);
    video.addEventListener("error", () => {
      window.clearTimeout(timer);
      finish(0, null);
    });
    video.addEventListener("loadedmetadata", () => {
      const duration = video.duration;
      video.currentTime = duration > 2 ? Math.min(1, duration * 0.1) : 0;
    });
    video.addEventListener("seeked", () => {
      window.clearTimeout(timer);
      try {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 640;
        canvas.height = video.videoHeight || 360;
        const ctx = canvas.getContext("2d");
        if (!ctx) return finish(video.duration, null);
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => finish(video.duration, blob), "image/jpeg", 0.82);
      } catch {
        finish(video.duration, null);
      }
    });
  });
}

async function readWithProgress(file: File, onProgress: (pct: number) => void) {
  const reader = file.stream().getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      onProgress(file.size ? Math.round((loaded / file.size) * 100) : 100);
    }
  }
  return new Blob(chunks as BlobPart[], { type: file.type || "video/mp4" });
}

function AdminUpload() {
  const createLocal = useVault((state) => state.createLocal);
  const inputRef = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<Stage>({ step: "pick" });
  const [dragging, setDragging] = useState(false);
  const [form, setForm] = useState({ title: "", description: "", category: "General" });
  const [published, setPublished] = useState(true);
  const [meta, setMeta] = useState<{ duration: number; poster: Blob | null } | null>(null);

  useEffect(() => {
    document.title = "Upload · Admin";
  }, []);

  const pickFile = async (file: File | undefined | null) => {
    if (!file) return;
    if (!file.type.startsWith("video/")) {
      setStage({ step: "error", message: "That does not look like a video file." });
      return;
    }
    setStage({ step: "details", file });
    setForm((current) => ({
      ...current,
      title: current.title || file.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
    }));
    setMeta(null);
    setMeta(await probeVideo(file));
  };

  const reset = () => {
    setStage({ step: "pick" });
    setForm({ title: "", description: "", category: "General" });
    setPublished(true);
    setMeta(null);
    if (inputRef.current) inputRef.current.value = "";
  };

  const startUpload = async (event: FormEvent) => {
    event.preventDefault();
    if (stage.step !== "details") return;
    const file = stage.file;
    try {
      setStage({ step: "uploading", file, progress: 0, label: "Saving video on this device…" });
      const blob = await readWithProgress(file, (pct) =>
        setStage({ step: "uploading", file, progress: pct, label: "Saving video on this device…" }),
      );
      const created = await createLocal({
        file: blob,
        poster: meta?.poster ?? null,
        title: form.title.trim(),
        description: form.description.trim() || null,
        category: form.category.trim() || "General",
        duration: meta?.duration ?? 0,
        size: file.size,
        contentType: file.type || "video/mp4",
        published,
      });
      setStage({ step: "done", id: created.id, title: form.title.trim() });
    } catch (err) {
      setStage({ step: "error", message: err instanceof Error ? err.message : "Upload failed" });
    }
  };

  return (
    <div>
      <h1 className="font-display text-3xl">Upload a video</h1>
      <p className="mt-2 max-w-xl text-sm text-faint">
        Videos up to 100 MB. A poster frame and duration are captured automatically. Uploads stay on this
        device, so the library is private to this browser.
      </p>

      <input
        ref={inputRef}
        type="file"
        accept="video/*"
        className="hidden"
        aria-label="Choose video file"
        onChange={(event) => {
          void pickFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      <div className="mt-8 max-w-2xl">
        {(stage.step === "pick" || stage.step === "error") && (
          <>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event: DragEvent) => {
                event.preventDefault();
                setDragging(false);
                void pickFile(event.dataTransfer.files?.[0]);
              }}
              className={`flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-16 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/70 ${
                dragging ? "border-foreground bg-panel" : "border-line-strong bg-surface hover:border-line-hover"
              }`}
            >
              <CloudUpload className="h-10 w-10 text-faint" aria-hidden />
              <p className="font-display mt-4 text-xl">Drop your video here</p>
              <p className="mt-1 text-sm text-faint">or click to browse — MP4, WebM, MOV up to 100 MB</p>
            </button>
            {stage.step === "error" && (
              <>
                <p className="mt-4 rounded-md border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger">
                  {stage.message}
                </p>
                <Button variant="outline" onClick={reset} className="mt-4">
                  <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
                  Try again
                </Button>
              </>
            )}
          </>
        )}

        {stage.step === "details" && (
          <form onSubmit={startUpload} className="space-y-5">
            <div className="flex items-center gap-3 rounded-lg border border-line bg-surface px-4 py-3">
              <FileVideo className="h-5 w-5 shrink-0 text-faint" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{stage.file.name}</p>
                <p className="text-xs text-faint">
                  {formatSize(stage.file.size)}
                  {stage.file.size > MAX_SIZE && " — exceeds the 100 MB limit"}
                  {meta ? ` · ${meta.duration}s detected` : " · probing…"}
                </p>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="up-title">Title</Label>
              <Input id="up-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required />
            </div>
            <div className="space-y-2">
              <Label htmlFor="up-desc">Description</Label>
              <Textarea
                id="up-desc"
                value={form.description}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                rows={3}
                placeholder="What is this video about?"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="up-cat">Category</Label>
              <Input
                id="up-cat"
                value={form.category}
                onChange={(event) => setForm({ ...form, category: event.target.value })}
                required
              />
            </div>
            <div className="flex min-h-11 items-center justify-between rounded-md border border-line px-4 py-3">
              <Label htmlFor="up-published">Publish immediately</Label>
              <Switch id="up-published" checked={published} onCheckedChange={setPublished} />
            </div>
            <div className="flex flex-wrap gap-3">
              <Button type="submit" disabled={stage.file.size > MAX_SIZE} className="font-semibold">
                {stage.file.size > MAX_SIZE ? "File too large" : "Upload video"}
              </Button>
              <Button type="button" variant="outline" onClick={reset}>
                Cancel
              </Button>
            </div>
          </form>
        )}

        {stage.step === "uploading" && (
          <div className="rounded-lg border border-line bg-surface p-8">
            <p className="text-sm text-muted">{stage.label}</p>
            <p className="font-display mt-2 text-3xl tabular-nums">{stage.progress}%</p>
            <Progress value={stage.progress} className="mt-4" />
            <p className="mt-2 truncate text-xs text-dim">{stage.file.name}</p>
          </div>
        )}

        {stage.step === "done" && (
          <div className="rounded-lg border border-line bg-surface p-8 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10" aria-hidden />
            <p className="font-display mt-4 text-2xl">“{stage.title}” is in the library</p>
            <p className="mt-2 text-sm text-faint">
              {published ? "Anyone using this browser can watch it on the public site." : "It is saved, but hidden from the public site."}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <Button asChild className="font-semibold">
                <Link to="/watch/$id" params={{ id: String(stage.id) }}>
                  <Link2 className="mr-2 h-4 w-4" aria-hidden />
                  Watch it now
                </Link>
              </Button>
              <Button variant="outline" onClick={reset}>
                <RotateCcw className="mr-2 h-4 w-4" aria-hidden />
                Upload another
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
