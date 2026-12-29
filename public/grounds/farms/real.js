// The tiles of the farms, read once for both site modules (theme.js, skyline.js), for the cattle of ../../countryside/animals/farmyards.js and the aerators of ../motion
import { createStore } from '../store.js';
import { unpack } from './format.js';

export const store = createStore('farms', unpack);
