// public/i18n/en.json: English for the regional intercity terminal names (public/traffic-ext/terminals.js TERMINALS).
// Use: node scripts/patches/terminal-names-en.mjs
// Appends the entries at the end, as later additions are, in the file's layout (one "key": "value" per line). Fails without writing
// if any of them is already there or if the file is not in that layout.
import { readFileSync, writeFileSync } from 'node:fs';
const P = new URL('../../public/i18n/en.json', import.meta.url);
const s = readFileSync(P, 'utf8'), d = JSON.parse(s);
const fmt = o => '{\n' + Object.entries(o).map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v)).join(',\n') + '\n}\n';
if (fmt(d) !== s) { console.error('terminal-names-en: en.json is not in the expected layout'); process.exit(1); }
const add = {
  '동대구 고속버스터미널': 'Dongdaegu Express Bus Terminal',
  '서부산 시외버스터미널': 'Seobusan Intercity Bus Terminal',
  '부산 종합버스터미널': 'Busan General Bus Terminal',
  '광주 종합버스터미널': 'Gwangju General Bus Terminal',
  '대전 고속버스터미널': 'Daejeon Express Bus Terminal',
};
const have = Object.keys(add).filter(k => k in d);
if (have.length) { console.error('terminal-names-en: already there: ' + have.join(', ')); process.exit(1); }
writeFileSync(P, fmt({ ...d, ...add }));
console.log('terminal-names-en: en.json +' + Object.keys(add).length);
