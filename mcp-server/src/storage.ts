import { snapshot, type Snapshot } from './engine.js';
import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile, rename, unlink } from "node:fs/promises";
import path from "node:path";

export type ProgressRecord = {
  topic: string;
  node: string;
  status: "explained" | "practiced" | "mastered" | "review";
  notes?: string;
  updatedAt: string;
};

export function rootDir() {
  return process.env.VIBE_LEARNING_DATA_DIR || "E:\\agent\\codex\\vibe-learning";
}

function progressPath() {
  return path.join(rootDir(), "progress", "learning-progress.json");
}

export async function readProgress(): Promise<ProgressRecord[]> {
  const file = progressPath();
  try {
    const parsed = JSON.parse(await readFile(file, "utf8"));
    if (!Array.isArray(parsed)) throw Error('学习进度格式异常，已停止覆盖');
    return parsed as ProgressRecord[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

let queue = Promise.resolve();
export function saveProgress(record: Omit<ProgressRecord, 'updatedAt'>) {
  const result = queue.then(() => updateProgress(record));
  queue = result.then(() => undefined, () => undefined);
  return result;
}
async function updateProgress(record: Omit<ProgressRecord, "updatedAt">) {
  const file = progressPath();
  await mkdir(path.dirname(file), { recursive: true });
  const records = await readProgress();
  const next: ProgressRecord = { ...record, updatedAt: new Date().toISOString() };
  const key = `${next.topic}::${next.node}`;
  const filtered = records.filter((item) => `${item.topic}::${item.node}` !== key);
  filtered.unshift(next);
  await atomicWrite(file, filtered);
  return next;
}
async function atomicWrite(file:string, value:unknown) {
  const temp=file+'.'+randomUUID()+'.tmp';
  try {
    await writeFile(temp, JSON.stringify(value,null,2),{flag:'wx'});
    await rename(temp,file);
  } catch(e) {
    await unlink(temp).catch(()=>undefined);
    throw e;
  }
}
export async function session(id:string, value?:Snapshot){
  if(!/^[a-z][a-z0-9_-]{0,47}$/.test(id)) throw Error('Invalid lesson ID');
  const folder=path.join(rootDir(),'sessions');
  const file=path.join(folder,'lesson-'+id+'.json');
  if(value){
    await mkdir(folder,{recursive:true});
    await atomicWrite(file,snapshot.parse(value));
    return value;
  }
  try{return snapshot.parse(JSON.parse(await readFile(file,'utf8')));}
  catch(error){if((error as NodeJS.ErrnoException).code==='ENOENT') return null;throw error;}
}
