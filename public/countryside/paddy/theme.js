// The paddies as a theme of the countryside: a module of sites without sites, as ../birds/theme.js. The look round twice a second is their clock.
import { createPaddies } from './index.js';

import { animatedTheme } from '../animated.js';

export const id = 'paddy';
export const R = 0;

export const { load, sites, away } = animatedTheme(createPaddies, (paddies, x, z, game) => {
  paddies.tick(x, z, game.streamer?.mats?.road?.emissive, game.st?.pos?.y);
});

export function* build() {}
