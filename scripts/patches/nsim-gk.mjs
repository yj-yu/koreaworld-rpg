// [NSIM] window.__game.nationsim getter: adds "nationsim" to ui.gK in public/data/streamer-shaders.json (idempotent).
// Re-run on main's copy when that one-line JSON conflicts. Feature is off unless ?nationsim or localStorage 'nationsim'.
import fs from 'node:fs';
const F = new URL('../../public/data/streamer-shaders.json', import.meta.url);
const text = fs.readFileSync(F, 'utf8'), j = JSON.parse(text), nl = text.endsWith('\n') ? '\n' : '';
if (!j.ui?.gK) throw new Error('ui.gK missing');
if (j.ui.gK.includes('nationsim')) console.log('nsim-gk: already present');
else { j.ui.gK.push('nationsim'); fs.writeFileSync(F, JSON.stringify(j) + nl); console.log('nsim-gk: added'); }
