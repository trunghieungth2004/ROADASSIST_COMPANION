import {execFileSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const manifestPath = path.join(root, "src", "manifest.json");
const original = fs.readFileSync(manifestPath, "utf8");
const manifest = JSON.parse(original);

if (!manifest.router?.pages?.["pages/diag"]) {
  throw new Error("pages/diag is missing from src/manifest.json router.pages");
}

manifest.name = "RoadAssist Diag";
manifest.router.entry = "pages/diag";
fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

try {
  execFileSync(process.platform === "win32" ? "npx.cmd" : "npx", ["aiot", "release"], {
    cwd: root,
    stdio: "inherit"
  });
} finally {
  fs.writeFileSync(manifestPath, original);
}

const distDir = path.join(root, "dist");
if (!fs.existsSync(distDir)) {
  throw new Error(`aiot release did not create ${distDir}`);
}

const rpks = fs
  .readdirSync(distDir)
  .filter((file) => file.endsWith(".rpk"))
  .map((file) => ({file, at: fs.statSync(path.join(distDir, file)).mtimeMs}))
  .sort((a, b) => b.at - a.at);

if (rpks.length === 0) {
  throw new Error("aiot release produced no RPK");
}

const source = path.join(distDir, rpks[0].file);
const target = path.join(distDir, "roadassist-diag.rpk");
if (source !== target) fs.copyFileSync(source, target);
console.log(`Diagnostic RPK: ${target} (from ${rpks[0].file})`);
