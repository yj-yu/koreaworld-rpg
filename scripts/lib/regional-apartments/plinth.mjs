import { walls, slab } from '../leveled-kit.mjs';
import { panel } from '../regional-highrises/windows.mjs';
import { foyer } from '../regional-highrises/foyer.mjs';
const silver = 0xabb6bb, light = 0xd4d2cc, shade = 0x36414a;

// The returning fronts of the Daejeon and Gwangju apartment blocks
// have a stone base and deeply recessed utility windows. Only the
// actual lobby receives a canopy and handles.
function basement(L,e,i,unit,deck,inside) {
  const { b,d } = L, { len,quad } = e;
  const city = unit.district;
  const stone = city === 'daejeon' ? 0x8c8581 : city === 'gwangju' ? 0x8f949d : light;
  quad(b,0,len,-7,deck,0,stone);
  if (len < 2.6) return;
  const n = Math.max(1, Math.round(len/4.07)), step = len/n;
  for (let j = 0; j < n; j++) {
    const s = step*j+.51, t = step*(j+1)-.51;
    const warm = city === 'ulsan' || (i+j+unit.number)%4 === 1;
    const index = warm ? (i+j)%5 : (i+j)%3+5;
    L.foyer(b,panel(e,s,t,.26,3.98,.081),inside && j%3 === 1 ? 4 : index);
    const mid = (s+t)/2;
    quad(d,mid-.06,mid+.06,.26,3.98,.13,silver);
    quad(d,s,t,3.24,3.33,.15,shade);
    if (inside) {
      // Recessed glazing and kick plates on the two sheltered walls.
      for (const u of [s,t]) {
        e.bar(d,u-.065,u+.065,.24,4.01,.04,.223,shade);
        quad(d,u-.033,u+.033,.31,3.94,.24,silver);
      }
      quad(d,s,t,.97,1.04,.18,silver);
      e.bar(d,s,t,.12,.31,.06,.29,shade);
      e.bar(d,s-.16,t+.16,3.86,4.1,.03,.42,shade);
      L.light(b,panel(e,s+.12,t-.12,3.49,3.56,.18),'pearl');
    }
    if (city === 'ulsan' && j%2 === 0)
      L.light(d,panel(e,s+.12,t-.12,3.61,3.78,.18),'white');
    if (j%3 === 2) quad(d,s-.45,s-.34,-1.14,deck,.09,light);
  }
  L.rooms(e,unit.number*7+i,.34,len-.34,4.63,deck-.28,2,.17,0xdee2e1);
  const split = (deck+4.18)/2;
  quad(b,0,len,split-.11,split+.49,.22,stone);
  quad(d,0,len,deck-.41,deck,.27,light);
  if (city === 'ulsan') {
    e.bar(b,0,len,4.12,4.66,0,1.33,shade);
    L.light(b,panel(e,0,len,4.19,4.31,1.39),'lobby');
  } else quad(b,0,len,4.11,4.26,.24,silver);
}

export function plinth(L, unit, plan, deck, hasEntry = true) {
  walls(plan,(e,i) => {
    const inside = unit.district === 'sokcho' && unit.number === 103 &&
      i >= 1 && i <= (hasEntry ? 3 : 2);
    if (!hasEntry || i !== unit.entry) basement(L,e,i,unit,deck,inside);
    else {
      if (e.len < 5.7) throw Error('Narrow apartment entrance');
      foyer(L,e,i,unit,deck);
    }
  });
  if (unit.district === 'ulsan') slab(L.b,plan,deck,0x767e7b);
}

// The map lane bends east under 103. Face the fittings downwards,
// parallel to each straight run. The lenses are set just off the sides
// of the centre line. The full clearance remains in the middle.
export function passage(L, deck) {
  const bend = [8.8,-4.2];
  for (const [a,c,n] of [[[-7.44,14.53],bend,6],[bend,[19.91,-12],3]]) {
    const dx = (c[0]-a[0])/n, dz = (c[1]-a[1])/n;
    const length = Math.hypot(dx,dz);
    for (let i = 0; i < n; i++) {
      const x = a[0]+(i+.5)*dx, z = a[1]+(i+.5)*dz;
      for (const side of [-1,1]) {
        const lamp = (u,w,h) => {
          const point = (s,t) => [x+(s*dx-t*dz)/length,deck-h,z+(s*dz+t*dx)/length];
          const v = side*1.82;
          return [point(-u,v-w),point(u,v-w),point(u,v+w),point(-u,v+w)];
        };
        L.d.pushQuad(0,...lamp(1.32,.22,.019),shade);
        L.light(L.b,lamp(1.14,.109,.044),'pearl');
      }
    }
  }
}
