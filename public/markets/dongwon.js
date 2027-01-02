// Dongwon traditional market (동원전통종합시장, 면목동): a lane of 280 m from 겸재로49길 to the road in the east and one of 55 m from its main gate on 겸재로, all under one roof.
// Plan: dongwon-plan.js, roof and gates: dongwon-roof.js, real shops: dongwon-signs.js. Goods, merchants and eating as in Mangwon market (mangwon.js).
import { street } from './mangwon.js';
import { IDS, shops } from './dongwon-plan.js';
import { buildRoof } from './dongwon-roof.js';
/** The round signs on arms that hang before nearly every shop there, read from both sides */
export const discs = list => list.filter(a => a.q.name).map(({ q, P }) => { const [x, z] = P.at(q.w / 2 - .42, 1.62), d = q.disc || [q.sign.bg, q.sign.ink]; return { x, y: P.y + 2.78, z, yaw: P.yaw + Math.PI / 2, w: .7, h: .7, kind: 'round', text: q.name.length > 4 ? q.name.slice(0, Math.ceil(q.name.length / 2)) + ' ' + q.name.slice(Math.ceil(q.name.length / 2)) : q.name, bg: d[0], ink: d[1], strip: d[1], face: 9 }; });
export const create = street({ name: 'dongwon', IDS, shops, buildRoof, extra: discs });
