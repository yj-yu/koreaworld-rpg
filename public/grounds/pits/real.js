// The tiles of the quarries and landfills, read once for the site module (theme.js) and for the hands who work there (countryside/people)
import { createStore } from '../store.js';
import { unpack } from './format.js';

export const store = createStore('pits', unpack);
