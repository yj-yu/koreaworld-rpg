import { pathToFileURL } from 'node:url';
import { libraryLinks } from './library-links.mjs';
import { bakeDistricts } from './district-bake.mjs';

export { packDistrict } from './district-bake.mjs';

export function bake(check) {
  bakeDistricts('library',libraryLinks(),check,32000,10000);
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  bake(process.argv.includes('--check'));
}
