import { readFileSync } from 'node:fs';
import { checkHeader, replaySite } from './site.mjs';
import { checkShore, throwStone } from './stone.mjs';

const args = process.argv.slice(2);
if (args.length !== 4 || args.some(a => !/^\d+$/.test(a))) throw Error('expected elapsed ms, draw, best and throws');
const area = JSON.parse(readFileSync(new URL('area.json', import.meta.url)));
checkHeader(area);
replaySite(JSON.parse(readFileSync(new URL('beon.json', import.meta.url))), area);
checkShore(area.shore, true);
console.log(JSON.stringify(throwStone(area.shore, ...args.map(Number))));
