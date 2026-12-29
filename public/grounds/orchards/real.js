// The orchards and meadows near a place, read once for what is drawn (theme.js) and for who works there (public/countryside/people/crews/mapped-orchards.js)
import { createStore } from '../store.js';
import { unpack } from './format.js';

export const store = createStore('orchards', unpack);
