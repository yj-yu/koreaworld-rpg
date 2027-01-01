// The two streets of Yongmun Market (용문시장, Yongsan-gu) in game metres [x, z], from north to south: the open one (효창원로42길) and the one under the roof of 2023.
//   Read by eye off satellite pictures (nothing of them is stored), about 1 m sure. Used by props-ext/market-lanes.js, yongmun.js and scripts/markets/yongmun-lots.mjs.
export const OPEN = [[-1607.3, 3266.5], [-1605.3, 3271.5], [-1598.1, 3286.4], [-1593.5, 3296.5], [-1587.1, 3311.2], [-1579.1, 3326.1], [-1570.5, 3344.7], [-1564.5, 3356.1], [-1560.5, 3367], [-1556, 3374], [-1550, 3383.5], [-1543.8, 3392.4], [-1537.2, 3401.2], [-1528.2, 3411], [-1516.2, 3427.1]];
export const COVERED = [[-1654.6, 3270.2], [-1646.2, 3278.9], [-1638.6, 3286.3], [-1630.6, 3295.7], [-1619.1, 3307.6], [-1565.7, 3368.8]];
const measure = L => { const at = [0]; for (let i = 1; i < L.length; i++) at.push(at[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); return at; }, held = new Map();
/** The place s metres along a line, off metres to the right of it (west here): { x, z, ux, uz }, (ux, uz) along it */
export function place(L, s, off = 0) { let q = held.get(L); if (!q) held.set(L, q = measure(L)); let i = 1; while (i < q.length - 1 && q[i] < s) i++; const l = q[i] - q[i - 1], ux = (L[i][0] - L[i - 1][0]) / l, uz = (L[i][1] - L[i - 1][1]) / l, t = s - q[i - 1]; return { x: L[i - 1][0] + ux * t - uz * off, z: L[i - 1][1] + uz * t + ux * off, ux, uz }; }
export const length = L => measure(L).at(-1);
