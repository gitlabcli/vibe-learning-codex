import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export type ProgressRecord = {
  topic: string;
  node: string;
  status: "explained" | "practiced" | "mastered" | "review";
  notes?: string;
  updatedAt: string;
};

function rootDir() {
  return process.env.VIBE_LEARNING_DATA_DIR || "E:\\agent\\codex\\vibe-learning";
}

function progressPath() {
  return path.join(rootDir(), "progress", "learning-progress.json");
}

export async function readProgress(): Promise<ProgressRecord[]> {
  const file = progressPath();
  try {
    const parsed = JSON.parse(await readFile(file, "utf8"));
    return Array.isArray(parsed) ? parsed as ProgressRecord[] : [];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export async function saveProgress(record: Omit<ProgressRecord, "updatedAt">) {
  const file = progressPath();
  await mkdir(path.dirname(file), { recursive: true });
  const records = await readProgress();
  const next: ProgressRecord = { ...record, updatedAt: new Date().toISOString() };
  const key = `${next.topic}::${next.node}`;
  const filtered = records.filter((item) => `${item.topic}::${item.node}` !== key);
  filtered.unshift(next);
  await writeFile(file, JSON.stringify(filtered.slice(0, 300), null, 2), "utf8");
  return next;
}
