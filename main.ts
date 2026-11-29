// main.ts — Bridgewright's hand-in program (Node 22, standard library only).
//
// It hands the entry in: copy this repository's game/ and screenshots/
// into the output directory and write /output/dossier.json, the summary the
// judge reads, using the vendored make.fun library. The grader runs this
// twice and both runs must write the same bytes.
//
// Run it locally the same way:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';
import {
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// The repository root is the directory this file lives in; the output goes
// to /output in the grader, or to MAKEFUN_OUTPUT_DIR when set (local runs).
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

// The caps the gate enforces on the handed-in entry: the dossier text is
// capped at 160 KiB, at most 4 screenshots of 256 KiB each, and game/ holds
// at most 993 files and directories totalling 48 MiB, with no path over
// 1000 bytes. buildDossier refuses anything over them; the reporter below
// prints every refusal instead of only the first.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(reportRefusals(outputDir, caps, err));
  process.exitCode = 1;
}

// ---- what went wrong, in full ------------------------------------------
// buildDossier stops at the first file that breaks a cap, so a local run
// would otherwise hide the second problem. This walks game/ and
// screenshots/ the same way the dossier builder does and lists every
// violation it can see, then quotes the error that stopped the build.

import { lstatSync, readdirSync } from 'node:fs';

function reportRefusals(dir: string, caps: DossierCaps, err: Error): string {
  const lines: string[] = [];
  const fmt = (n: number) => n.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  // Walk game/: count entries and bytes, flag long paths and non-files.
  let entries = 0;
  let bytes = 0;
  const stack: string[] = [''];
  const index = { found: false, size: 0 };
  try {
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const abs = rel === '' ? gameDir : join(gameDir, rel);
      for (const e of readdirSync(abs, { withFileTypes: true })) {
        const path = rel === '' ? e.name : `${rel}/${e.name}`;
        entries++;
        if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? 1000)) {
          lines.push(`game/${path}: path is ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(caps.game_path_max_bytes ?? 1000)})`);
        }
        const st = lstatSync(join(gameDir, path));
        if (st.isDirectory()) stack.push(path);
        else if (st.isFile()) {
          bytes += st.size;
          if (path === 'index.html') { index.found = true; index.size = st.size; }
        } else {
          lines.push(`game/${path}: not a plain file (no symlinks or special files)`);
        }
      }
    }
  } catch {
    lines.push('game/: cannot be read');
  }
  if (entries > (caps.game_max_files ?? 993)) {
    lines.push(`game/: ${fmt(entries)} files and directories (max ${fmt(caps.game_max_files ?? 993)})`);
  }
  if (bytes > (caps.game_max_bytes ?? 50331648)) {
    lines.push(`game/: ${fmt(bytes)} bytes in all (max ${fmt(caps.game_max_bytes ?? 50331648)})`);
  }
  if (!index.found) lines.push('game/index.html: missing (the page a browser opens)');
  else if (index.size > 1048576) lines.push(`game/index.html: ${fmt(index.size)} bytes (max 1,048,576)`);

  // screenshots/: count, size and format of each image.
  try {
    const names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    if (names.length === 0) lines.push('screenshots/: holds no image');
    if (names.length > maxShots) lines.push(`screenshots/: ${names.length} files (max ${maxShots})`);
    for (const name of names) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > maxShotBytes) lines.push(`screenshots/${name}: ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
      if (!/^[A-Za-z0-9._-]+$/.test(name) || name.startsWith('-')) {
        lines.push(`screenshots/${name}: a name is letters, digits and . _ -, not starting with -`);
      }
    }
  } catch {
    lines.push('screenshots/: cannot be read');
  }

  const head = lines.length === 0
    ? 'main.ts: no dossier.json written'
    : `main.ts: no dossier.json written: buildDossier refuses this entry (${lines.length} ${lines.length === 1 ? 'reason' : 'reasons'}):`;
  return [head, ...lines.map((l) => `  ${l}`), `(buildDossier stopped at: ${err.message})`].join('\n');
}

