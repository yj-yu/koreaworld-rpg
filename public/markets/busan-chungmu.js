// Estimated morning fish trade and lunch counters at Chungmu-dong Coastal Market.
import { market } from './busan.js';
export const site = {
  type: 'fish', colour: '#15477a', hours: [8, 20], fresh: [5, 18],
  trades: ['fish', 'dried', 'fish', 'jeon', 'fish', 'noodle', 'dried', 'banchan'],
};
export const create = K => market(K, site);
