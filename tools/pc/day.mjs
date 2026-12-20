// Invoked by the native PC client. Arguments are numbers, no server or remote calls.
import { readFileSync } from 'node:fs';
import { simulateDay } from './bridge.mjs';

const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url)));
const args = process.argv.slice(2);
if (args.length !== 2 || args.some(a => !/^-?\d+$/.test(a))) throw Error('expected day offset and hourly wage');
console.log(JSON.stringify(simulateDay(read('beon.json'), read('area.json'), ...args.map(Number))));
