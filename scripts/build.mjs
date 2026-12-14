import { cpSync, existsSync, mkdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const pkgRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(pkgRoot, "dist");

function findTscJs() {
  const candidates = [
    path.join(pkgRoot, "node_modules", "typescript", "bin", "tsc"),
    path.resolve(pkgRoot, "..", "..", "hyperstudio-web", "node_modules", "typescript", "bin", "tsc"),
  ];
  for (const c of candidates) {
    if (existsSync(c)) return c;
  }
  return null;
}

rmSync(distDir, { recursive: true, force: true });

const tscJs = findTscJs();
if (tscJs) {
  execFileSync(process.execPath, [tscJs, "-p", path.join(pkgRoot, "tsconfig.json")], { stdio: "inherit" });
} else {
  execFileSync("npx", ["tsc", "-p", path.join(pkgRoot, "tsconfig.json")], { stdio: "inherit", shell: true });
}

const nodeDistDir = path.join(distDir, "nodes", "OnyxcinePdf");
mkdirSync(nodeDistDir, { recursive: true });
cpSync(path.join(pkgRoot, "nodes", "OnyxcinePdf", "onyxcine.svg"), path.join(nodeDistDir, "onyxcine.svg"));
cpSync(path.join(pkgRoot, "nodes", "OnyxcinePdf", "OnyxcinePdf.node.json"), path.join(nodeDistDir, "OnyxcinePdf.node.json"));

console.log("BUILD_OK: n8n-nodes-onyxcine-pdf -> dist/");
