// A broad podium uses its own roof and door height. Only the covered
// passages have a lower collision limit. None of the shops fill them.
import { slab, walls } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';
import { cm, mass, rectangle } from './plans.mjs';
const cream = 0xeee8dc, smoke = 0x38424c, oak = 0x997156, steel = 0x9cabb5;

function glazing(L, edge, side, type, roof) {
  const { b, d } = L, { len, quad, bar } = edge;
  // A small existing service building sits in the notch between
  // the two north wings. Leave the end walls free of canopies.
  if (type === 'wing' && side % 2) {
    quad(b, 0, len, -7, roof, 0, smoke);
    return;
  }
  const count = Math.max(2, Math.round(len / 5.56)), span = len / count;
  const tone = type === 'arcade' ? 0xcec7b9 : type === 'mall' ? steel : cream;
  quad(b, 0, len, -7, roof, 0, tone);
  for (let j = 0; j < count; j++) {
    const a = j * span + .24, c = (j + 1) * span - .24;
    const mid = (a+c)/2;
    L.foyer(b, panel(edge, a, c, -.4, 4.28, .12), (j + side) % 8);
    if (j % 3 === 1) {
      quad(d, mid - .74, mid - .67, 0, 3.15, .24, steel);
      quad(d, mid + .67, mid + .74, 0, 3.15, .24, steel);
      for (const x of [mid - .12, mid + .12]) quad(d, x-.035, x+.035, .83, 1.52, .27, cream);
    }
    quad(d, mid - .055, mid + .055, 0, 4.28, .23, smoke);
    quad(d, a, c, 3.1, 3.18, .23, steel);
    if (j % 2) L.light(d, panel(edge, mid - 1.02, mid + 1.02, 3.74, 3.86, .18), 'white');
    quad(b, a - .39, a + .08, -1.36, 4.57, .36, tone);
    if (j % 2 === 0) quad(d, a - .34, a - .08, -.36, 4.48, .42, smoke);
    L.foyer(b, panel(edge, a, c, 4.95, roof - .24, .121), (j + 2*side + 3) % 8, 0xc4dce8);
    quad(d, mid - .086, mid + .086, 4.95, roof - .16, .19, smoke);
  }
  bar(b, 0, len, 4.09, 4.97, .04, 1.96, tone);
  quad(d, 0, len, 4.56, 4.72, 2.02, smoke);
  L.light(b, panel(edge, .12, len-.12, 4.08, 4.22, 2.07), type === 'mall' ? 'pearl' : 'lobby');
  bar(b, 0, len, roof - .74, roof, 0, 1.02, tone);
  if (type === 'arcade' || type === 'mall') {
    for (let j = 0; j < count; j++) {
      const x = span * j + .08;
      quad(d, x - .17, x + .17, 4.95, roof - .74, .8, cream);
      L.light(d, panel(edge, x+.65, x+span-.65, roof - 1.09, roof - .92, .9), 'white');
    }
  }
  if (type === 'arcade') {
    // The Avenue building has an angled band that rises between the
    // two shopping floors. It reads from the opposite pavement too.
    const x = .42 * len, y = .55 * len;
    quad(b, 0, x, 5, 6.4, 1.1, oak);
    quad(b, y, len, roof - 2.17, roof - .77, 1.1, oak);
    const {p} = edge;
    b.pushQuad(0, p(x,5,1.1), p(x,6.4,1.1), p(y,roof-.77,1.1), p(y,roof-2.17,1.1), oak);
  }
}

function floors(L, e, i, { base, top, rows, type }) {
  const { len, quad, bar } = e, { b, d } = L;
  const dark = type === 'offices';
  const stone = dark ? 0x7d685e : cream;
  const a = .97, c = len - .97;
  quad(b, 0, len, base, top, 0, stone);
  const groups = Math.ceil(len / 35);
  for (let j = 0; j < groups; j++) {
    const u = a + (c-a) * j / groups, v = a + (c-a) * (j+1) / groups;
    L.room(b, e, i+8*j, u, v, base + .34, top - .85, dark ? 0xf5efec : 0xf5fdff, .2, 0, rows);
  }
  const n = Math.ceil(len / (dark ? 4.1 : 3.73));
  for (let j = 0; j <= n; j++) {
    const x = a + (c-a) * j / n;
    quad(d, x-.27, x+.27, base, top, .26, stone);
  }
  for (let j = 0; j < rows; j++) {
    const y = base + .34 + (top - base - 1.19) * j / rows;
    quad(b, 0, len, y - .17, y + .63, .34, stone);
  }
  const shade = type === 'arcade' ? 0x908674 : steel;
  bar(b, 0, len, top - .81, top, 0, .78, shade);
  L.light(b, panel(e, .4, len - .4, top - .92, top - .78, .82), 'lobby');
  if (dark) {
    const y = (base+top)/2;
    quad(b, 0, len, y - .51, y + .42, .49, cream);
    for (const j of [.021,.479,.938]) quad(b, j * len, (j + .041) * len, y, top, .47, cream);
    for (const j of [.076,.312,.906]) quad(b, j * len, (j + .026) * len, base, y, .47, cream);
  }
}

// Flush panels lie on the collision plane. Split the surface around
// each lamp instead of stacking coplanar faces. The long bridge sits on
// shops on both sides. Only its open centre gets a line of lights.
function ceiling({ b, light }, [a,c,,f], y, narrow) {
  const point = (t,u) => [
    a[0]+t*(c[0]-a[0])+u*(f[0]-a[0]), y, a[1]+t*(c[1]-a[1])+u*(f[1]-a[1]),
  ];
  const panel = (x,z,r,v) => [point(x,z),point(r,z),point(r,v),point(x,v)];
  const section = (x,z,r,v,tone) => b.pushQuad(0, ...panel(x,z,r,v), tone);
  const coat = 0xe2dbcb;
  const start = narrow ? .025 : .479, end = narrow ? .975 : .626;
  for (const [u,v] of [[0,.19],[.23,.77],[.81,1]]) {
    const n = narrow ? 5 : 1;
    for (let j = 0; j < n; j++) section(j/n,u,(j+1)/n,v,j%2 === 1 ? 0xd2cbbd : coat);
  }
  for (const z of [.19,.77]) {
    section(0,z,start,z+.04,coat);
    section(end,z,1,z+.04,coat);
    section(start,z,end,z+.011,smoke);
    section(start,z+.029,end,z+.04,smoke);
    let x = start;
    for (let j = 0; j < 3; j++) {
      const u = start + (end-start)*(j+.13)/3;
      const v = start + (end-start)*(j+.87)/3;
      section(x,z+.011,u,z+.029,smoke);
      light(b, panel(u,z+.011,v,z+.029), narrow ? 'white' : 'pearl');
      x = v;
    }
    section(x,z+.011,end,z+.029,smoke);
  }
}

export function podium(L, { coll, far, finishes }, pts, type, top, rows, low) {
  const base = low ?? (type === 'arcade' ? 12.67 : 9.78);
  const raised = low !== undefined;
  if (raised) ceiling(L, pts, base, type === 'link');
  slab(L.b, pts, top, 0x808480);
  walls(pts, (e,i) => {
    if (!raised) glazing(L,e,i,type,base);
    if (rows > 0) floors(L,e,i,{ base, top, rows, type });
    if (type === 'link') {
      L.foyer(L.b, panel(e, 0, e.len, base, top, 0), i, 0xd2d7da);
      for (const y of [base,top - .71]) e.quad(L.b, 0, e.len, y, y+.71, .04, cream);
      e.quad(L.d, 0, e.len, (base+top)/2, (base+top)/2+.17, .11, smoke);
    }
  });
  coll.push({ pts, h: top, ...(raised ? { low } : {}) });
  // Dim bridges and car parks keep the street distinct from occupied offices.
  finishes.push({ arcade: 2, mall: 2, link: 10, wing: 2, park: 11, offices: 1 }[type]);
  far.push(mass(pts, low ?? -7, top, type === 'offices' ? 0x65524b : 0xe0dbd3));
}

export function plaza(L, key, scheme) {
  // Local rectangles approximate the long sides of ways 372705237,
  // 372705240 and 372705242. The central opening at 203 stays clear.
  if (key === 301 || key === 302) {
    const west = key === 301;
    const r = west ? rectangle(-5.82,-64.7,49.85,-43.6) : rectangle(-55.34,-48.63,4.1,-28.3);
    podium(L, scheme, r, 'mall', 9.78, 0);
    if (west) {
      const wing = rectangle(-4.21,-62.32,110.33,-46.13);
      podium(L, scheme, wing, 'offices', 37.4, 8, 9.78);
      // Recessed roof ventilation, facing away from the square.
      const height = 38.96;
      for (let i = 0; i < 8; i++) {
        const x = cm(2.01 + i * 14.2), box = rectangle(x,-59.12,x+6.62,-53.36);
        slab(L.d, box, height, steel);
        walls(box, ({quad,len}) => quad(L.d,0,len,37.4,height,0,smoke));
      }
    }
  }
  if (key === 401) podium(L,scheme,rectangle(-26.9,-48.58,-16.93,11.33),'park',24.9,5);
  if (key === 403) podium(L,scheme,rectangle(23.43,.27,45.73,15.24),'park',24.9,5);
}
