// The golf courses and driving ranges near a place, read once for what is drawn (theme.js) and for who and what uses them
import { createStore } from '../store.js';
import { decode } from './format.js';

export const store = createStore('golf', decode);
