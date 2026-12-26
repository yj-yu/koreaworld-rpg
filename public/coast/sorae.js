// Old Suin line, Sorae to Wolgot. The modern railway is a separate crossing.
// OSM ways 226702950, 361724779 and 361724790, © OpenStreetMap contributors
// https://www.openstreetmap.org/copyright (ODbL). The marked way includes
// the landings. Gyeonggi Tourism lists the steel bridge itself at 126.5 m.
// https://ggtour.or.kr/travel-info/tourism-info/7259634b-746a-11ee-b910-0242ac120002
// Incheon Tour shows the red plate girders, the glass over the old track,
// the widened bay and the tidal marks on the piers. Sizes estimated from
// those views except for span length and the 762 mm railway gauge.
// https://itour.incheon.go.kr/ssst/ssst/detail.do?cotId=ITD21122814445089920
import { at, model, lettering } from './steel.js';

const { abs, max, min, hypot } = Math;
const north = -96, south = 134, end = 63.25, bay = 10.5;
const red = 0xa5382c, rust = 0x793227, lip = 0xb94a3a, dark = 0x523224;
const zinc = 0xabada6, steel = 0x747978, granite = 0xc2b7a3, mortar = 0x8e8373;
const timber = 0x74513a, stained = 0x553c2c, edge = 0x857663;
const web = 1.33;
const feet = [-51, -37.5, -24, -bay, bay, 24, 37.5, 51];

function bearing({ x, z, xz }) {
  const [ax, az] = xz(37.3970451, 126.7387155), [bx, bz] = xz(37.3958472, 126.7392907);
  const len = hypot(bx - ax, bz - az), u = (bx - ax) / len, v = (bz - az) / len;
  // The old embankments meet the span at small angles. Follow them as
  // far as dry ground on both versions of the estuary terrain.
  const skew = (a, b, [i, j]) => ((j - b) * u - (i - a) * v) / ((i - a) * u + (j - b) * v);
  const n = skew(ax, az, xz(37.3981194, 126.7381684));
  const s = skew(bx, bz, xz(37.3952626, 126.7396371));
  const offset = a => n * min(0, a + len / 2) + s * max(0, a - len / 2);
  return { x, z, u, v, offset, half: len / 2 };
}

function readings(f) {
  return [north, south, -85, -78, -f.half, -67, ...feet, 0, f.half, 86, 100, 115, 130]
    .flatMap(a => (abs(a) < end ? [0] : [-1.42, 0, 1.42]).map(b => at(f, a, f.offset(a) + b)));
}
export const samples = site => readings(bearing(site));

// The centre is on water. Wait for the banks when only the sea is visible.
export function ready({ x, z, height }) {
  return height(x-34, z-90) > .12 && height(x+51, z+124) > .12;
}

// The long way down to Wolgot changes with the elevation tile. The old
// 2.6 m path may skirt the water or be absent. Give the crossing a deck
// of its own and terminate it on the actual bank, not on the water mask.
export function build(site) {
  const { THREE, x, z, height } = site, f = bearing(site);
  const h = readings(f).map(p => height(...p));
  const y = max(6.72, max(...h) + .16), y0 = h[1] + .11, y1 = h[4] + .11;
  const m = model(THREE, x, z);
  // Abutments and ramp trestles carry the steel down to the bank.
  // Anchor every support to a reading on its own side of the channel.
  for (const dir of [-1, 1]) {
    const s = dir * end;
    m.block(f, s-.6, s+.6, -1.8, 1.8, -.55, y-.84, 0x9f9789, true);
    m.block(f, s-.71, s+.71, -1.98, 1.98, y-.84, y-.26, 0xc4baaa, true);
  }
  const b = (a, w) => at(f, a, f.offset(a) + w);
  const outline = (a, c, l, r) => [b(a, l), b(c, l), b(c, r), b(a, r)];
  function panel(a, c, low, high, width) {
    const point = (s, w, dy) => {
      const [X,Z] = b(s, w);
      return [X, low + (high - low) * (s - a) / (c - a) + dy, Z];
    };
    const floor = m.solid(outline(a, c, -width, width), min(low, high) - .26, max(low, high));
    floor.walkableRoof = true;
    if (high !== low) {
      floor.rise = [a, low, c, high];
      floor.thickness = .26;
    }
    return section(m, a, c, point, width, min(low, high), max(low, high), outline);
  }
  for (const [i, a] of feet.entries()) pier(m, f, a, h[18 + i], y);
  for (const [a, c, h0, h1] of [[north, -f.half, y0, y], [-f.half, -end, y, y],
    [end, f.half, y, y], [f.half, south, y, y1]]) {
    const r = panel(a, c, h0, h1, 1.48);
    r.paving(false);
    r.barriers();
    r.base(edge);
    if (a === north) r.exhibit();
    // End-bearings over the sloping foreshore. Stop below the walkway.
    for (const u of [-85, -f.half, f.half, 86, 100, 115, 130]) {
      if (u < a || u >= c) continue;
      const v = f.offset(u), top = h0 + (h1-h0)*(u-a)/(c-a) - .26;
      m.block(f, u-.32, u+.32, v-.69, v+.69, -.55, top-.32, 0xa59f95, true);
      m.block(f, u-.41, u+.41, v-1.32, v+1.32, top-.32, top+.04, granite, true);
    }
  }
  for (const [a, c] of [[-end, -bay], [bay, end]]) {
    const r = panel(a, c, y, y, 1.72);
    r.paving(true);
    r.barriers();
    r.base(rust);
    for (const side of [-1, 1]) beam(m, f, y, a, c, side);
  }
  const middle = panel(-bay, bay, y, y, 2.25);
  middle.gallery();
  middle.base(steel);
  // The rest bay replaces the tall red web with short grey crossbeams.
  for (const d of [-1, 1]) {
    const v = d * web;
    m.block(f, -bay, bay, v-.09, v+.09, y-.8, y-.26, 0x4b4a46, false, v-.09, v+.09, true);
    m.block(f, -bay, bay, v-.14, v+.14, y-.84, y-.8, steel);
  }
  for (let i=-4; i<=4; i++) {
    const s = i * bay / 4;
    m.block(f, s-.125, s+.125, -2.21, 2.21, y-.55, y-.26, 0x626563);
  }
  return { ...m.finish(), axis: [f.u, f.v] };
}

// A ribbon between two stations. All the details follow the same plane
// as the walker, including the cross joints and the two worn rails.
function section(m, a, c, p, radius, bottom, top, outline) {
  const { face } = m;
  const strip = (l, y, r, h, tint, start = a, stop = c) =>
    face(p(start,l,y), p(start,r,h), p(stop,r,h), p(stop,l,y), tint);
  const count = Math.ceil((c - a) / 2.35);
  function base(color) {
    strip(radius, -.26, -radius, -.26, dark);
    for (const side of [-1, 1]) {
      const w = side * radius;
      strip(w, 0, w, -.26, color);
      strip(w, -.21, w + side * .05, -.21, lip);
    }
  }
  function paving(glass) {
    // The two narrow rails continue through paving onto the ribbed glass.
    // 762 mm between their inner faces.
    const panes = Math.ceil((c - a) / (glass ? 1.25 : .85));
    const w = glass ? .74 : 0;
    if (!glass) strip(-.381,0,.381,0,granite);
    else {
      strip(-w,0,w,0,0x53827d);
      for (let i = -11; i <= 11; i++) {
        const q = i*.062;
        strip(q-.008,.004,q+.008,.004,i%4 ? 0x65918d : 0x87b0a4);
      }
    }
    for (const d of [-1,1]) {
      strip(d*(glass ? w : .42),0,d*radius,0,glass ? granite : 0xbab4a9);
      strip(d*.381,.006,d*.42,.006,0x564942);
      strip(d*.381,.008,d*.392,.008,steel);
      if (glass) strip(d*(w-.03),.007,d*w,.007,0x3c4845);
    }
    for (let i = 1; i < panes; i++) {
      const u = a + (c-a)*i/panes;
      if (glass) {
        strip(-w,.012,w,.012,steel,u-.014,u+.014);
        // Dark paving joints at either side of each pane.
        for (const d of [-1,1]) {
          strip(d*w,.009,d*radius,.009,mortar,u-.1,u+.1);
          strip(d*w,.005,d*radius,.005,stained,u-.644,u-.615);
        }
      } else strip(-radius,.004,radius,.004,mortar,u-.097,u+.097);
    }
  }
  // A closed contact at each handrail. Split the longer inclines so a
  // player can also pass below them without meeting a tall invisible wall.
  function wall(w, h) {
    const n = max(1, Math.ceil((top - bottom) / .35));
    for (let i = 0; i < n; i++) {
      const s = a + i * (c-a)/n, t = a + (i+1) * (c-a)/n;
      const lo = p(s,0,0)[1], hi = p(t,0,0)[1];
      m.solid(outline(s, t, w-.04, w+.04), min(lo,hi)-.08, max(lo,hi)+h);
    }
  }
  function barriers() {
    for (const d of [-1,1]) {
      if (a === north && d < 0) continue;
      const w = d * (radius-.06);
      // The web and outer guard form one obstacle. Keep the walker
      // out of the thin space between them.
      if (radius > 1.5) {
        const inner=d*(web+.03), outer=d*radius;
        m.solid(outline(a,c,min(inner,outer),max(inner,outer)),bottom-.84,top+1.14);
      } else wall(w, 1.14);
      strip(w-.04,1.14,w+.04,1.14,zinc);
      strip(w,1.077,w,1.14,steel);
      if (radius > 1.5) {
        // Keep the clear part of the glass open above the web. Only the
        // frosted foot and thin edges need geometry in the opaque mesh.
        strip(w,.145,w,.586,0x9cafa9);
        strip(w,.586,w,.608,0xc5d1ca);
        strip(w,1.049,w,1.077,0xb5c8bf);
      }
      strip(w,.095,w,.145,zinc);
      if (radius < 1.5) for (const y of [.32,.52,.72,.92]) strip(w,y,w,y+.017,zinc);
      for (let i=0;i<count;i++) {
        const s=a+i*(c-a)/count;
        strip(w,0,w,1.135,steel,s,s+.054);
        face(p(s,w-.034,0),p(s,w+.034,0),p(s,w+.034,1.135),p(s,w-.034,1.135),zinc);
      }
    }
  }
  function gallery() {
    strip(-radius,0,radius,0,stained);
    const boards = 105, grain = [timber,0x75543e,0x684732,0x775841,0x6c4e3c];
    for (let i = 0; i < boards; i++) {
      const s = a+i*(c-a)/boards;
      strip(-radius,.005,radius,.005,grain[i%grain.length],s,s+.19);
    }
    // Clear central paving and two strips of wood. The alternating panes
    // are inclined outwards above the rest bay.
    strip(-.82,.012,.82,.012,granite);
    for (const d of [-1,1]) strip(d*.381,.021,d*.42,.021,dark);
    for (let i=1;i<28;i++) {
      const s=a+(c-a)*i/28;
      strip(-.82,.017,.82,.017,edge,s-.07,s+.07);
    }
    for(const d of [-1,1]) {
      wall(d*(radius-.04),1.46);
      const v = h => d * (radius-.04 + h * .25);
      strip(v(1.42),1.42,v(1.49),1.49,steel);
      strip(v(1.49)-.045,1.49,v(1.49)+.045,1.49,zinc);
      strip(v(.73),.73,v(.77),.77,zinc);
      for (let k=0;k<18;k++) {
        const s = a + (c-a)*k/18, t=a+(c-a)*(k+1)/18;
        strip(v(0),0,v(1.46),1.46,zinc,s,s+.041);
        for (let j=0;j<2;j++) {
          const y=j ? .77 : .065, h=j ? 1.42 : .73;
          if ((j+k)%2) strip(v(y),y,v(h),h,k%3===0 ? 0xb4bab0 : 0xc9c8bd,s+.041,t);
          else for (let i=0;i<9;i++) {
            const q=s+.053+(t-s-.05)*i/9;
            strip(v(y),y,v(h),h,i%2 ? stained : timber,q,q+.091);
          }
        }
      }
      for (const s of [a,c]) {
        const w=d*(web+.03);
        face(p(s,w,0), p(s,v(0),0), p(s,v(1.46),1.46), p(s,w,1.14), steel);
        const l = s===a ? s : s-.09;
        m.solid(outline(l,l+.09,min(w,v(0)),max(w,v(0))),bottom-.05,top+1.46);
      }
    }
  }
  // Original reliefs in the frames on the approach from Sorae. The
  // riverside photographs are references only. No image fetch or atlas.
  function exhibit() {
    const w = .06 - radius;
    wall(w, 2.12);
    const frame = 0x45413d;
    // 소래철교 on the slats by the old railway exhibit. A narrow backing
    // keeps the letters readable and hides their reverse from the harbour.
    const centre = a + (c-a)/20 + .04;
    strip(w+.027,1.03,w+.027,1.78,0x493c34,centre-1.08,centre+1.08);
    strip(w+.029,1.01,w+.029,1.09,0xb19264,centre-1.08,centre+1.08);
    lettering('소래철교', {
      소:[[.6,5.6,5,.5,9.4,5.6],[5,5.2,5,9],[0,9,10,9]],
      래:[[0,.8,4.1,.8,4.1,4.5,0,4.5,0,8.3,4.3,8.3],[6.3,.2,6.3,9.6],[6.3,4.6,9.2,4.6],[9.2,0,9.2,10]],
      철:[[1.7,0,4.3,0],[.1,1.5,5.9,1.5],[.2,5,3,1.5,5.8,5],[5.7,3.1,8.8,3.1],[8.8,0,8.8,5.4],
        [1.3,6.3,8.8,6.3,8.8,8.1,1.3,8.1,1.3,9.9,9,9.9]],
      교:[[1,.8,8.8,.8,8.8,6.8],[3,4,3,9],[6,4,6,9],[0,9,10,9]],
    }, (x,y) => p(centre+x*.039, w+.042, 1.43-y*.047), face, 0xf8f5e5);
    strip(w,.04,w,.19,frame);
    strip(w,2.02,w,2.12,frame);
    strip(w-.048,2.12,w+.048,2.12,zinc);
    for (let i=0; i<10; i++) {
      const s = a + (c-a)*i/10, t = a + (c-a)*(i+1)/10;
      strip(w,0,w,2.12,steel,s,s+.08);
      if (i%3===0) {
        for (let k=0; k<14; k++) {
          const u=s+.09+k*(t-s-.09)/14;
          strip(w,.19,w,2.02,k%3 ? timber : dark,u,u+.098);
        }
        continue;
      }
      const sky = i%2 ? 0x90918a : 0x98acac;
      const ink = i%2 ? 0x484742 : 0x573c32;
      const p0 = (u,y,d) => p(s+.08+(t-s-.08)*u,w+.01*d,.19+1.83*y);
      const rect = (u,v,U,V,col,d) => face(p0(u,v,d),p0(U,v,d),p0(U,V,d),p0(u,V,d),col);
      rect(0,0,1,1,sky,0);
      rect(0,0,1,.37,0x55696a,1);
      rect(0,.84,1,1,ink,1);
      rect(0,.37,1,.42,frame,1);
      for (const u of [.12,.48,.84]) rect(u,.11,u+.047,.37,0x53504a,2);
      // Alternate the narrow-gauge train and the old harbour skyline.
      if (i%2 === 0) {
        for (const u of [.04,.16,.28,.46,.74,.86]) {
          rect(u,.42,u+.1,.5+(u% .11),ink,2);
          rect(u+.02,.45,u+.05,.49,sky,3);
        }
        rect(.59,.42,.68,.76,0xc7bb9b,2);
        rect(.575,.71,.695,.75,red,3);
        rect(.6,.75,.67,.79,ink,2);
        continue;
      }
      for (const u of [.06,.52]) {
        rect(u,.445,u+.405,.69,ink,2);
        rect(u-.013,.69,u+.418,.725,frame,2);
        for (let j=0; j<4; j++) rect(u+.038+j*.09,.54,u+.104+j*.09,.65,sky,3);
        for (const x of [u+.055,u+.284]) rect(x,.406,x+.067,.463,frame,3);
      }

    }
  }
  return { base, paving, barriers, gallery, exhibit };
}

function beam(m, f, y, a, c, d) {
  const w = d * web, post = (s, v, dy) => {
    const [X,Z] = at(f,s,v);
    return [X,y+dy,Z];
  };
  m.block(f, a, c, w-.055, w+.055, y-.79, y+.44, red);
  m.block(f, a, c, w-.138, w+.138, y+.44, y+.482, lip);
  m.block(f, a, c, w-.14, w+.14, y-.84, y-.79, rust);
  const n = Math.round((c - a) / 1.95);
  for (let i = 0; i <= n; i++) {
    const s = a + .12 + (c-a-.24) * i / n;
    // Recess a vertical seam under every other cap joint.
    if (i%2 && i<n) m.block(f, s-.04, s+.04, w-.102, w+.102, y-.785, y-.26, rust, false, w-.102, w+.102, true);
    // The angle plate widens towards the foot. The paired rivets on the
    // cap read as dark dots at walking height, even on the base tier.
    const P = (u, v, h) => post(s+u, w-d*v, h);
    m.face(P(0,.055,.44),P(0,.14,.44),P(0,.32,.003),P(0,.055,.003),rust);
    m.face(P(-.038,.14,.44),P(.038,.14,.44),P(.038,.32,.003),P(-.038,.32,.003),lip);
    if (i%2===0 || i===n) m.face(P(0,-.128,-.79),P(0,.128,-.79),P(0,.128,-.26),P(0,-.128,-.26),dark);
    for (const v of [-.082,.082]) for (const u of i === n ? [-.05,.05] : [-.05,.05,.63,1.28])
      m.face(P(u-.021,v,.489),P(u,v+.022,.489),P(u+.021,v,.489),P(u,v-.022,.489),0x63291f);
  }
}

// Faceted cutwaters, with the narrower bearing at the head of each pier.
function pier(m, f, s, bed, y) {
  const r = abs(s) === bay ? 2.02 : 1.46;
  function contour(length, w, h) {
    const dx = length*.65;
    return [[length,w-dx],[dx,w],[ -dx,w],[-length,w-dx],[-length,-w+dx],[-dx,-w],[dx,-w],[length,-w+dx]].map(([a,b])=>{
      const [X,Z]=at(f,s+a,b);
      return [X,h,Z];
    });
  }
  const low = min(bed-.8, -.55);
  const layers = [[1.10,r+.27,low],[1.10,r+.27,.68],[1.01,r+.18,1.53],
    [.92,r+.08,y-2.4],[.76,r,y-2.4],[.68,r-.08,y-.93]];
  const colors = [0x413930, 0x685c4d, 0x9c9488, 0xb8b2a7, 0xcdc8bc];
  let last = contour(...layers[0]);
  const pts = last.map(([x,,z])=>[x,z]);
  for (let j=1;j<layers.length;j++) {
    const rim = contour(...layers[j]);
    for (let i=0;i<rim.length;i++) {
      const k = (i+1)%rim.length;
      m.face(last[i],last[k],rim[k],rim[i],colors[j-1]);
    }
    last = rim;
  }
  for (let i=1;i<last.length-1;i++) m.face(last[0],last[i+1],last[i],last[i],0x999289);
  m.block(f,s-.45,s+.45,-r+.1,r-.1,y-.93,y-.82,dark);
  for (const d of [-1,1]) {
    const w = d*web;
    m.block(f,s-.27,s+.27,w-.21,w+.21,y-.82,y-.72,steel);
  }
  m.solid(pts,low,y-.82);
}
