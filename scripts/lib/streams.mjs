// The channels of src/cheonggyecheon.js for the build steps and tests: the Cheonggyecheon and Seongbukcheon, which runs into it.
import fs from 'node:fs';
import { setCheonggyeData } from '../../src/cheonggyecheon.js';
export const readStreams = () => ['cheonggyecheon', 'seongbukcheon'].map(n => new URL(`../../public/data/${n}.json`, import.meta.url)).filter(f => fs.existsSync(f)).map(f => JSON.parse(fs.readFileSync(f, 'utf8')));
export const loadStreams = () => { const d = readStreams(); setCheonggyeData(...d); return d; };
