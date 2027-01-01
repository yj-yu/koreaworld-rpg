// The lane of Inheon Market (인헌시장, Gwanak-gu) in game metres [x, z], from north (봉천로 and 인헌2길) to south (인헌6길). 인헌4길 and 남부순환로246나길 cross it at CROSS.
//   The middle between the house fronts of the map, about 1 m sure. Used by props-ext/market-lanes.js, inheon.js and its parts.
import { length, place } from './yongmun-line.js';
export const LINE = [[-1091.9, 10104], [-1091.8, 10118], [-1090.8, 10132], [-1089.9, 10148], [-1090.6, 10160], [-1090.1, 10169.7], [-1089.4, 10182], [-1088.8, 10198], [-1088.4, 10212], [-1087.6, 10228], [-1087, 10246], [-1087.3, 10258]];
export const CROSS = [10166.4, 10172];
/** Metres along the lane of a place z metres south on the map */
export function along(z) { let s = 0; for (let i = 1; i < LINE.length; i++) { const [ax, az] = LINE[i - 1], [bx, bz] = LINE[i], l = Math.hypot(bx - ax, bz - az); if (z <= bz || i === LINE.length - 1) return s + (z - az) / (bz - az) * l; s += l; } }
export { length, place };
