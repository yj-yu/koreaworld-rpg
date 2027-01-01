// Ground-detail pass for the east side of the modern station. The historic
// granite already occupies its own atlas and is left in its original frame.
// See scripts/blender/station_seoul.md for the photographs and estimates.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import sharp from 'sharp';

// Fit below the 20 mm contact shadows in public/npc/foot-shade.js.
const pots = [1293.75, 1303.75, 1313.75], row = -580, lift = .012;
const body = [[-588.8,1284.5],[-588.8,1323],[-572,1323],[-570,1313],[-570,1284.5]];
// Leave the 2.6 m path through the north landing and the southeast bend
// exposed. The three joins meet exactly on the terrain triangle edges.
const panels = [
  [[-588.8,1273],[-588.8,1284.5],[-584.5,1284.5],[-584.5,1273]],
  body, [[-580,1284.5],[-570,1284.5],[-570,1280]],
];
const clamp = v => Math.max(0, Math.min(1, v));
const smooth = v => clamp(v) ** 2 * (3 - 2 * clamp(v));
const byte = v => Math.max(0, Math.min(255, Math.round(v)));
const ink = (rgb, f) => rgb.map(c => byte(c * f));

function landing() {
  const result = [];
  for (let x = -590; x < -570; x += 10) for (let z = 1270; z < 1330; z += 10) {
    const a = [x,z], b = [x,z+10], c = [x+10,z+10], d = [x+10,z];
    for (const tri of [[a,b,d], [b,c,d]]) for (const panel of panels) {
      let p = tri;
      panel.forEach(([u,v], i) => {
        const [s,t] = panel[(i+1) % panel.length];
        const side = ([x,z]) => (x-u)*(t-v) - (z-v)*(s-u);
        p = p.flatMap((q,j) => {
          const r = p[(j+1) % p.length], l = side(q), m = side(r);
          const out = l >= -1e-6 ? [q] : [];
          if (l*m < -1e-6) out.push(q.map((a,k) => a + (r[k]-a)*l/(l-m)));
          return out;
        });
      });
      for (let i = 1; i < p.length-1; i++) result.push([p[0], p[i], p[i+1]]);
    }
  }
  return result;
}

// Reclaim just the four octagonal steel base sleeves hidden by the revised
// terrain. Keep their long shafts, heads and every visible part of the fifth
// one. Check each face before dropping it, including its rim under the soil.
function trimBases(p, node, plaza, heightAt) {
  const m = node.getWorldMatrix();
  const sleeves = [[-552.86,1125.85],[-552.86,1251.85],[-534.85,1125.85],[-534.85,1215.85]];
  const counts = sleeves.map(() => 0), map = [], pos = p.getAttribute('POSITION');
  const indices = p.getIndices(), next = [];
  let kept = 0;
  for (let i = 0; i < pos.getCount(); i++) {
    const [x,y,z] = pos.getElement(i, []).map((v,j) => plaza[j]+m[j+12]+v*m[j*5]);
    const s = sleeves.findIndex(([u,v]) => {
      const d = Math.hypot(x-u,z-v);
      return d > .115 && d < .19 && y < 32;
    });
    if (s < 0) map.push(kept++);
    else {
      assert.ok(y + .18 < heightAt(x,z), 'exposed lamp socket');
      counts[s]++;
      map.push(-1);
    }
  }
  assert.deepEqual(counts, [40,40,40,40]);
  const src = indices.getArray();
  for (let i = 0; i < src.length; i += 3) {
    const t = [map[src[i]],map[src[i+1]],map[src[i+2]]];
    if (t.every(k => k < 0)) continue;
    assert.ok(t.every(k => k >= 0));
    next.push(...t);
  }
  assert.equal(src.length-next.length, 4 * 22 * 3);
  indices.setArray(Uint16Array.from(next));
  // Shift the origin by a whole number of existing 14 mm grid cells. This
  // makes room west of the old unsigned grid without requantizing the lamps.
  const shift = 2048;
  for (const attr of p.listAttributes()) {
    const old = attr.getArray(), size = attr.getElementSize();
    const out = new old.constructor(kept * size);
    map.forEach((j,i) => {
      if (j < 0) return;
      out.set(old.subarray(i*size, i*size+size), j*size);
      if (attr === pos) {
        assert.ok(out[j*size] + shift < 65536);
        out[j*size] += shift;
      }
    });
    attr.setArray(out);
  }
  const [x,y,z] = node.getTranslation();
  node.setTranslation([x-shift*m[0],y,z]);
}

const groundUV = (x,z) => [(z-1272.5)*16/960, (x+589.5)*16/320];
const lightUV = (x,z) => [(x+590)/22 * 2/3, (z-1272)/52];

function append(p, m, doc, plaza, heightAt) {
  const attrs = ['POSITION','NORMAL','COLOR_0'].map(k => p.getAttribute(k));
  const index = p.getIndices(), data = attrs.map(a => Array.from(a.getArray()));
  const [pos,normal,color] = data, faces = Array.from(index.getArray());
  const start = { vertices: pos.length/3, indices: faces.length };
  const uv = [], light = [];
  const pair = (a, vals) => a.push(...vals.map(v => Math.round(clamp(v)*65535)));
  // Neutral swatches isolate all older posts and the tree grille.
  for (let i = 0; i < start.vertices; i++) {
    pair(uv,[936/960,128/320]);
    pair(light,[0,0]);
  }
  function vertex(point, n, tint, tex, spill) {
    const i = pos.length/3, length = Math.hypot(...n);
    point.forEach((v,k) => {
      const q = Math.round((v-plaza[k]-m[k+12])/m[5*k]);
      assert.ok(q >= 0 && q <= 65535);
      pos.push(q);
    });
    normal.push(...n.map(v => Math.round(127*v/length)));
    color.push(...tint,255);
    pair(uv,tex);
    pair(light,spill);
    return i;
  }
  const snap = (v,k) => {
    const origin = plaza[k] + m[12+k], step = m[k*5];
    return origin+step*Math.round((v-origin)/step);
  };
  const grid = new Map();
  for (const tri of landing()) for (const [a,b] of tri) {
    const x = snap(a,0), z = snap(b,2), key = [x,z].join(',');
    if (!grid.has(key)) {
      const n = [heightAt(x-.5,z)-heightAt(x+.5,z),1,heightAt(x,z-.5)-heightAt(x,z+.5)];
      grid.set(key, vertex([x,heightAt(x,z)+lift,z],n,[255,255,255],groundUV(x,z),lightUV(x,z)));
    }
    faces.push(grid.get(key));
  }

  // Timber boxes stand between the entrance axes. A faceted, irregular crown
  // keeps its silhouette as the viewer turns. No billboard or alpha pass.
  function planter(z, seed) {
    const y = heightAt(row,z)+lift, h = .71, pot = .61;
    const swatch = (u,v) => [u/960,v/320];
    const lit = (u,v) => [(128 + (u-820)*64/140)/192,v/320];
    const corner = [[-1,-1],[-1,1],[1,1],[1,-1]];
    const at = ([x,w],dy) => [row+x*pot,y+dy,z+w*pot];
    const quad = (a,b,c,d) => faces.push(a,b,c,a,c,d);
    corner.forEach((a,i) => {
      const b = corner[(i+1)%4], n = [a[0]+b[0],0,a[1]+b[1]];
      const v = (pt,u,d) => vertex(at(pt,d ? -.025 : h),n,[244,237,231],swatch(u,d ? 84 : 8),lit(u,d ? 84 : 8));
      quad(v(a,824,1),v(b,952,1),v(b,952,0),v(a,824,0));
    });
    quad(...corner.map(([u,v]) => vertex(at([u,v],h),[0,1,0],[222,216,202],
      swatch(862+u*32,127+v*32),lit(862+u*32,127+v*32))));
    // Three uneven rings, broadest at the shoulder. Duplicate only the UV
    // seam and the four cap vertices so the needles wrap over the top.
    function ring(level, cap=false) {
      const n = level===2 ? 4 : 5;
      return Array.from({length:cap ? n : n+1},(_,k) => {
        const i = k%n, angle = i*Math.PI*2/n+seed*1.94+level*.12;
        const x = Math.cos(angle), w = Math.sin(angle);
        const jitter = Math.sin(2*angle + seed*3.3);
        const radius = [.36,.61,.355][level] + jitter*[.055,.074,.076][level];
        const dy = [h-.06, 1.16+.09*jitter, 1.55+.06*seed-(i ? .11+.08*jitter : 0)][level];
        const a = row+x*radius+level*.038*Math.sin(seed*2);
        const b = z+w*radius+level*.035*Math.cos(seed*3);
        const u = cap ? 887+x*46 : 824+126*k/n;
        const v = cap ? 221+w*42 : [306,243,178][level];
        const tint = [[111,128,98],[226,244,208],[242,255,218]][level];
        return vertex([a,y+dy,b],[x,[-.32,.32,1.28][level],w],tint,swatch(u,v),lit(u,v));
      });
    }
    function band(a,b) {
      let i=0, j=0;
      const n=a.length-1, m=b.length-1;
      while (i<n || j<m) {
        if ((j+1)*n <= (i+1)*m) faces.push(a[i],b[j],b[++j]);
        else faces.push(a[i],b[j],a[++i]);
      }
    }
    const middle = ring(1);
    band(ring(0),middle);
    band(middle,ring(2));
    const [a,b,c,d] = ring(2,true);
    quad(a,d,c,b);
  }
  pots.forEach(planter);
  assert.ok((faces.length-start.indices)/3 <= 131);
  attrs.forEach((a,i) => a.setArray(a.getArray().constructor.from(data[i])));
  index.setArray(Uint16Array.from(faces));
  for (const [k,values] of [uv,light].entries()) p.setAttribute('TEXCOORD_'+k,
    doc.createAccessor().setType('VEC2').setNormalized(true)
      .setArray(Uint16Array.from(values)).setBuffer(attrs[0].getBuffer()));
  return start;
}

function pixels(width,height,sample) {
  const data = Buffer.alloc(3*width*height);
  for (let j = 0; j < height; j++) for (let i = 0; i < width; i++)
    data.set(sample(i,j).map(byte), 3*(i+width*j));
  return data;
}
function seed(x,y) {
  let i = Math.imul(x+4619,0x192cb341) ^ Math.imul(y+511,0x8da6b343);
  i = Math.imul(i ^ (i>>>14),0x34fe058b);
  return ((i ^ (i>>>16)) >>> 0) / 4294967296;
}
function stone(i,j) {
  const a = i>>3, b = j>>3, u = i&7, v = j&7;
  const x = (j+.5)/16-589.5, z = (i+.5)/16+1272.5;
  // Square flags, occasional charcoal inserts, a narrow tread and the
  // tactile apron in front of the centre bay. No route or exit numbers.
  const speckle = (Math.floor(6*seed(u,v))-2)*.009;
  const joint = !u || !v ? .76 : u===1 || v===1 ? 1.04 : 1;
  const insert = (a+3*b)%7 === 0 && b%3 === 1;
  const shade = .957 + Math.floor(seed(a,b)*6)*.015;
  let c = ink(insert ? [137,134,135] : [183,180,178],shade*joint + speckle);
  if (x < -587.5) c = ink([138,140,144],joint+speckle);
  const stud = x >= -587.5 && x < -587.16 && Math.abs(z-1298)<3.62;
  const bar = x >= -587.16 && x < -571.5 && Math.abs(z-1300)<.16;
  if (stud || bar) {
    const ridge = stud ? ((i&1) && (j&1) ? 1.16 : .91) : (i&1) ? 1.10 : .88;
    c = ink([230,177,77],ridge*(j%5===0 ? .9 : 1)+speckle);
  }
  // Baked ambient occlusion at the lower canopy and beneath each timber sill.
  let f = 1-.23*clamp((-581-x)/7);
  for (const p of pots) {
    const dx = Math.max(0, Math.abs(x-row)-.55), dz = Math.max(0, Math.abs(z-p)-.55);
    f *= 1-.55*Math.exp(-5*(dx*dx+dz*dz));
  }
  return ink(c,f);
}
function wood(x,y) {
  const r = y%10, edge = Math.min(x,128-x);
  const grain = seed(x>>3,y)*.12 + .043*Math.sin(x*.48 + y + .8*Math.sin(x*.14+y));
  let c = ink([161,93,55],.51+.39*Math.sin((r+.6)*Math.PI/10)+grain);
  if (r < 1 || r >= 9 || y>69) c = ink([48,32,24],1+grain);
  if (edge < 13) {
    const bolt = Math.hypot(edge-6,r-4);
    c = ink([92,54,32],.49+.59*Math.sin(edge*Math.PI/13)+grain);
    if (bolt < 3.5) c = bolt < 1.5 ? [59,48,39] :
      ink([180,170,143],r>4 ? .56 : 1);
  }
  const handle = Math.hypot(x-64,y-31);
  if ((Math.abs(x-64)<=7 && y>=27 && y<=30) || (handle>=5 && handle<7 && y>=30))
    c = [43,38,32];
  return ink(c,.76+.24*clamp((76-y)/32));
}
function surface(i,j) {
  if (i<820) return stone(i,j);
  if (j<92) return wood(Math.max(0,Math.min(i-824,128)), Math.max(0,j-8));
  if (j<166) {
    if (i>906) return [255,255,255];
    const r = Math.max(Math.abs(i-862), Math.abs(j-127)), grain = seed(i,j);
    if (r>26) return ink([130,81,49],.68+.31*grain);
    return ink([50,49,29],.46+.83*grain);
  }
  // Layers of needles catch light in small clusters against a dark centre.
  const x = (126+i-824)%126, y = j-166;
  const tuft = seed((x+((y>>3)&1)*3)>>3,y>>3);
  const fleck = seed(x>>1,(2*y+x)>>2);
  const n = seed(x,y);
  const f = (.38 + tuft*.29 + fleck*.30 + n*.42) * (1-.38*y/154);
  return ink(n>.89 ? [137,153,69] : [78,114,54],f);
}

function pool(i,j,hub) {
  if (i>=128) {
    const u = Math.floor(820+(i-127.5)*140/64), v = Math.floor((j+.5)*320/256);
    return ink(surface(u,v), v<166 ? .28 : .27-.13*smooth((v-208)/96));
  }
  const x = -590 + (i+.5)*22/128, z = 1272 + (j+.5)*52/256;
  const dx = x-hub[0], dz = z-hub[2];
  // The lower soffit in station_seoul.py carries two rows of ten lights.
  // Cool recessed lights overlap the warmer pairs of sliding doors.
  let cool = 0, warm = 0;
  for (let bay = 100; bay <= 140; bay += 10) {
    const v = dz-bay;
    for (const pole of [-2.55,.81]) for (const k of [-2.5,2.5]) {
      const r = (dx-pole)**2 + (v-k)**2;
      cool += 25/(1+r/12)**2 + 11/(1+r/54)**2;
    }
    warm += 39 * Math.exp(-(((dx+3.9)/6)**2 + (v/3.3)**2));
    for (const k of [-2,2]) warm += 23*Math.exp(-(((dx+2)/6.4)**2 + ((v-k)/1.05)**2));
  }
  cool += 21 * Math.exp(-((dx-7)**2/105));
  const north = Math.max(Math.min(-584.5-x, z-1273), z-1284.5,
    Math.min(x+580, z-1284.5+.45*(x+580)));
  const edge = Math.min(north, -570-x, 1323-z, -570-x-.2*(z-1313));
  let visible = smooth((edge-.34)/2.4);
  for (const p of pots)
    visible *= 1-.85*Math.exp(-((x-row)**2+(z-p)**2)/.96);
  const tint = stone(Math.floor((z-1272.5)*16),Math.floor((x+589.5)*16));
  return ink([.85*cool+warm,.95*cool+.81*warm,cool+.58*warm]
    .map((v,k) => v*(.63+.37*tint[k]/177)),visible);
}

function updateMeta(text,plaza,heightAt) {
  const item = JSON.parse(text).meta.find(m => m.id === 'seoul-station-street');
  assert.ok(item && !item.collF && !item.ry && [159,195].includes(item.r));
  const token = JSON.stringify(item), mm = v => Math.round(v*1000)/1000;
  assert.ok(text.includes(token));
  const boxes = pots.map((z,i) => {
    const u = row-plaza[0], v = z-plaza[2];
    return [u-.61,u+.61,v-.61,v+.61,heightAt(row,z)+lift+1.55+.06*i-plaza[1]].map(mm);
  });
  const other = item.coll.filter(c => !boxes.some(b => b.slice(0,4).every((a,j) => c[j]===a)));
  assert.deepEqual(other, [[-44.16,-43.56,2.54,3.14,-2.1]], 'existing tree grille');
  return text.replace(token,JSON.stringify({...item, r:195, coll:[...other,...boxes]}));
}

// Rebuild on a new DEM or source export. A signed street GLB with the same
// landing can pass through byte for byte. Remove only our own appended range
// if the historic fitter needs the three original lamp attributes again.
export function stationApron(doc,node,hub,plaza,heightAt) {
  const [p] = node.getMesh().listPrimitives();
  const mat = p.getMaterial(), base = p.getExtras().stationApron;
  assert.equal(mat.getName(),'Street_Stone');
  const dem = [];
  for (let x=-590; x<=-570; x+=10) for (let z=1270; z<=1330; z+=10) dem.push(heightAt(x,z));
  const key = createHash('sha256').update(JSON.stringify([4,hub,plaza,...dem])).digest('hex').slice(0,16);
  return {
    current: base?.key === key,
    meta: text => updateMeta(text,plaza,heightAt),
    detach() {
      if (!base) return;
      for (const k of ['TEXCOORD_0','TEXCOORD_1']) p.getAttribute(k).dispose();
      for (const tex of [mat.getBaseColorTexture(),mat.getEmissiveTexture()]) tex.dispose();
      for (const a of p.listAttributes()) a.setArray(a.getArray().slice(0,base.vertices*a.getElementSize()));
      const idx = p.getIndices();
      idx.setArray(idx.getArray().slice(0,base.indices));
    },
    async bake() {
      if (!base) trimBases(p,node,plaza,heightAt);
      const old = append(p,node.getWorldMatrix(),doc,plaza,heightAt);
      p.setExtras({...p.getExtras(),stationApron:{...old,key}});
      const texture = (name,data) => doc.createTexture(name).setMimeType('image/png').setImage(data);
      // Pack both maps with independent palettes. Avoid dithering the
      // small map, so the outer ring and the lamp swatch remain black.
      const palette = (width,height,sample) => sharp(pixels(width,height,sample),
        {raw:{width,height,channels:3}}).png({palette:true,quality:96,dither:0,compressionLevel:9,effort:8}).toBuffer();
      const albedo = await palette(960,320,surface);
      const irradiance = await palette(192,256,(i,j) => pool(i,j,hub));
      mat.setBaseColorTexture(texture('StationStone',albedo))
        .setEmissiveTexture(texture('EastSoffit',irradiance))
        .setEmissiveFactor([1,1,1]).setExtras({...mat.getExtras(),receiveShadow:true});
      mat.getBaseColorTextureInfo().setWrapS(33071).setWrapT(33071);
      mat.getEmissiveTextureInfo().setTexCoord(1).setWrapS(33071).setWrapT(33071);
    },
  };
}
