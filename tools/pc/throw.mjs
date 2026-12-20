import { readFileSync } from 'node:fs';
import { throwStone } from './stone.mjs';

const args = process.argv.slice(2);
if (args.length !== 4 || args.some(a => !/^\d+$/.test(a))) throw Error('expected elapsed ms, draw, best and throws');
const area = JSON.parse(readFileSync(new URL('area.json', import.meta.url)));
console.log(JSON.stringify(throwStone(area.shore, ...args.map(Number))));
