// People at work and at rest as a theme of the countryside: a module of sites without sites, as ../animals/theme.js. They have a mesh of their own, because
// they move, and the look round that every theme gets twice a second is their clock.
import { animatedTheme } from '../animated.js';
import { load as harbours } from '../harbour/index.js';
import { createCountryPeople } from './index.js';

export const id = 'people';
export const R = 0;

const theme = animatedTheme(createCountryPeople);
export const load = async env => ({ ...theme.load(), source: await harbours(env) });
export const { sites, away } = theme;

export function* build() {}
