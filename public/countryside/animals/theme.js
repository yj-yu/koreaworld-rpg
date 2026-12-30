// The farm animals as a theme of the countryside: a module of sites without sites. They have a mesh of their own, because they move, and the look round that every
// theme gets twice a second is their clock.
import { createCountryAnimals } from './index.js';

import { animatedTheme } from '../animated.js';

export const id = 'animals';
export const R = 0;

export const { load, sites, away } = animatedTheme(createCountryAnimals);

export function* build() {}
