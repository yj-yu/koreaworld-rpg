// Estimated hours and assortment at Yongho Alley Market.
import { market } from './busan.js';
export const site = {
  type: 'produce', colour: '#12695d', hours: [9, 20], fresh: [7, 19],
  trades: ['greens', 'fruit', 'greens', 'meat', 'chicken', 'dried', 'fish', 'banchan'],
};
export const create = K => market(K, site);
