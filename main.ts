// NEON RAIN GP — make.fun entry program (harness: program/v1, node22).
//
// The grader runs `node /bot/main.ts` with the repository read-only at /bot
// (MAKEFUN_BOT_DIR) and an empty writable output folder (MAKEFUN_OUTPUT_DIR).
// This program hands in the entry deterministically: it copies the playable
// game (game/) and the judging screenshots (screenshots/) into the output
// folder and writes a manifest with SHA-256 hashes. It prints a fixed action
// log, uses no clock, no randomness and no network, so two runs on the same
// commit produce byte-identical output (run_deterministic).
//
// Run locally the same way the grader does:
//   node main.ts            -> writes ./out/
//   MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts

import { createHash } from "node:crypto";
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const botDir: string =
  process.env.MAKEFUN_BOT_DIR ?? dirname(fileURLToPath(import.meta.url));
const outDir: string = process.env.MAKEFUN_OUTPUT_DIR ?? join(botDir, "out");

function listFiles(dir: string, base: string): string[] {
  const out: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) out.push(...listFiles(full, base));
    else out.push(relative(base, full));
  }
  return out.sort();
}

function sha256(file: string): string {
  return createHash("sha256").update(readFileSync(file)).digest("hex");
}

function main(): void {
  const lines: string[] = [];
  lines.push("neon-rain-gp: package entry");
  const manifest: { file: string; sha256: string; bytes: number }[] = [];

  for (const part of ["game", "screenshots"]) {
    const srcDir = join(botDir, part);
    if (!existsSync(srcDir)) {
      lines.push(`skip missing ${part}/`);
      continue;
    }
    for (const rel of listFiles(srcDir, botDir)) {
      const src = join(botDir, rel);
      const dst = join(outDir, rel);
      mkdirSync(dirname(dst), { recursive: true });
      copyFileSync(src, dst);
      try {
        chmodSync(dst, 0o644);
      } catch {
        // output fs may already be writable; copying is what matters
      }
      manifest.push({ file: rel, sha256: sha256(src), bytes: statSync(src).size });
      lines.push(`copy ${rel}`);
    }
  }

  manifest.sort((a, b) => (a.file < b.file ? -1 : 1));
  mkdirSync(outDir, { recursive: true });
  writeFileSync(
    join(outDir, "manifest.json"),
    JSON.stringify({ game: "NEON RAIN GP", files: manifest }, null, 2) + "\n",
  );
  lines.push("write manifest.json");
  lines.push("done");
  process.stdout.write(lines.join("\n") + "\n");
}

main();
