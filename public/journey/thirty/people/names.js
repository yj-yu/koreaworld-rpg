import { voices } from './voices.js';

export function names(level) {
  return voices[level].map(person => person.label);
}
