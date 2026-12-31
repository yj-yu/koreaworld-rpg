// Which letters the boards of Sinheung Market use, then their outlines: node scripts/markets/haebangchon-letters.mjs FONT_DIR
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { SIGNS } from '../../public/markets/haebangchon-signs.js';
const need = {}, add = b => { for (const [s, f] of [...(b.t || []), ...(b.small || [])]) for (const c of s) if (c !== ' ') (need[f] ||= new Set()).add(c); for (const q of [...(b.arms || []), ...(b.more || [])]) add(q); };
Object.values(SIGNS).forEach(add);
for (const f of Object.keys(need)) need[f] = [...need[f]].sort().join('');
const r = spawnSync('python3', ['-W', 'ignore', new URL('../textures/bake-haebangchon-letters.py', import.meta.url).pathname, process.argv[2]], { input: JSON.stringify(need), encoding: 'utf8', maxBuffer: 1 << 26 });
if (r.status) { console.error(r.stderr); process.exit(1); }
const data = JSON.parse(r.stdout), n = Object.values(data).reduce((a, f) => a + Object.keys(f).length, 0);
writeFileSync(new URL('../../public/markets/haebangchon-letters.js', import.meta.url), '// Written by scripts/markets/haebangchon-letters.mjs: outlines of the letters in haebangchon-signs.js, 400 units to an em. face: { letter: [width, [[outline, hole, ...], ...]] }\n// Shapes from open typefaces (SIL OFL 1.1, Google Fonts), named in scripts/textures/bake-haebangchon-letters.py.\nexport const LETTERS = ' + JSON.stringify(data) + ';\n');
console.log(n, 'letters,', Math.round(r.stdout.length / 1024), 'KB');
