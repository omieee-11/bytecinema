import { create } from "zustand";

export type SiteSettings = {
  siteName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
};

export type StoredVideo = {
  id: number;
  title: string;
  description: string | null;
  category: string;
  duration: number;
  size: number;
  contentType: string;
  published: boolean;
  featured: boolean;
  views: number;
  createdAt: string;
  kind: "file" | "local";
  src: string | null;
  posterStatic: string | null;
  hasPosterBlob: boolean;
};

export type Video = StoredVideo & { posterUrl: string | null };

type PasswordRecord = { salt: string; hash: string; version: number };
type Session = { version: number; exp: number };

export const DEFAULT_SETTINGS: SiteSettings = {
  siteName: "StreamVault",
  tagline: "A private cinema, open to everyone.",
  heroTitle: "Watch. Share. No downloads.",
  heroSubtitle:
    "Every film here streams in your browser only — there is nothing to save, only something to watch.",
};

const SESSION_KEY = "sv_admin_session";
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

const SEED: StoredVideo[] = [
  {
    id: 1,
    title: "Big Buck Bunny",
    description:
      "A giant rabbit with a short temper takes on three bullying rodents. Trailer from the Peach open movie by the Blender Foundation.",
    category: "Animation",
    duration: 33,
    size: 11053871,
    contentType: "video/mp4",
    published: true,
    featured: true,
    views: 24180,
    createdAt: "2026-10-02T16:00:00.000Z",
    kind: "file",
    src: "/films/bunny-trailer.mp4",
    posterStatic: "/films/bunny.jpg",
    hasPosterBlob: false,
  },
  {
    id: 2,
    title: "Sintel",
    description:
      "A lonely young woman and a baby dragon. Trailer for the Durian open movie by the Blender Foundation.",
    category: "Fantasy",
    duration: 52,
    size: 4372373,
    contentType: "video/mp4",
    published: true,
    featured: false,
    views: 16340,
    createdAt: "2026-10-18T16:00:00.000Z",
    kind: "file",
    src: "/films/sintel-trailer.mp4",
    posterStatic: "/films/sintel.jpg",
    hasPosterBlob: false,
  },
  {
    id: 3,
    title: "Drift",
    description: "A quiet underwater pass through a bloom of jellyfish. Ten seconds, nothing to keep — only something to watch.",
    category: "Ocean",
    duration: 10,
    size: 3654391,
    contentType: "video/mp4",
    published: true,
    featured: false,
    views: 9022,
    createdAt: "2026-11-06T16:00:00.000Z",
    kind: "file",
    src: "/films/drift.mp4",
    posterStatic: "/films/drift.jpg",
    hasPosterBlob: false,
  },
  {
    id: 4,
    title: "Flower Study",
    description: "A close, still look at a single bloom. Five seconds of color, then it's gone.",
    category: "Nature",
    duration: 5,
    size: 1128375,
    contentType: "video/mp4",
    published: true,
    featured: false,
    views: 5110,
    createdAt: "2026-11-21T16:00:00.000Z",
    kind: "file",
    src: "/films/flower.mp4",
    posterStatic: "/films/flower.jpg",
    hasPosterBlob: false,
  },
];

const playbackUrls = new Map<number, string>();
const posterBlobUrls = new Map<number, string>();

let dbPromise: Promise<IDBDatabase> | null = null;
let boot: Promise<void> | null = null;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("streamvault", 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
      if (!db.objectStoreNames.contains("videos")) db.createObjectStore("videos", { keyPath: "id" });
      if (!db.objectStoreNames.contains("files")) db.createObjectStore("files");
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("Could not open the library"));
  });
}

function getDb() {
  if (!dbPromise) {
    dbPromise = openDb().catch((err) => {
      dbPromise = null;
      throw err;
    });
  }
  return dbPromise;
}

function idbReq<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB request failed"));
  });
}

async function kvGet<T>(key: string): Promise<T | undefined> {
  const db = await getDb();
  const tx = db.transaction("kv", "readonly");
  const value = await idbReq(tx.objectStore("kv").get(key));
  return value as T | undefined;
}

async function kvSet(key: string, value: unknown) {
  const db = await getDb();
  const tx = db.transaction("kv", "readwrite");
  await idbReq(tx.objectStore("kv").put(value, key));
}

async function videoAll(): Promise<StoredVideo[]> {
  const db = await getDb();
  const tx = db.transaction("videos", "readonly");
  const rows = await idbReq(tx.objectStore("videos").getAll());
  return (rows as StoredVideo[]) ?? [];
}

async function videoPut(video: StoredVideo) {
  const db = await getDb();
  const tx = db.transaction("videos", "readwrite");
  await idbReq(tx.objectStore("videos").put(video));
}

async function videoDelete(id: number) {
  const db = await getDb();
  const tx = db.transaction("videos", "readwrite");
  await idbReq(tx.objectStore("videos").delete(id));
}

async function fileGet(key: string): Promise<Blob | undefined> {
  const db = await getDb();
  const tx = db.transaction("files", "readonly");
  const value = await idbReq(tx.objectStore("files").get(key));
  return value instanceof Blob ? value : undefined;
}

async function filePut(key: string, value: Blob) {
  const db = await getDb();
  const tx = db.transaction("files", "readwrite");
  try {
    await idbReq(tx.objectStore("files").put(value, key));
  } catch (err) {
    if (err instanceof DOMException && (err.name === "QuotaExceededError" || err.name === "NS_ERROR_DOM_QUOTA_REACHED")) {
      throw new Error("Storage quota exceeded — delete old videos to free space.");
    }
    throw err;
  }
}

async function fileDelete(key: string) {
  const db = await getDb();
  const tx = db.transaction("files", "readwrite");
  await idbReq(tx.objectStore("files").delete(key));
}

function bufToHex(buf: ArrayBuffer | Uint8Array) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function hexToBytes(hex: string) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function safeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function derive(password: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: 120_000, hash: "SHA-256" },
    key,
    256,
  );
  return bufToHex(bits);
}

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const session = JSON.parse(raw) as Session;
    if (!session || typeof session.version !== "number" || typeof session.exp !== "number") return null;
    if (session.exp < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}

function writeSession(version: number) {
  const session: Session = { version, exp: Date.now() + SESSION_MS };
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

function strip(video: Video): StoredVideo {
  const { posterUrl: _posterUrl, ...stored } = video;
  return stored;
}

async function hydrate(stored: StoredVideo[]): Promise<Video[]> {
  const videos: Video[] = [];
  for (const row of stored) {
    let posterUrl = row.posterStatic;
    if (row.hasPosterBlob) {
      const existing = posterBlobUrls.get(row.id);
      if (existing) {
        posterUrl = existing;
      } else {
        const blob = await fileGet(`poster:${row.id}`);
        if (blob) {
          posterUrl = URL.createObjectURL(blob);
          posterBlobUrls.set(row.id, posterUrl);
        }
      }
    }
    videos.push({ ...row, posterUrl });
  }
  return videos.sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id - a.id);
}

function authFrom(password: PasswordRecord | undefined) {
  const needsSetup = !password;
  const session = readSession();
  const authenticated = !!password && !!session && session.version === password.version;
  if (!authenticated) clearSession();
  return { needsSetup, authenticated };
}

type VaultState = {
  ready: boolean;
  error: string | null;
  videos: Video[];
  settings: SiteSettings;
  needsSetup: boolean;
  authenticated: boolean;
  init: () => Promise<void>;
  setupPassword: (password: string) => Promise<void>;
  login: (password: string) => Promise<void>;
  logout: () => void;
  changePassword: (current: string, next: string) => Promise<void>;
  updateSettings: (next: SiteSettings) => Promise<void>;
  createLocal: (input: {
    file: Blob;
    poster: Blob | null;
    title: string;
    description: string | null;
    category: string;
    duration: number;
    size: number;
    contentType: string;
    published: boolean;
  }) => Promise<Video>;
  updateVideo: (input: {
    id: number;
    title: string;
    description: string | null;
    category: string;
    published: boolean;
    featured: boolean;
  }) => Promise<void>;
  removeVideo: (id: number) => Promise<void>;
  registerView: (id: number) => Promise<void>;
  playbackUrl: (id: number) => Promise<string>;
};

export const useVault = create<VaultState>((set, get) => ({
  ready: false,
  error: null,
  videos: [],
  settings: DEFAULT_SETTINGS,
  needsSetup: false,
  authenticated: false,

  init: () => {
    if (!boot) {
      boot = (async () => {
        const seeded = await kvGet<boolean>("seeded");
        if (!seeded) {
          for (const video of SEED) await videoPut(video);
          await kvSet("seeded", true);
        }
        const [rows, settings, password] = await Promise.all([
          videoAll(),
          kvGet<SiteSettings>("settings"),
          kvGet<PasswordRecord>("password"),
        ]);
        const auth = authFrom(password);
        set({
          ready: true,
          error: null,
          videos: await hydrate(rows),
          settings: settings?.siteName ? { ...DEFAULT_SETTINGS, ...settings } : DEFAULT_SETTINGS,
          needsSetup: auth.needsSetup,
          authenticated: auth.authenticated,
        });
      })().catch((err: unknown) => {
        boot = null;
        set({
          ready: true,
          error: err instanceof Error ? err.message : "The library could not be opened.",
        });
      });
    }
    return boot;
  },

  setupPassword: async (password) => {
    const existing = await kvGet<PasswordRecord>("password");
    if (existing) throw new Error("Password already set");
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const record: PasswordRecord = { salt: bufToHex(salt), hash: await derive(password, salt), version: 1 };
    await kvSet("password", record);
    writeSession(record.version);
    set({ needsSetup: false, authenticated: true });
  },

  login: async (password) => {
    const record = await kvGet<PasswordRecord>("password");
    if (!record) throw new Error("Create a password first");
    const hash = await derive(password, hexToBytes(record.salt));
    if (!safeEqual(hash, record.hash)) throw new Error("Wrong password");
    writeSession(record.version);
    set({ authenticated: true, needsSetup: false });
  },

  logout: () => {
    clearSession();
    set({ authenticated: false });
  },

  changePassword: async (current, next) => {
    const record = await kvGet<PasswordRecord>("password");
    if (!record) throw new Error("No password is set");
    const hash = await derive(current, hexToBytes(record.salt));
    if (!safeEqual(hash, record.hash)) throw new Error("Current password is wrong");
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const updated: PasswordRecord = {
      salt: bufToHex(salt),
      hash: await derive(next, salt),
      version: record.version + 1,
    };
    await kvSet("password", updated);
    writeSession(updated.version);
    set({ authenticated: true });
  },

  updateSettings: async (next) => {
    const settings: SiteSettings = {
      siteName: next.siteName.trim() || DEFAULT_SETTINGS.siteName,
      tagline: next.tagline.trim(),
      heroTitle: next.heroTitle.trim(),
      heroSubtitle: next.heroSubtitle.trim(),
    };
    await kvSet("settings", settings);
    set({ settings });
  },

  createLocal: async (input) => {
    const id = get().videos.reduce((max, video) => Math.max(max, video.id), 0) + 1;
    await filePut(`video:${id}`, input.file);
    let posterUrl: string | null = null;
    if (input.poster) {
      await filePut(`poster:${id}`, input.poster);
      posterUrl = URL.createObjectURL(input.poster);
      posterBlobUrls.set(id, posterUrl);
    }
    const stored: StoredVideo = {
      id,
      title: input.title,
      description: input.description,
      category: input.category,
      duration: input.duration,
      size: input.size,
      contentType: input.contentType,
      published: input.published,
      featured: false,
      views: 0,
      createdAt: new Date().toISOString(),
      kind: "local",
      src: null,
      posterStatic: null,
      hasPosterBlob: !!input.poster,
    };
    await videoPut(stored);
    const video: Video = { ...stored, posterUrl };
    set({ videos: [video, ...get().videos.filter((row) => row.id !== id)] });
    return video;
  },

  updateVideo: async (input) => {
    const current = get().videos.find((video) => video.id === input.id);
    if (!current) throw new Error("Video not found");
    const next: Video = {
      ...current,
      title: input.title,
      description: input.description,
      category: input.category,
      published: input.published,
      featured: input.featured,
    };
    await videoPut(strip(next));
    set({ videos: get().videos.map((video) => (video.id === input.id ? next : video)) });
  },

  removeVideo: async (id) => {
    const playback = playbackUrls.get(id);
    if (playback) {
      URL.revokeObjectURL(playback);
      playbackUrls.delete(id);
    }
    const poster = posterBlobUrls.get(id);
    if (poster) {
      URL.revokeObjectURL(poster);
      posterBlobUrls.delete(id);
    }
    await videoDelete(id);
    await fileDelete(`video:${id}`);
    await fileDelete(`poster:${id}`);
    set({ videos: get().videos.filter((video) => video.id !== id) });
  },

  registerView: async (id) => {
    const current = get().videos.find((video) => video.id === id && video.published);
    if (!current) return;
    const next = { ...current, views: current.views + 1 };
    set({ videos: get().videos.map((video) => (video.id === id ? next : video)) });
    await videoPut(strip(next));
  },

  playbackUrl: async (id) => {
    const video = get().videos.find((row) => row.id === id && row.published);
    if (!video) throw new Error("Video not found");
    if (video.kind === "file" && video.src) return video.src;
    const cached = playbackUrls.get(id);
    if (cached) return cached;
    const blob = await fileGet(`video:${id}`);
    if (!blob) throw new Error("This video file is missing.");
    const url = URL.createObjectURL(blob);
    playbackUrls.set(id, url);
    return url;
  },
}));

export function publicVideos(videos: Video[]) {
  return videos
    .filter((video) => video.published)
    .sort((a, b) => Number(b.featured) - Number(a.featured) || b.createdAt.localeCompare(a.createdAt));
}

export function libraryStats(videos: Video[]) {
  return {
    count: videos.length,
    published: videos.filter((video) => video.published).length,
    totalViews: videos.reduce((sum, video) => sum + video.views, 0),
    totalSize: videos.reduce((sum, video) => sum + video.size, 0),
  };
}
