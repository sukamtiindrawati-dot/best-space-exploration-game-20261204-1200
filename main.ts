// Garden of Europa — entry program for
// best-space-exploration-game-20261204-1200 (Node 22, standard library only).
//
// The game itself is the static site under game/ (index.html plus its
// modules, playable offline in a desktop browser). This program hands it
// in: it copies game/ and screenshots/ from beside this file into the
// output directory and writes dossier.json there with buildDossier from
// the vendored make.fun library, under the scorer's caps.
//
// Local run, outside the grader:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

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

const countFiles = (dir: string): number => {
  let n = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    n += entry.isDirectory() ? countFiles(join(dir, entry.name)) : 1;
  }
  return n;
};

console.log(
  `Garden of Europa handed in: ${countFiles(join(out, 'game'))} game files, ` +
    `${readdirSync(join(out, 'screenshots')).length} screenshots, ` +
    `dossier.json ${statSync(join(out, 'dossier.json')).size} bytes -> ${out}`,
);
