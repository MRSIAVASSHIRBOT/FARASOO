import { readdir, readFile, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { join, relative, resolve } from "node:path";

const candidates = [
  ".cloudflare/output/v1/workers/default/assets/assets",
  "build/client/assets",
  "dist/client/assets",
  ".cloudflare/output/v1/workers/default/assets",
];

async function walk(directory) {
  const files = [];
  let entries;
  try {
    entries = await readdir(directory, { withFileTypes: true });
  } catch {
    return files;
  }
  for (const entry of entries) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path));
    else if (entry.isFile()) files.push(path);
  }
  return files;
}

let assetRoot;
let assets = [];
for (const candidate of candidates) {
  const directory = resolve(candidate);
  const found = await walk(directory);
  const names = found.map((path) => path.split(/[\\/]/).at(-1) ?? "");
  if (
    names.some((name) => name.endsWith(".css")) &&
    names.some((name) => name.includes("entry.client") && name.endsWith(".js")) &&
    names.some((name) => name.includes("jsx-runtime") && name.endsWith(".js"))
  ) {
    assetRoot = directory;
    assets = found;
    break;
  }
}

if (!assetRoot) {
  throw new Error(
    "Could not locate built client assets containing CSS, entry.client JS and jsx-runtime JS. " +
    "Inspect the Cloudflare build output before changing candidate paths.",
  );
}

const kib = (bytes) => `${(bytes / 1024).toFixed(2)} KiB`;
const gzipSize = async (path) => gzipSync(await readFile(path)).byteLength;
const cssFiles = assets.filter((path) => path.endsWith(".css"));
const fontFiles = assets.filter((path) => path.toLowerCase().includes("vazirmatn") && path.toLowerCase().endsWith(".woff2"));
const runtimeFiles = assets.filter((path) => {
  const name = path.split(/[\\/]/).at(-1) ?? "";
  return (name.includes("entry.client") || name.includes("jsx-runtime")) && name.endsWith(".js");
});

const cssGzip = (await Promise.all(cssFiles.map(gzipSize))).reduce((sum, size) => sum + size, 0);
const runtimeGzip = (await Promise.all(runtimeFiles.map(gzipSize))).reduce((sum, size) => sum + size, 0);
const fontSizes = await Promise.all(fontFiles.map(async (path) => (await stat(path)).size));
const fontTotal = fontSizes.reduce((sum, size) => sum + size, 0);

const budgets = [
  ["CSS (combined gzip)", cssGzip, 18.5 * 1024, cssGzip <= 18.5 * 1024],
  ["Initial runtime JS (entry.client + jsx-runtime, combined gzip)", runtimeGzip, 115 * 1024, runtimeGzip <= 115 * 1024],
  ["Vazirmatn Persian/Arabic WOFF2 count", fontFiles.length, 1, fontFiles.length === 1],
  ["Vazirmatn Persian/Arabic WOFF2 size", fontTotal, 48 * 1024, fontFiles.length === 1 && fontTotal <= 48 * 1024],
];

console.log(`Performance budget asset root: ${relative(process.cwd(), assetRoot)}`);
for (const [label, actual, limit, pass] of budgets) {
  const isCount = label.endsWith("count");
  console.log(`${pass ? "PASS" : "FAIL"}  ${label}: ${isCount ? actual : kib(actual)} / ${isCount ? limit : kib(limit)}`);
}
if (budgets.some((budget) => !budget[3])) process.exitCode = 1;
