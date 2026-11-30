import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const manifestPath = path.join(root, "src", "manifest.json");
const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));

const explicit = process.env.COMPANION_VERSION || "";
const tag = process.env.GITHUB_REF_NAME || "";
const run = process.env.GITHUB_RUN_NUMBER;
const version = explicit || (tag.startsWith("v") ? tag.slice(1) : "");

if (version) manifest.versionName = version;
if (run) manifest.versionCode = Number(run);

fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log(`manifest versionName=${manifest.versionName} versionCode=${manifest.versionCode}`);
