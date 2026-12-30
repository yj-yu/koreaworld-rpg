// The tiles of the building sites, read once for both site modules (theme.js, skyline.js)
import { createStore } from '../store.js';
import { decode } from './format.js';

export const store = createStore('construction', decode);
