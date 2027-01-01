import { PONDS, floors } from '../../public/palaces/pond-plan.js';
import { offload } from './palace-live.js';
export * from './palace-live.js';

// 임의 ry 회전 로컬 다각형 [[lx,lz],...] → 세계 폴리곤 pts + AABB (A04 세계평화의문 오목 날개 끝 본체)
// Rectangles use their four bounds directly. Avoid a separate list and
// four temporary points per wall when an entire block loads at once.
export function localPolyFootprint(x, z, local, ry, top, rect = false) {
  const cs = Math.cos(ry), sn = Math.sin(ry), count = rect ? 4 : local.length;
  const pts = new Float32Array(count * 2);
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let j = 0; j < count; j++) {
    const lx = rect ? local[j === 1 || j === 2 ? 1 : 0] : local[j][0];
    const lz = rect ? local[j < 2 ? 2 : 3] : local[j][1];
    const wx = pts[j * 2] = x + lx * cs + lz * sn;
    const wz = pts[j * 2 + 1] = z - lx * sn + lz * cs;
    if (wx < x0) x0 = wx; if (wx > x1) x1 = wx;
    if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
  }
  return { pts, x0, x1, z0, z1, top, _landmark: true };
}

// Collision surfaces for the same local frames as the raised platforms.
// Used for both the initial scene and the outlines loaded on approach.
export function authoredFootprints(lm, gy) {
  const { id, x, z, h } = lm;
  const ry = lm.ry || 0, lifts = lm.roofLift, cave = id.startsWith('cave-');
  return lm.coll.map(c => {
    const rect = Array.isArray(c), low = rect ? c[6] : c.low;
    const angle = (rect ? c[5] : c.ry) ?? ry, top = gy + ((rect ? c[4] : c.h) ?? h);
    const fp = localPolyFootprint(x, z, rect ? c : c.pts, angle, top, rect);
    // The optional lower edge, like the top, is relative to the landmark.
    if (low != null) fp.low = gy + low;
    // Straight blocks that fill their outline up to the roof hide what stands behind them (src/horizon.js).
    else if (/^gangnam-(?!.*street)/.test(id)) fp.solid = true;
    else if (c.solid) fp.solid = gy + c.solid; // closed only up to here
    // Wings of one complex can have separate entrances and roofs.
    // An overpass or its canopy must not call a lift from the street.
    // Cave models author individual landings, treads and outcrops.
    // Raised deck fixtures have an explicit underside above the street.
    if (lm.walkableRoof || cave) fp.walkableRoof = true;
    // The blocks under a stair or ramp rise a little past its slope.
    else if (lm.plat && low != null && top > fp.low && top - fp.low <= 1.5) fp.walkableRoof = fp.underDeck = true;
    if (lifts) {
      const lift = c.lift !== false && (Array.isArray(lifts) ? lifts[c.lift ?? 0] : lifts);
      fp.roofLift = lift;
      // Measure from this surface. The ground can stream in later
      // and move both this roof and the covered floor together.
      if (lift?.level != null) fp.liftRise = gy + lift.level - fp.top;
    } else if (cave) fp.roofLift = false; // A raised trail can be many storeys above a lower path.
    // A mono-pitch roof falls away from the first edge of the rotated
    // polygon. Share the worker roof profile used by push and roofAt.
    if (c.fall) fp.ridge = [...fp.pts.subarray(0, 4), ...c.fall, 0];
    return fp;
  });
}

export function addBridgePlatforms(entries){
  // Banks, islands and bridges of the ponds
  for(const id of new Set(PONDS.map(p=>p.land))){
    const e=entries.find(e=>e.id===id);
    if(e)e.plat=[...(e.plat||[]),...floors(id,e.x,e.y,e.z)];
  }
  // Continue Geumcheongyo's west approach down to the terrain.
  const cd=entries.find(e=>e.id==='palace-changdeokgung');
  if(cd?.plat?.length){
    const [a,b]=cd.plat[0].pts;
    const back=([x,z])=>[x-3.4,z+.352];
    cd.plat=[...cd.plat,{pts:[back(a),back(b),b,a],slope:[-8.564,-.03,-a[1],.29,-a[0]]}];
  }
  // The terrace before Donhwamun and its stairs: x0, x1, z0, z1, height over the gate's floor (public/palaces/terrace.js)
  const don=entries.find(e=>e.id==='changdeokgung-donhwamun');
  if(cd&&don){
    const cs=Math.cos(.1819),sn=Math.sin(.1819),at=(u,v)=>[don.x-cd.x+u*cs+v*sn,don.z-cd.z-u*sn+v*cs],rows=[[-14.4,14.4,-6.2,6.2,0],[-15.4,15.4,6.2,28.2,-.15]];
    for(let i=1;i<5;i++)rows.push([-5.6,5.6,27.82+.38*i,28.2+.38*i,-.15-.162*i]);
    for(let i=1;i<4;i++)rows.push([-5.6,5.6,-6.2-.38*i,-5.82-.38*i,-.17*i]);
    cd.plat=[...(cd.plat||[]),...rows.map(([a,b,c,d,h])=>({pts:[at(a,c),at(b,c),at(b,d),at(a,d)],slope:[don.y-cd.y+h,0,0]}))];
  }
  // Okcheongyo deck and short transitions in the Honghwamun approach frame.
  const cg=entries.find(e=>e.id==='changgyeonggung');
  if(cg){
    const a=1.6388,c=Math.cos(a),s=Math.sin(a);
    const point=(u,v)=>[u*c+v*s,-u*s+v*c];
    const stations=[[23,-.55],[33,-.88],[45,-2.68],[58,-4.2]];
    cg.plat=[...(cg.plat||[])];
    for(let i=1;i<stations.length;i++){
      const [v,y]=stations[i-1],[v1,y1]=stations[i],r=(y1-y)/(v1-v);
      cg.plat.push({pts:[point(-3,v),point(3,v),point(3,v1),point(-3,v1)],slope:[y-v*r,c*r,0,s*r]});
    }
    cg.walkSlope=true;
  }
}

// A single hall references dozens of WebPs. A rejected normal map is
// otherwise cached by GLTFParser as a missing texture for the whole visit.
export function schedulePalaceTextures(parser) {
  if (/(^|\/)models\/khs\/(survey\/)?$/.test(parser.options.path)) offload(parser);
  if (!/(^|\/)models\/khs\/$/.test(parser.options.path)) return;
  const loader = parser.textureLoader;
  const load = loader.load.bind(loader);
  const queue = [];
  let active = 0;
  function pump() {
    while (active < 8 && queue.length) {
      active++;
      queue.shift()();
    }
  }
  loader.load = (url, done, progress, fail) => {
    let retries = 0;
    function run() {
      load(url, image => {
        active--;
        done(image);
        pump();
      }, progress, error => {
        active--;
        if (retries < 2 && error?.name !== 'AbortError') {
          const delay = retries++ ? 900 : 250;
          setTimeout(() => { queue.push(run); pump(); }, delay);
        } else {
          fail(error);
        }
        pump();
      });
    }
    queue.push(run);
    pump();
  };
}
