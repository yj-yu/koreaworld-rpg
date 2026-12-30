// The birds as a theme of the countryside: a module of sites without sites. They have a mesh of their own, because they fly, and the look round that every
// theme gets twice a second is their clock.
import { createCountryBirds } from './index.js';

import { animatedTheme } from '../animated.js';

export const id = 'birds';
export const R = 0;

export const { load, sites, away } = animatedTheme(createCountryBirds);

export function* build() {}
