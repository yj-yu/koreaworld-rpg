// The driving schools and dog parks near a place, read once for what is drawn (theme.js) and for who and what uses them
import { createStore } from '../store.js';
import { unpack } from './format.js';

export const store = createStore('training', unpack);
