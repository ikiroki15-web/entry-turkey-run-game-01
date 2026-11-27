// Gobble Dash — the hand-in program (Node 22, standard library only).
// The game is plain static files under game/ (game/index.html and its ES
// modules, no library and no network request), and this program hands it in:
// it copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The competition wants 3 or 4 screenshots, each no more than 256 KiB.
const MIN_SCREENSHOTS = 3;
const MAX_SCREENSHOTS = 4;
const MAX_SCREENSHOT_BYTES = 262144;

/** Fail loudly before copying anything, so a bad hand-in is never written. */
function checkInputs() {
  const index = join(here, 'game', 'index.html');
  if (!existsSync(index)) throw new Error(`main.ts: game/index.html is missing (${index})`);
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    throw new Error(`main.ts: screenshots/ is missing — the entry needs ${MIN_SCREENSHOTS} to ${MAX_SCREENSHOTS} screenshots`);
  }
  const shots = readdirSync(shotsDir)
    .filter((name) => name.toLowerCase().endsWith('.png'))
    .sort();
  if (shots.length < MIN_SCREENSHOTS || shots.length > MAX_SCREENSHOTS) {
    throw new Error(
      `main.ts: found ${shots.length} screenshots, need ${MIN_SCREENSHOTS} to ${MAX_SCREENSHOTS}`,
    );
  }
  for (const name of shots) {
    const size = statSync(join(shotsDir, name)).size;
    if (size > MAX_SCREENSHOT_BYTES) {
      throw new Error(`main.ts: screenshots/${name} is ${size} bytes, over the ${MAX_SCREENSHOT_BYTES} byte cap`);
    }
  }
}

checkInputs();

/**
 * Empty a directory without removing the directory itself: in the grader,
 * /output is a mounted directory, so removing it fails and the run exits 1.
 * Only the entries inside are removed; the directory is created first if
 * it does not exist yet.
 */
function emptyDir(dir: string) {
  mkdirSync(dir, { recursive: true });
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

// Start from an empty output directory: files a previous run left behind
// (a deleted screenshot, a renamed game file) must not leak into the
// dossier, and a second run must produce exactly the first run's output.
emptyDir(out);
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files, in all,
// or a path under game/ over 1000 bytes).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);
