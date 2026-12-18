import * as http from "node:http";
import { open, realpath } from "node:fs/promises";
import { dirname, join } from "node:path";
import { rootDir } from "./storage.js";
import type { Lesson } from "./lesson-schema.js";
import * as z from "zod/v4";
import { photoSchema } from "./lesson-schema.js";

// Use the desktop proxy on runtimes that expose this API.
if ("setGlobalProxyFromEnv" in http && typeof http.setGlobalProxyFromEnv === "function") {
  http.setGlobalProxyFromEnv();
}

const headers = { "User-Agent": "VibeLearning/1.0 (educational reference search)" };

const commonsResult = z.object({
  query: z.object({
    pages: z.array(z.object({
      pageid: z.number(),
      title: z.string(),
      index: z.number(),
      imageinfo: z.array(z.object({
        thumburl: z.string().optional(),
        mime: z.string(),
        extmetadata: z.record(z.string(), z.object({ value: z.string() })).optional(),
      })).optional(),
    })),
  }).optional(),
  error: z.object({ info: z.string() }).optional(),
});

async function commons(query: string) {
  const url = new URL("https://commons.wikimedia.org/w/api.php");
  url.search = new URLSearchParams({
    action: "query", format: "json", formatversion: "2",
    generator: "search", gsrnamespace: "6", gsrlimit: "10",
    gsrsearch: query + " filetype:bitmap",
    prop: "imageinfo", iiprop: "url|mime|extmetadata", iiurlwidth: "960",
    iiextmetadatafilter: "Artist|LicenseShortName",
  }).toString();
  const response = await fetch(url, {
    headers,
    signal: AbortSignal.timeout(5500),
  });
  if (!response.ok) throw new Error("Commons HTTP " + response.status);
  const result = commonsResult.parse(await response.json());
  if (result.error) throw new Error(result.error.info);

  const candidates = [];
  const pages = result.query?.pages ?? [];
  for (const page of pages.sort((a, b) => a.index - b.index)) {
    const image = page.imageinfo?.[0];
    if (!image?.thumburl || !["image/jpeg", "image/png", "image/webp"].includes(image.mime)) continue;
    const license = image.extmetadata?.LicenseShortName?.value;
    const artist = image.extmetadata?.Artist?.value.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
    if (!license || !/^(CC0|Public domain|CC BY(?:-SA)? [0-9.]+)$/i.test(license)) continue;
    if (!artist && /^CC BY/i.test(license)) continue;
    const photo = photoSchema.safeParse({
      url: image.thumburl.split("?")[0],
      pageId: page.pageid,
      credit: [artist, license, "Wikimedia Commons"].filter(Boolean).join(" · "),
    });
    if (photo.success) candidates.push({ title: page.title, photo: photo.data });
    if (candidates.length === 5) break;
  }
  return candidates;
}

type Candidate = { title: string; photo: z.infer<typeof photoSchema> };

const openverseResult = z.object({
  results: z.array(z.object({
    id: z.string(), title: z.string().nullish(), attribution: z.string().nullish(),
    license: z.string(), mature: z.boolean().optional(),
  })),
});

async function openverse(query: string): Promise<Candidate[]> {
  const url = new URL("https://api.openverse.org/v1/images/");
  url.search = new URLSearchParams({ q: query, page_size: "8", license: "cc0,pdm,by,by-sa" }).toString();
  const response = await fetch(url, { headers, signal: AbortSignal.timeout(5500) });
  if (!response.ok) throw new Error("Openverse HTTP " + response.status);
  const { results } = openverseResult.parse(await response.json());
  return results.flatMap(item => {
    if (!item.attribution || item.mature || !["cc0", "pdm", "by", "by-sa"].includes(item.license)) return [];
    const photo = photoSchema.safeParse({
      url: "https://api.openverse.org/v1/images/" + item.id + "/thumb/",
      source: "https://openverse.org/image/" + item.id + "/",
      credit: item.attribution,
    });
    return photo.success ? [{ title: item.title ?? "Openverse", photo: photo.data }] : [];
  });
}

export async function searchPhotos(query: string) {
  const sources = await Promise.allSettled([commons(query), openverse(query)]);
  const lists = sources.map((source, index) => {
    if (source.status === "fulfilled") return source.value;
    console.error(index === 0 ? "Commons" : "Openverse", source.reason?.message);
    return [];
  });
  const ordered: Candidate[] = [];
  for (let i = 0; i < 5; i++) {
    for (const list of lists) {
      const candidate = list[i];
      if (candidate) ordered.push(candidate);
    }
  }
  return ordered.slice(0, 6);
}

// The UI receives preview bytes in the result metadata, outside the lesson payload.
const cached = new Map<string, string>();

export async function photoPreview(url: string) {
  const thumbnail = url.replace("/960px-", "/250px-");
  const response = await fetch(thumbnail, { headers, signal: AbortSignal.timeout(4500) });
  const mimeType = response.headers.get("content-type")?.split(";")[0];
  const limit = 200_000;
  if (!response.ok || !response.body || !mimeType || !["image/jpeg", "image/png", "image/webp"].includes(mimeType)
      || Number(response.headers.get("content-length")) > limit) {
    await response.body?.cancel();
    return;
  }
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    bytes += value.length;
    if (bytes > limit) {
      await reader.cancel();
      return;
    }
    chunks.push(value);
  }
  if (!bytes) return;
  const data = Buffer.concat(chunks).toString("base64");
  if (cached.size >= 30) cached.delete(cached.keys().next().value!);
  cached.set(url, "data:" + mimeType + ";base64," + data);
  return { type: "image" as const, mimeType, data };
}

async function localImage(file: string) {
  const assets = await realpath(join(rootDir(), "assets"));
  const path = await realpath(join(assets, file));
  if (dirname(path) !== assets) return;
  const handle = await open(path, "r");
  try {
    const info = await handle.stat();
    if (!info.isFile() || info.size > 1_500_000) return;
    const bytes = await handle.readFile();
    const type = file.split(".").pop()!.toLowerCase();
    const mime = type === "jpg" ? "jpeg" : type;
    return "data:image/" + mime + ";base64," + bytes.toString("base64");
  } finally {
    await handle.close();
  }
}

export async function sceneImages(scenes: Lesson["scenes"]) {
  return Promise.all(scenes.map(async scene => {
    if (scene.illustration) {
      try {
        const data = await localImage(scene.illustration.file);
        if (data) return data;
      } catch (error) {
        console.error("Illustration unavailable", (error as NodeJS.ErrnoException).code);
      }
    }
    return scene.photo ? cached.get(scene.photo.url) : undefined;
  }));
}
