// Estimated hours and assortment along Suyeong Paldo's snack and side dish stalls.
import { market } from './busan.js';
export const site = {
  type: 'snacks', colour: '#882724', hours: [9, 21], fresh: [8, 19],
  trades: ['bunsik', 'banchan', 'galbi', 'tteok', 'mandu', 'noodle', 'jeon', 'hotteok'],
};
export const create = K => market(K, site);
