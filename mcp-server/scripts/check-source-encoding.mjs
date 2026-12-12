import { readdir, readFile } from "node:fs/promises";
import path from "node:path";

const root = path.resolve(process.cwd());
const extensions = new Set([".ts", ".tsx", ".js", ".jsx", ".json", ".css", ".html", ".md"]);
const suspicious = ["褰撳", "宸茶繛", "浠ｇ爜", "鐨勫", "鈫?"];
const failures = [];

async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name === "dist" || entry.name === ".git") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) { await walk(full); continue; }
    if (!extensions.has(path.extname(entry.name))) continue;
    const bytes = await readFile(full);
    const text = bytes.toString("utf8");
    if (text.includes("\uFFFD")) failures.push(`${path.relative(root, full)}: contains UTF-8 replacement character`);
    for (const marker of suspicious) {
      if (text.includes(marker)) failures.push(`${path.relative(root, full)}: suspicious mojibake marker ${marker}`);
    }
  }
}

await walk(root);
if (failures.length) {
  console.error("Source encoding check FAILED:");
  for (const failure of failures) console.error(`- ${failure}`);
  process.exitCode = 1;
} else {
  console.log("Source encoding check passed (UTF-8 decoding and known mojibake markers).");
}
