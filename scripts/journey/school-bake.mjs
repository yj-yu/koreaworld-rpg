import { schoolLinks } from './school-links.mjs';
import { bakeDistricts } from './district-bake.mjs';

bakeDistricts('school',await schoolLinks(),process.argv.includes('--check'),40960,12288);
