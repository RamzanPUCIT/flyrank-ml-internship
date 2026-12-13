// Writes public/health.json at build time so /health has real data to fetch.
import { execSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
let commit = process.env.GITHUB_SHA ?? "";
try {
  commit ||= execSync("git rev-parse --short HEAD").toString().trim();
} catch {
  commit ||= "unknown";
}
const info = { app: pkg.name, version: pkg.version, commit: commit.slice(0, 7), builtAt: new Date().toISOString(), status: "ok" };
mkdirSync(new URL("../public/", import.meta.url), { recursive: true });
writeFileSync(new URL("../public/health.json", import.meta.url), JSON.stringify(info, null, 2) + "\n");
console.log("health.json", info);
