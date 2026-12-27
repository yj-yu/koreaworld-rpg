// The reserve training centres one can visit: [id, latitude, longitude, metres at which it wakes, loader]. Only this line is loaded with the rest of
// the game. Another centre is one more row and a plan.js of its own; the parts (rooms, exercise, record) are shared.
// Position: middle of the grounds of grounds/plan.js, an estimate laid out for the game round the published address.
export const RESERVE = [
  ['reserve-seocho', 37.45155, 127.08320, 260, async () => {
    const [site, { PLAN, walls }] = await Promise.all([import('./index.js'), import('./grounds/plan.js')]);
    return site.centre(PLAN, { walls: () => walls(PLAN) });
  }],
];
