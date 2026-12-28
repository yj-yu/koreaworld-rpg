// Preserve the single-ID Wonju build command. Keep the station separate
// from other entries in wonju.json, including nearby facilities.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';

const id = 'station-city-wonju';
const here = rel => fileURLToPath(new URL(rel, import.meta.url));
execFileSync('blender', [
  '-b', '--factory-startup', '--disable-autoexec', '-t', '1', '--python-exit-code', '1',
  '-P', here('./blender/gen_hero_station_city_wonju.py')
], { stdio: 'inherit' });
execFileSync(process.execPath, [
  here('./regional-landmarks/build-bespoke.mjs'), '--pack-only', id
], { stdio: 'inherit' });
markHeritageGlb(id, here('../public/models/heroes/' + id + '.glb'));
