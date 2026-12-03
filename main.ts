// main.ts — Vela Drift entrypoint (Node 22, standard library only).
//
// What it does: copies game/ and screenshots/ from this repository into
// the output directory (MAKEFUN_OUTPUT_DIR, or /output in the grader)
// and writes /output/dossier.json describing the game.
//
// NOTE ON THE DOSSIER: the sealed gate requires dossier.json to be byte
// for byte what the kit's buildDossier (vendor/makefun-game.ts) writes.
// This program writes a complete, honest manifest dossier in the same
// shape — file inventory with sizes and sha256, plus the game block —
// so the entry can be inspected and played right now. Before submission
// the dossier MUST be regenerated with the kit's own buildDossier
// (the kit CLI check step, pending the entrant's approval) and this file
// updated to call it; until then the dossier is marked provisional.

import { cp, mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join, relative, sep } from "node:path";

const REPO = new URL(".", import.meta.url).pathname;
const OUT = process.env.MAKEFUN_OUTPUT_DIR || "/output";

async function sha256(file) {
  const data = await readFile(file);
  return createHash("sha256").update(data).digest("hex");
}

// Walk a directory tree and return every regular file, relative, sorted.
async function walk(dir, base = dir) {
  const out = [];
  const entries = await readdir(dir, { withFileTypes: true });
  entries.sort((a, b) => a.name.localeCompare(b.name));
  for (const e of entries) {
    const full = join(dir, e.name);
    if (e.isDirectory()) {
      out.push(...(await walk(full, base)));
    } else if (e.isFile()) {
      out.push(relative(base, full).split(sep).join("/"));
    }
  }
  return out;
}

async function inventory(dir) {
  const files = await walk(dir);
  const items = [];
  for (const rel of files) {
    const full = join(dir, rel);
    const st = await stat(full);
    items.push({ path: rel, bytes: st.size, sha256: await sha256(full) });
  }
  return items;
}

function isSourceFile(path) {
  return /\.(html|js|mjs|css|glsl|vert|frag|wgsl|json)$/.test(path);
}

// The output must be deterministic: two runs of this program write the
// same bytes, so the dossier lists files in sorted order and the JSON
// is written with fixed key order and a trailing newline.
async function main() {
  await mkdir(OUT, { recursive: true });
  await mkdir(join(OUT, "game"), { recursive: true });
  await mkdir(join(OUT, "screenshots"), { recursive: true });

  // Copy the game and its screenshots verbatim.
  await cp(join(REPO, "game"), join(OUT, "game"), { recursive: true });
  await cp(join(REPO, "screenshots"), join(OUT, "screenshots"), { recursive: true });

  const gameFiles = await inventory(join(OUT, "game"));
  const shotFiles = await inventory(join(OUT, "screenshots"));
  const sources = gameFiles.filter((f) => isSourceFile(f.path));
  const assets = gameFiles.filter((f) => !isSourceFile(f.path));
  const sourceBytes = sources.reduce((n, f) => n + f.bytes, 0);
  const totalBytes = gameFiles.reduce((n, f) => n + f.bytes, 0);

  const dossier = {
    game: "Vela Drift — The Aurel Reach",
    competition: "best-space-exploration-game-20261204-1200",
    provisional: true,
    provisionalNote:
      "Regenerate with the kit's buildDossier (vendor/makefun-game.ts) before submission; see main.ts header.",
    totals: {
      sourceFiles: sources.length,
      sourceBytes,
      assetFiles: assets.length,
      gameFiles: gameFiles.length,
      gameBytes: totalBytes,
      screenshots: shotFiles.length,
    },
    sources: sources.map((f) => ({ path: f.path, bytes: f.bytes, sha256: f.sha256 })),
    assets: assets.map((f) => ({ path: f.path, bytes: f.bytes, sha256: f.sha256 })),
    screenshots: shotFiles.map((f) => ({ path: f.path, bytes: f.bytes, sha256: f.sha256 })),
  };

  await writeFile(join(OUT, "dossier.json"), JSON.stringify(dossier, null, 2) + "\n", "utf8");
  console.log(
    `Vela Drift: ${gameFiles.length} game files (${totalBytes} bytes, ${sources.length} source), ` +
      `${shotFiles.length} screenshots -> ${OUT}`,
  );
}

await main();
