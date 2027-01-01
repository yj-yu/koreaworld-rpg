// Bakes public/data/nature/stream-stones.json: the crossings and boulder weirs of Seoul's side streams (drawn by public/nature/stream-stones.js).
// Run: node scripts/nature/stream-stones.mjs   Needed again after the terrain tiles or the paths of public/chunks change.
// The water and the banks are read from the very meshes the game draws (buildTerrainTileMesh over public/chunks/height_*.bin), so a stone stands in
//   the drawn water and an approach lies on the drawn bank.
// 1. Real places (flag 1): a foot path of the chunks (OpenStreetMap, ODbL) that runs from bank to bank over the water and is not tagged a bridge: stepping
//    stones, a ford or a submersible bridge in life. Which of them is not in the data. The game draws the path as a strip at water level, so all of
//    them become a low submersible causeway that carries it (estimate). Ways beside a road bridge (its pavement) are left out.
// 2. Estimated places (flag 0): narrow clear reaches with a path on both banks, no road, bridge or building near, well away from 1 and from the stones of
//    seoul-streams.json. Weirs (boulder riffles) stand on open reaches. All of these spots are estimates, not surveyed structures.
// Stream courses below are read off the water cells of the terrain tiles by eye (within 170 m) and only give each site its stream name and flow axis.
// Site: [kind 0 stones 1 submersible bridge 2 weir, stream, real, x, z (water edge A), yaw (+z looks downstream, +x goes A to B), width of the water,
//   approach length at A, at B, base height, [ground from 8 m before A to 8 m past B, every metre, cm], [water, same places, cm, null = none]]
import fs from 'node:fs';
const R = new URL('../../', import.meta.url).pathname;
const {setHanRiverData}=await import('../../src/hanriver.js');const {decodeSurfaceTile,buildTerrainTileMesh}=await import('../../src/streamer.js');const {decodeChunk}=await import('../../src/chunk-format.js');
setHanRiverData(JSON.parse(fs.readFileSync(R+'public/data/han-river.json')));
const rd=f=>{const b=fs.readFileSync(R+'public/chunks/'+f);return b.buffer.slice(b.byteOffset,b.byteOffset+b.length)};
const O={lat:37.5665,lon:126.978,kx:88237.38064104556,kz:110950};
const ll=(x,z)=>[+(O.lat-z/O.kz).toFixed(6),+(O.lon+x/O.kx).toFixed(6)];
const px=(a)=>a.map(([x,y])=>[x*21.333-16000,y*21.333-17000]);
const STREAMS={
중랑천:px([[1043,95],[1047,150],[1056,185],[1044,260],[1055,305],[1065,340],[1070,405],[1108,460],[1130,495],[1137,545],[1141,610],[1130,640],[1136,685],[1163,730],[1164,770],[1140,830],[1103,882],[1040,866]]),
우이천:px([[900,297],[902,365],[940,375],[985,425],[1035,480],[1098,542]]),
정릉천:px([[980,607],[1010,615],[1010,640],[1000,670],[985,720],[986,765]]),
홍제천:px([[697,598],[665,622],[640,640],[622,632],[611,663],[592,673],[574,690],[583,720],[535,750],[493,795],[427,820],[396,838]]),
불광천:px([[494,628],[481,693],[430,757],[427,818]]),
창릉천:px([[375,371],[415,355],[470,372],[487,388],[525,382],[550,360],[577,357],[595,328],[625,318]]),
안양천:px([[345,890],[370,920],[385,960],[380,980],[345,1010],[343,1060],[317,1100],[302,1160],[310,1210],[330,1270],[390,1360],[428,1470],[420,1547]]),
도림천:px([[343,1057],[385,1082],[400,1105],[400,1150],[415,1200],[440,1221],[478,1212],[500,1197],[518,1203],[560,1255],[580,1265],[567,1285],[605,1295]]),
목감천:px([[302,1165],[245,1218],[205,1238],[200,1295],[188,1320],[172,1385],[172,1405]]),
양재천:px([[1145,1133],[1146,1160],[1125,1190],[1083,1202],[1025,1245],[1005,1273],[980,1283],[965,1310],[945,1360],[915,1375],[870,1377],[838,1410],[819,1455],[830,1485]]),
탄천:px([[1118,1035],[1132,1125],[1205,1150],[1285,1190],[1310,1240],[1348,1305],[1328,1350],[1328,1405]]),
성내천:px([[1250,1020],[1335,1018],[1365,1025],[1390,1058]]),
반포천:px([[750,1115],[790,1150],[850,1133]])};
function near(x,z){let b=null,bd=170;for(const n in STREAMS){const P=STREAMS[n];for(let i=0;i+1<P.length;i++){const[ax,az]=P[i],[bx,bz]=P[i+1],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz))),d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d<bd){bd=d;const l=Math.hypot(dx,dz);b={n,d,ux:dx/l,uz:dz/l};}}}return b;}
const M=new Map();
async function tile(tx,tz){const k=tx+','+tz;if(M.has(k))return M.get(k);const f=`height_${tx}_${tz}.bin`;if(!fs.existsSync(R+'public/chunks/'+f)){M.set(k,null);return null;}
 const buf=rd(f),t=decodeSurfaceTile(buf),m=await buildTerrainTileMesh(buf,true,true,null,t),bin=(P,I)=>{const c=new Map();for(let i=0;i<I.length;i+=3){let x=0,z=0;for(let j=0;j<3;j++){x+=P[I[i+j]*3]/3;z+=P[I[i+j]*3+2]/3;}const q=Math.floor((x-tx*1000)/10)+','+Math.floor((z-tz*1000)/10);(c.get(q)||c.set(q,[]).get(q)).push(i);}return{P,I,c}};
 const o={t,g:bin(m.pos,m.idx),w:m.lake&&bin(m.lake.pos,m.lake.idx)};M.set(k,o);return o;}
const samp=(B,k,x,z)=>{for(const i of B?.c.get(k)||[]){const[a,b,c]=[B.I[i]*3,B.I[i+1]*3,B.I[i+2]*3],P=B.P,x1=P[a],z1=P[a+2],x2=P[b],z2=P[b+2],x3=P[c],z3=P[c+2],D=(z2-z3)*(x1-x3)+(x3-x2)*(z1-z3);if(!D)continue;const u=((z2-z3)*(x-x3)+(x3-x2)*(z-z3))/D,v=((z3-z1)*(x-x3)+(x1-x3)*(z-z3))/D,w=1-u-v;if(u>-1e-6&&v>-1e-6&&w>-1e-6)return u*P[a+1]+v*P[b+1]+w*P[c+1];}return null;};
// [drawn ground, drawn water or null, wet]
async function at(x,z){const tx=Math.floor(x/1000),tz=Math.floor(z/1000),T=await tile(tx,tz);if(!T)return[0,null,false];const k=Math.floor((x-tx*1000)/10)+','+Math.floor((z-tz*1000)/10),g=samp(T.g,k,x,z),w=samp(T.w,k,x,z);return[g,w,w!=null&&w>g];}
const roads=[],blds=[];
for(const f of fs.readdirSync(R+'public/chunks').filter(f=>/^c_/.test(f))){const c=decodeChunk(rd(f));for(const r of c.roads)roads.push(r);for(const b of c.buildings||c.blds||[])blds.push(b);}
const G=new Map();roads.forEach((r,ri)=>{for(let i=0;i+3<r.pts.length;i+=2){const x0=Math.min(r.pts[i],r.pts[i+2]),x1=Math.max(r.pts[i],r.pts[i+2]),z0=Math.min(r.pts[i+1],r.pts[i+3]),z1=Math.max(r.pts[i+1],r.pts[i+3]);for(let a=Math.floor(x0/100);a<=Math.floor(x1/100);a++)for(let b=Math.floor(z0/100);b<=Math.floor(z1/100);b++){const k=a+','+b;(G.get(k)||G.set(k,[]).get(k)).push([ri,i]);}}});
function segs(x,z,r){const o=new Map();for(let a=Math.floor((x-r)/100);a<=Math.floor((x+r)/100);a++)for(let b=Math.floor((z-r)/100);b<=Math.floor((z+r)/100);b++)for(const[ri,i]of G.get(a+','+b)||[]){const w=roads[ri],p=w.pts,ax=p[i],az=p[i+1],dx=p[i+2]-ax,dz=p[i+3]-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1))),d=Math.hypot(ax+dx*t-x,az+dz*t-z);if(d<r+w.w/2)o.set(ri+','+i,{w,d:d-w.w/2,ux:dx,uz:dz});}return[...o.values()];}

const streams = JSON.parse(fs.readFileSync(R + 'public/data/seoul-streams.json')), old = streams.flatMap(s => s.s.map(([a, b]) => [(b - O.lon) * O.kx, -(a - O.lat) * O.kz]));
const NAMES = Object.keys(STREAMS), sites = [], H = Math.hypot;
const width = async (x, z, ux, uz) => { const e = []; for (const d of [-1, 1]) { let k = 0; while (k < 40 && (await at(x + ux * d * k, z + uz * d * k))[2]) k += .5; e.push(d * k); } return e; };
const BG = new Map(); for (const b of blds) { const p = b.pts, q = [1e9, 1e9, -1e9, -1e9]; for (let i = 0; i < p.length; i += 2) { q[0] = Math.min(q[0], p[i]); q[1] = Math.min(q[1], p[i + 1]); q[2] = Math.max(q[2], p[i]); q[3] = Math.max(q[3], p[i + 1]); } for (let i = Math.floor(q[0] / 100); i <= q[2] / 100; i++) for (let j = Math.floor(q[1] / 100); j <= q[3] / 100; j++) { const k = i + ',' + j; (BG.get(k) || BG.set(k, []).get(k)).push(q); } }
const house = (x, z, r) => [[0, 0], [r, r], [-r, r], [r, -r], [-r, -r]].some(([a, b]) => (BG.get(Math.floor((x + a) / 100) + ',' + Math.floor((z + b) / 100)) || []).some(q => x > q[0] - r && x < q[2] + r && z > q[1] - r && z < q[3] + r));
// an elevated expressway along the stream (Naebu, Seobu) may pass overhead
const over = (s, vx, vz) => s.w.c < 2 && s.w.flags & 1 && Math.abs(s.ux * vx + s.uz * vz) < .6 * H(s.ux, s.uz);
const gap = (x, z, k) => sites.reduce((m, s) => Math.min(m, H(s.mx - x, s.mz - z) * (s.k === 2 !== (k === 2) ? 1.4 : 1)), 1e9);
async function add(k, real, ax, az, bx, bz) {
  const mx = (ax + bx) / 2, mz = (az + bz) / 2, q = near(mx, mz), lvl = async s => { let n = 0, t = 0; for (let o = -60; o <= 60; o += 2) { const x = mx + q.ux * s - q.uz * o, z = mz + q.uz * s + q.ux * o, [, w, wet] = await at(x, z); if (wet) { t += w; n++; } } return n ? t / n : 0; };
  let L = H(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L; // local +z = (-uz, ux)
  const down = (await lvl(40)) <= (await lvl(-40)) ? 1 : -1; if ((-uz * q.ux + ux * q.uz) * down < 0) { [ax, az, bx, bz] = [bx, bz, ax, az]; ux = -ux; uz = -uz; }
  const yaw = Math.atan2(-uz, ux), g = [], w = [], n = Math.ceil(L) + 16; let lo = 1e9, hi = -1e9;
  for (let i = 0; i <= n; i++) { const [G0, W0, wet] = await at(ax + ux * (i - 8), az + uz * (i - 8)); g.push(G0); w.push(wet ? W0 : null); if (wet && i > 7 && i < L + 9) { lo = Math.min(lo, W0); hi = Math.max(hi, W0); } }
  const why = hi - lo > (real ? .55 : .4) ? 'water not level' : !real && (g.slice(9, L + 7 | 0).some((_, i) => w[i + 9] == null)) ? 'island' : !real && [0, 1].some(e => { const G1 = e ? g.slice(-9) : g.slice(0, 9).reverse(); return G1[5] - lo > 2 || G1[8] - lo > 3 || G1[3] < lo; }) ? 'bank' : '';
  if (why) return why;
  const reach = (x, z, dx, dz) => { for (let d = 1; d <= 7.5; d += .25) if (segs(x + dx * d, z + dz * d, .2).length) return d; return 3.6; };
  const y0 = +lo.toFixed(2), cm = v => v == null ? null : Math.round((v - y0) * 100);
  sites.push({ k, mx, mz, row: [k, NAMES.indexOf(q.n), real, +ax.toFixed(2), +az.toFixed(2), +yaw.toFixed(4), +L.toFixed(2), reach(ax, az, -ux, -uz), reach(bx, bz, ux, uz), y0, g.map(cm), w.map(cm)] });
  return '';
}
// 1. paths over the water that are no bridges
for (const r of roads) { if (r.c < 6 || r.flags & 1) continue; const p = r.pts; let cur = null, dry = false;
  for (let i = 0; i + 3 < p.length; i += 2) {
    if (!near((p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2)) { cur = null; dry = false; continue; }
    const L = H(p[i + 2] - p[i], p[i + 3] - p[i + 1]), n = Math.max(1, Math.ceil(L * 2));
    for (let k = 0; k < n; k++) {
      const x = p[i] + (p[i + 2] - p[i]) * k / n, z = p[i + 1] + (p[i + 3] - p[i + 1]) * k / n, wet = (await at(x, z))[2];
      if (wet) { if (!cur && dry) cur = [x, z]; dry = false; continue; }
      if (cur) {
        const l = H(x - cur[0], z - cur[1]), mx = (x + cur[0]) / 2, mz = (z + cur[1]) / 2, q = near(mx, mz), ux = (x - cur[0]) / l, uz = (z - cur[1]) / l;
        if (q && l > 5 && l < 90 && Math.abs(ux * q.uz - uz * q.ux) > .6 && !segs(mx, mz, 26).some(s => (s.w.flags & 1 || s.w.c < 6) && s.w.c > 0 && Math.abs(s.ux * ux + s.uz * uz) > .85 * H(s.ux, s.uz)) && gap(mx, mz) > 30) {
          const no = await add(1, 1, ...cur, x, z); console.log('real', q.n, ...ll(mx, mz), l.toFixed(1), no || 'ok');
        }
        cur = null;
      }
      dry = true;
    }
  } }
// 2. estimated places
const QUOTA = { 중랑천: [0, 0, 1], 우이천: [2, 1, 3], 정릉천: [2, 0, 2], 홍제천: [6, 1, 4], 불광천: [4, 1, 2], 창릉천: [2, 1, 2], 안양천: [1, 1, 2], 도림천: [5, 1, 3], 목감천: [2, 1, 2], 양재천: [6, 2, 4], 탄천: [2, 1, 3], 성내천: [2, 0, 1], 반포천: [2, 0, 0] };
for (const n of NAMES) for (const k of [0, 1, 2]) {
  const P = STREAMS[n], cand = [];
  for (let i = 0; i + 1 < P.length; i++) { const [ax, az] = P[i], [bx, bz] = P[i + 1], L = H(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    for (let s = 0; s < L; s += 20) {
      let o0 = null; for (let o = 0; o <= 140 && o0 == null; o += 2) for (const o1 of [o, -o]) if ((await at(ax + ux * s - uz * o1, az + uz * s + ux * o1))[2]) { o0 = o1; break; }
      if (o0 == null) continue;
      let cx = ax + ux * s - uz * o0, cz = az + uz * s + ux * o0, best = null;
      for (let a = -40; a <= 40; a += 8) { const t = a * Math.PI / 180, vx = -uz * Math.cos(t) + ux * Math.sin(t), vz = ux * Math.cos(t) + uz * Math.sin(t), e = await width(cx, cz, vx, vz); if (!best || e[1] - e[0] < best.l) best = { l: e[1] - e[0], vx, vz, e }; }
      const { l, vx, vz, e } = best, A = [cx + vx * e[0], cz + vz * e[0]], B = [cx + vx * e[1], cz + vz * e[1]]; if (l < (k ? 10 : 7) || l > (k === 2 ? 46 : 36)) continue;
      cx = (A[0] + B[0]) / 2; cz = (A[1] + B[1]) / 2;
      const R0 = l / 2 + 6, S = segs(cx, cz, R0 + 6); if (S.some(s => (s.w.c < 6 || s.w.flags & 1) && !over(s, vx, vz)) || S.some(s => s.w.c > 5 && s.d < l * .3)) continue;
      if (k < 2 && [A, B].some((p, j) => !segs(p[0] + vx * (j ? 6 : -6), p[1] + vz * (j ? 6 : -6), 9).length)) continue;
      if (k === 1 && [A, B].some(p => segs(...p, 4.5).length)) continue; // room for the ramps
      if (old.some(p => H(p[0] - cx, p[1] - cz) < 90) || house(...A, 5) || house(...B, 5)) continue;
      cand.push({ l, A, B, cx, cz });
    } }
  cand.sort((a, b) => Math.abs(a.l - 14) - Math.abs(b.l - 14)); let c = 0; const no = {};
  for (const gapMin of [900, 450, 220]) for (const q of cand) { if (c >= QUOTA[n][k]) break; if (gap(q.cx, q.cz, k) < gapMin) continue; const r = await add(k, 0, ...q.A, ...q.B); if (r) no[r] = (no[r] || 0) + 1; else { c++; } }
  if (QUOTA[n][k]) console.log(n, ['stones', 'bridge', 'weir'][k], c, 'of', cand.length, no);
}
const f = R + 'public/data/nature/stream-stones.json';
fs.writeFileSync(f, JSON.stringify({ streams: NAMES, sites: sites.map(s => s.row) })); console.log(sites.length, 'sites', fs.statSync(f).size, 'bytes');
if (process.argv[2]) for (const s of sites) console.log(s.row[0], NAMES[s.row[1]], s.row[2], ...ll(s.mx, s.mz), 'L', s.row[6], 'ap', s.row[7], s.row[8], 'yaw', (s.row[5] * 57.3).toFixed(0), 'spread', Math.max(...s.row[11].slice(8, -8)));
