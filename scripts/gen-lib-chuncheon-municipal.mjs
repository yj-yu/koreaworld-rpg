// Chuncheon Municipal Library. Keep one entry point for the model and the regional catalogue.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';

const id = 'lib-chuncheon-municipal';
const here = rel => fileURLToPath(new URL(rel, import.meta.url));
execFileSync('blender', ['-b', '--factory-startup', '--disable-autoexec', '-t', '1', '--python-exit-code', '1', '-P', here('./blender/gen_hero_lib_chuncheon_municipal.py')], { stdio: 'inherit' });
execFileSync(process.execPath, [here('./regional-landmarks/gangwon/finish.mjs'), id], { stdio: 'inherit' });
markHeritageGlb(id, here(`../public/models/heroes/${id}.glb`));
