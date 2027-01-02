import { viewRuns } from '../lib/view-runs.js';
import earcut from '../app-ext/earcut.js';
import { split } from '../lib/clusters.js';
import { MAX_REACH, farModel, instanceView, treeReach } from './park-view.js';
import { aside } from '../lib/aside.js';
import { surfaceData, block, tube, shapes, paint, pack, packedMesh } from './yeouido-primitives.js';
import { poolFull } from './pool-season.js';

// Coordinates inside a 50 m tile are stored in centimetres. Heights are the
// 51 x 51 (legacy 6 x 6) samples, including the shared edge, used by the terrain streamer.
export function tileHeight(h,x,z){
  if(h.length>=2601){
    const i=Math.max(0,Math.min(49,Math.floor(x))),j=Math.max(0,Math.min(49,Math.floor(z)));
    const u=x-i,v=z-j,n=i+j*51;
    return (u+v<=1?h[n]*(1-u-v)+h[n+1]*u+h[n+51]*v:
      h[n+52]*(u+v-1)+h[n+1]*(1-v)+h[n+51]*(1-u))/100;
  }
  const i=Math.max(0,Math.min(4,Math.floor(x/10))),j=Math.max(0,Math.min(4,Math.floor(z/10)));
  const u=x/10-i,v=z/10-j,n=i+6*j;
  return (u+v<=1?h[n]*(1-u-v)+h[n+1]*u+h[n+6]*v:
    h[n+7]*(u+v-1)+h[n+1]*(1-v)+h[n+6]*(1-u))/100;
}
const colors=[0x79924f,0x92aa55,0x58783f,0x777a79,0x529371,0xc6beb1,0x9e5749,0xaaa499,0xffdf83,0xfff9e4,0xe2dace,0xc9c8be,0x65686a,0xb4d8e6,0xf3bf35,0x4aaec4,0xf0eddc,0xbba383,0xd5ad83,0xab977c,0x838383,0xf8f6ea,0x87a557,0xb05b4d,0xf4c94e,0xf1eee2,0x866344,0xbab5aa,0x98958f,0x666969,0xeee6d9,0xbeb9ac,0xbeb6a4,0x666969,0xf9f9eb,0xe9b73e,0x66676a,0xb8b5aa,0xf3ba26,0xf4f3eb,0xfaf9ed];
// The two basins of the outdoor pool show their bare floor outside the swimming season.
if(!poolFull())colors[15]=0x8fb0b8;
const lift=[.012,.025,.027,.037,.042,.067,.079,.084,.094,.151,.096,.113,.087,.095,.137,.106,.113,.091,.071,.07,.078,.061,.065,.101,.115,.114,.084,.074,.075,.09,.102,.105,.099,.041,.162,.176,.135,.139,.155,.154,.159];
function area(ring){
  let p=ring.at(-1),sum=0;
  for(const q of ring){sum+=p.x*q.y-q.x*p.y;p=q;}
  return sum*.5;
}
function cut(ring,dist){
  const out=[];
  let p=ring.at(-1);
  for(const q of ring){
    const a=dist(p),b=dist(q);
    // A point exactly on the edge is pushed below. Emitting it twice
    // would create degenerate triangles along every grid line.
    if((a<0&&b>0) || (a>0&&b<0)){
      const t=a/(a-b);
      out.push({x:p.x+t*(q.x-p.x),y:p.y+t*(q.y-p.y)});
    }
    if(b>=0)out.push(q);
    p=q;
  }
  return out;
}
// Most clips keep all of the polygon or none. Avoid making two lists
// of points for those cases. Axis 2 is the diagonal of the DEM face.
const emptyRing = [];
function clip(ring, axis, edge, side) {
  const n = ring.length;
  if (!n) return ring;
  let p = ring[n-1], inside = 0;
  let a = side * ((axis === 0 ? p.x : axis === 1 ? p.y : p.x + p.y) - edge);
  let out;
  for (let i = 0; i < n; i++) {
    const q = ring[i], b = side * ((axis === 0 ? q.x : axis === 1 ? q.y : q.x + q.y) - edge);
    if ((a < 0 && b > 0) || (a > 0 && b < 0)) {
      const t = a / (a-b);
      out ??= inside ? ring.slice(0,i) : [];
      out.push({x:p.x+t*(q.x-p.x), y:p.y+t*(q.y-p.y)});
    }
    if (b >= 0) {
      if (out) out.push(q);
      else if (inside < i) out = [q];
      inside++;
    } else if (inside && !out) out = ring.slice(0,i);
    p = q;
    a = b;
  }
  return out || (inside ? ring : emptyRing);
}
// Intersect each terrain triangle with survey-aligned bands, including the riser.
// Only the footprint is surveyed. Tread heights and nosings are illustrative.
function terraces(g,poly,h,tx,tz,kind,axis){
  const stand=kind===32;
  const step=axis?(stand?.92:.42):(stand?.265:.145);
  const base=p=>tileHeight(h,p.x,p.y);
  const y=axis?p=>(tx*50+p.x)*axis[0]+(tz*50+p.y)*axis[1]:base;
  const heights=poly.map(y);
  const slope=stand?.232:.245;
  const world=(p,b)=>[tx*50+p.x,axis?base(p)+.085+(b-y(p))*slope:b+.083,tz*50+p.y];
  const last=Math.floor(Math.max(...heights)/step);
  for(let i=Math.floor(Math.min(...heights)/step);i<=last;i++){
    const a=i*step,b=a+step;
    const tread=cut(cut(poly,p=>y(p)-a),p=>b-y(p));
    if(tread.length<3||Math.abs(area(tread))<.00001)continue;
    const top=b;
    g.face(tread.map(p=>world(p,top)),i%2?colors[kind]:kind===32?0xcac4b8:0xc7c3b9);
    for(let j=0;j<tread.length;j++){
      const p=tread[j],q=tread[(j+1)%tread.length];
      if(Math.abs(y(p)-a)>.00001||Math.abs(y(q)-a)>.00001)continue;
      const wall=(u,v,col)=>g.face([world(p,u),world(q,u),world(q,v),world(p,v)],col);
      wall(top-step,top-.024,0x767269);
      wall(top-.024,top,0xe2ddcc);
    }
  }
}
function planar(h,x0,z0,x1,z1){
  if(h.length!==2601)return false;
  const i=Math.floor(x0),j=Math.floor(z0),right=Math.ceil(x1),bottom=Math.ceil(z1);
  const a=i+51*j,y=h[a],dx=h[a+1]-y,dz=h[a+51]-y;
  for(let z=j;z<=bottom;z++){
    let height=y+(z-j)*dz;
    for(let x=i;x<=right;x++,height+=dx)if(h[x+z*51]!==height)return false;
  }
  return true;
}
// Simplify one height surface shared by pavement, paint and crossings.
// Corners and both triangle planes come from this metre grid. A block
// can change a sampled height by at most a centimetre. Keep every sample
// on the tile edge. Smaller neighbours inherit the whole shared edge.
export function pavingSurface(source) {
  const h = new Float32Array(source), cells = new Uint8Array(50 * 50);
  for (let step = 8; step > 1; step >>= 1) {
    for (let z = 0; z <= 50 - step; z += step) {
      next: for (let x = 0; x <= 50 - step; x += step) {
        const start = z * 50 + x;
        if (cells[start]) continue;
        const i = z * 51 + x, right = i + step, bottom = i + step * 51;
        const a = h[i], b = h[right], c = h[bottom], d = h[bottom + step];
        // A large diagonal follows the same diagonals as the unit grid.
        // The difference is affine on each unit triangle, so it reaches
        // its maximum at one of these vertices.
        for (let j = 0; j <= step; j++) for (let k = 0; k <= step; k++) {
          const v = j + k <= step ? a * (step - k - j) + b * k + c * j :
            d * (k + j - step) + c * (step - k) + b * (step - j);
          const edge = x + k === 0 || z + j === 0 || x + k === 50 || z + j === 50;
          if (Math.abs(v - step * source[i + 51 * j + k]) > (edge ? 0 : step)) continue next;
        }
        for (let j = 0; j <= step; j++) {
          if (j < step) cells.fill(step, start + j * 50, start + j * 50 + step);
          for (let k = 0; k <= step; k++) {
            const v = j + k <= step ? a * (step - k - j) + b * k + c * j :
              d * (k + j - step) + c * (step - k) + b * (step - j);
            h[i + j * 51 + k] = v / step;
          }
        }
      }
    }
  }
  return { h, cells };
}

function paving(g,[tx,tz,source,polys,,,,axes]){
  // The 10 m previews, soft ground, waterline and stairs retain their profiles.
  const fine = source.length === 2601;
  let surface;
  for(const [index,[kind,,...loops]] of polys.entries()){
    const plain = kind !== 17 && kind !== 31 && kind !== 32;
    const shared = fine && plain && kind >= 3;
    if (shared) surface ??= pavingSurface(source);
    const h = shared ? surface.h : source;
    const underMapo = kind === 31 && tx >= -84 && tx <= -82 && tz >= 79 && tz <= 80;
    const least = fine ? (underMapo ? 1 : kind < 3 ? 5 : kind === 31 || kind === 32 ? 10 : kind >= 34 ? 1 : 2) : 10;
    const size = shared ? 8 : least;
    const place = p => [tx*50+p.x,kind===17?Math.max(4.08,tileHeight(h,p.x,p.y)+.06):tileHeight(h,p.x,p.y)+lift[kind],tz*50+p.y];

    function patch(rect, x, z, step) {
      if (rect.length < 3 || x >= 50 || z >= 50) return;
      const flat = shared && x + step <= 50 && z + step <= 50 && surface.cells[x + 50*z] >= step;
      if (step > least && !flat) {
        const half = step / 2;
        for (let k = 0; k < 2; k++) {
          const part = clip(rect, 0, x+half, k ? 1 : -1);
          if (part.length < 3) continue;
          patch(clip(part, 1, z+half, -1), x+k*half, z, half);
          patch(clip(part, 1, z+half, 1), x+k*half, z+half, half);
        }
        return;
      }
      const i = x + 51*z;
      if (plain && (step === 1 || flat) && h[i]+h[i+52*step] === h[i+step]+h[i+51*step]) {
        if (Math.abs(area(rect)) >= .00001) g.face(rect,colors[kind],null,place);
        return;
      }
      for (const sign of [-1,1]) {
        const poly = clip(rect, 2, x+z+step, sign);
        if (poly.length < 3 || Math.abs(area(poly)) < .00001) continue;
        if (kind === 31 || kind === 32) terraces(g,poly,h,tx,tz,kind,axes?.[index]);
        else g.face(poly,colors[kind],null,place);
      }
    }
    // The game's slim Three namespace omits ShapeUtils. Use the same
    // hole-aware earcut as the regional terrain, directly in this worker.
    const flat=[],holes=[],points=[];
    for(const coords of loops){
      if(points.length)holes.push(points.length);
      let end=coords.length;
      if(end>2 && coords[0]===coords[end-2] && coords[1]===coords[end-1])end-=2;
      for(let i=0;i<end;i+=2){
        const x=coords[i]/100,y=coords[i+1]/100;
        flat.push(x,y);
        points.push({x,y});
      }
    }
    const indices=earcut(flat,holes);
    for(let i=0;i<indices.length;i+=3){
      const vertices=[points[indices[i]],points[indices[i+1]],points[indices[i+2]]];
      const a=vertices[0],b=vertices[1],c=vertices[2];
      const left=Math.min(a.x,b.x,c.x),top=Math.min(a.y,b.y,c.y);
      const right=Math.max(a.x,b.x,c.x),bottom=Math.max(a.y,b.y,c.y);
      // On a plane the sub-triangles interpolate exactly the same heights.
      // Require every centimetre sample to agree, including the shared edge.
      if(plain && planar(h,left,top,right,bottom)){
        g.face(vertices,colors[kind],null,place);
        continue;
      }
      // Split at both DEM axes and the diagonal. A long thin cycleway can
      // otherwise float across a ramp even when both endpoints are correct.
      for(let x=Math.floor(left/size)*size;x<right;x+=size){
        const strip=clip(clip(vertices,0,x,1),0,x+size,-1);
        if(strip.length<3)continue;
        for(let z=Math.floor(top/size)*size;z<bottom;z+=size)
          patch(clip(clip(strip,1,z,1),1,z+size,-1),x,z,size);
      }
    }
  }
}

// Yeouinaru portals. Low metal roof, frosted balustrade and violet line marker.
// Entrance points come from OSM. Dimensions and finishes are visual estimates.
function portal(g,tools,x,y,z,a,number){
  const {block,tube}=tools,c=Math.cos(a),s=Math.sin(a),sign=[1,2].includes(number)?1:-1;
  const at=(u,h,v)=>[x+sign*(u*c+v*s),y+h,z+sign*(v*c-u*s)];
  const box=(u,h,v,w,b,d,col)=>block(g,u,h,v,w,b,d,col,at);
  const steel=0x526368,glass=0xb6ceca;
  box(0,.13,0,3.75,.18,9.4,0x8e9491);
  box(0,.232,0,3.13,.038,8.78,0x394248);
  for(let i=0;i<9;i++)box(0,.258,-4+i*.49,3.12,.034,.053,0xbebcb1);
  for(const u of [-1.68,1.68]){
    box(u,.68,0,.097,.88,9,glass);
    if(number===3||number===2){
      box(u,1.65,-4.29,.41,3.02,.46,0x364040);
      box(u,2.68,-4.29,.426,.34,.48,0x899496);
    }
    box(u,1.16,0,.14,.084,9.13,steel);
    for(const v of [-4.36,0,4.36])box(u,1.61,v,.169,3.05,.18,steel);
    for(let i=-3;i<=3;i++)box(u,.7,i,.114,.98,.052,steel);
    tube(g,at(u*.88,.93,-4.37),at(u*.88,.42,1.5),.034,.034,steel);
  }
  box(0,3.08,0,4.16,.19,9.88,steel);
  // Narrow green glass bays and exposed ribs above the stairwell.
  for(let i=0;i<9;i++){
    const v=-4.4+i*1.1;
    box(0,3.195,v,4.2,.068,1.078,i%2?0x699d99:0x73aba6);
    box(0,3.253,v-.535,4.24,.069,.049,steel);
  }
  for(const u of [-2.04,-.7,.7,2.04])box(u,3.24,0,.067,.073,9.93,steel);
  for(const u of [-1.82,1.82]){
    for(let i=0;i<5;i++)box(u,1.87,.07+i, .058,1.46,.95,0x75a5a1);
    box(u,2.61,2.04,.095,.086,4.95,steel);
  }
  box(0,2.925,-4.82,3.99,.125,.095,0x8c53a9);
  box(0,.73,4.46,3.36,1,.1,glass);
  box(2.22,2,-4.3,.41,4.1,.44,0x14515a);
  box(2.22,3.62,-4.3,.48,.23,.49,0x8c53a9);
  box(2.22,4,-4.3,.5,.5,.5,0xf3c347);
  const digits=['bc','abged','abgcd','fgbc'][number-1];
  for(const face of [-1,1])for(const k of digits){
    const horizontal='agd'.includes(k);
    box(2.22+(horizontal?0:'bc'.includes(k)?.09:-.09),4+({a:.16,b:.08,c:-.08,d:-.16,e:-.08,f:.08,g:0})[k],-4.3+face*.26,
      horizontal?.205:.035,horizontal?.035:.16,.021,0x263443);
  }
}
function streetscape(g,{block,tube,shapes},k,x,y,z,a){
  const c=Math.cos(a),s=Math.sin(a),steel=0x364248;
  const at=(u,h,v)=>[x+c*u-s*v,y+h,z+s*u+c*v];
  const box=(u,h,v,w,b,d,col)=>block(g,u,h,v,w,b,d,col,at);
  const pole=(u,v,h,r,col)=>tube(g,at(u,.06,v),at(u,h,v),r,r,col);
  if(k===34){
    for(const u of [-.65,0,.65])pole(u,0,2,.047,0x315b74);
    for(const u of [-.32,.32]){
      box(u,1.08,0,.6,1.86,.082,0x18649c);
      for(const sign of [-1,1]){
        box(u,1.13,sign*.045,.49,1.26,.012,0xf0f1e9);
        box(u,1.89,sign*.045,.41,.051,.012,0xe7f1ec);
        for(let j=0;j<7;j++)box(u,.72+j*.135,sign*.057,.397,.034,.009,j%3?0x708d92:0x35718a);
      }
    }
  }else if(k===4){
    pole(0,0,.89,.073,steel);
    for(const h of [.71,.78])tube(g,at(0,h,0),at(0,h+.042,0),.075,.075,0xf1bb31);
    shapes(g).oval(at(0,.891,0),.074,.035,.074,steel);
  }else if(k===5){
    pole(0,0,3.36,.082,0x647072);
    box(0,2.79,.146,.37,.83,.22,0x232e34);
    for(const d of [-1,1]){
      const h=2.79+d*.195;
      box(0,h+.164,.32,.35,.04,.19,0x252c32);
      shapes(g).oval(at(0,h,.265),.113,.116,.115,d>0?0xc44a39:0x223a36);
    }
  }else if(k===6){
    pole(0,0,3.19,.07,steel);
    box(0,2.8,0,.74,.64,.135,0x215080);
    box(0,2.75,.078,.57,.34,.025,0xedf4f5);
    box(0,1.68,0,.66,1.24,.115,steel);
    box(0,1.7,.071,.59,1.06,.025,0xf0eade);
    for(let i=0;i<8;i++)box(0,2.12-i*.125,.095,.49,.04,.015,i%2?0x478958:0x39729b);
    // Sheltered waiting area at the riverside Yeouinaru stop.
    if(Math.hypot(x+4054,z-4338)<5){
      for(const u of [-2.7,-.8,1.1]){
        pole(u,-.69,2.76,.065,steel);
        for(let j=0;j<3;j++)box(u+.31+j*.627,2.72,0,.61,.102,1.74,0x839b9e);
      }
      for(const d of [-.86,.86])box(.14,2.7,d,5.77,.158,.056,steel);
      for(const d of [-.37,-.13,.11])box(-.76,.515,d,3.52,.088,.22,0xb78c65);
      for(const u of [-2.19,.69])box(u,.27,-.13,.09,.51,.58,steel);
      box(-.79,.92,-.53,3.6,.32,.072,0x9d795b);
    }
  }else if(k===27){
    for(let i=0;i<3;i++){
      const h=.31*(i+1);
      box(0,h-.65,(i-1)*.91,1.99,1.29,.908,0xa7a398);
      box(0,h,(i-1)*.91,1.994,.066,.91,0xd0cbbf);
      box(0,h+.032,(i-1)*.91-.39,1.98,.01,.043,0xe9dfbc);
    }
  }else if(k===28){
    for(let i=0;i<3;i++){
      const theta=i*Math.PI*2/3,c=Math.cos(theta),s=Math.sin(theta);
      tube(g,at(.85*c,0,.85*s),at(.13*c,1.41,.13*s),.044,.036,0x906743);
    }
    tube(g,at(0,1.27,0),at(0,1.39,0),.183,.183,0x544638);
  }else if(k===22){
    for(const u of [-2.1,-.7,.7,2.1]){
      box(u,.2,0,.68,.39,.66,0x735434);
      for(let j=0;j<7;j++)box(u,.423,.101*(j-3),.72,.065,.094,0xbd8745);
      box(u,.081,0,.76,.11,.73,0x514940);
    }
  }else if(k===23){
    pole(0,0,3.75,.065,0x3e4141);
    pole(0,0,.57,.12,0x373a38);
    box(0,3.89,0,.31,.36,.31,0xfff0cc);
    for(let d of [-.15,.15])for(let w of [-.15,.15])box(d,3.9,w,.027,.45,.027,steel);
    box(0,4.11,0,.47,.086,.47,steel);
    box(0,4.18,0,.32,.084,.32,steel);
  }else if(k===24){
    pole(0,0,2.76,.069,steel);
    for(let i=0;i<5;i++)box(0,.19+i*.145,0,.16,.14,.16,i%2?0x1e2732:0xf0bd2f);
    box(0,2.47,0,.84,.87,.113,0x165694);
    for(const d of [-1,1]){
      box(-.151*d,2.47,d*.066,.091,.57,.02,0xffffff);
      for(let h of [2.71,2.47])box(0,h,d*.066,.32,.084,.02,0xffffff);
      box(.14*d,2.59,d*.066,.082,.272,.02,0xffffff);
    }
  }else if(k===25){
    box(0,.53,0,.086,1.14,.086,steel);
    for(const h of [.23,.45,.67,.89,1.09])box(1.5,h,0,3.03,h>1?.075:.04,.064,0x939fa1);
  }else if(k===20){
    for(const u of [0,1.5]){
      box(u,.43,0,.088,1.04,.088,0x594839);
      box(u,.96,0,.113,.051,.113,0x3a3932);
    }
    for(const y of [.32,.69])box(1.5,y,0,3.02,.047,.051,0x8b8171);
  }else if(k===21){
    for(const u of [-.71,.71]){
      box(u,.201,0,.13,.387,.49,0x303837);
      box(u,.383,0,.18,.048,.58,0x4a4e46);
    }
    for(let j=0;j<5;j++)box(0,.438,(j-2)*.119,1.96,.065,.106,j%2?0x82593e:0x996647);
  }else if(k===19){
    const {oval}=shapes(g);
    for(let i=0;i<7;i++){
      const r=.28+.16*Math.sin(i*31+x),h=.39+.22*Math.cos(z+5*i);
      oval(at(i*.34-1,h*.63,.36*Math.sin(x+i*5)),r+.23,h,r+.26,[0x778b3f,0x596f31,0x849444][i%3]);
    }
  }else if(k===7){
    const {oval}=shapes(g);
    for(let i=0;i<6;i++){
      const h=.32+.074*Math.sin(x+i*53);
      oval(at(i*.35,h,0),.41,h+.035,.394,[0x4b702b,0x608541,0x749044][i%3]);
    }
  }else if(k===9){
    for(const u of [-2.65,2.65])for(const v of [-2.65,2.65])pole(u,v,2.72,.052,steel);
    const rim=[[-3,-3],[-3,3],[3,3],[3,-3]];
    for(let j=0;j<4;j++){
      const [u,v]=rim[j],[r,t]=rim[(j+1)%4];
      g.face([at(u,2.72,v),at(r,2.72,t),at(0,4.05,0)],j%2?0xf6f3e9:0xf1ead3);
    }
  }else if(k===10){
    // Moored day boats are illustrative, not part of the passenger ride.
    const pt=(u,h,v)=>at(u,h-y,v);
    const row=(w,h)=>[[-w,4.2],[w,4.2],[w,0],[w*.74,-2.9],[0,-5],[-w*.74,-2.9],[-w,0]].map(([u,v])=>pt(u,h,v));
    const deck=row(1.53,4.55);
    g.rings([row(1.16,3.33),row(1.43,3.89),row(1.46,4),deck],0xf6f3eb,[0,0]);
    g.face(deck,0xba9777);
    block(g,0,4.96,-.25,2.29,.85,3.85,0x2b5268,pt);
    block(g,0,5.49,-.25,2.54,.22,4.07,0xf5f6ed,pt);
    for(const u of [-1.14,1.14])for(const v of [-2.11,.64,1.61])block(g,u,4.96,v,.08,.88,.096,0xe8e8de,pt);
    tube(g,pt(0,5.5,.33),pt(0,7.37,.33),.048,.02,steel);
  }else if(k===17){
    // Seoul Marina. Use the outline of OSM way 628566353 for the
    // curved glass facade. Mullions, volumes and levels are illustrative.
    const footprint=[[-23,.9],[-15,-9.2],[-3.7,-13.7],[2,-14.1],[11.4,-12.8],[16.5,-10.4],[23,-4.1],[23.7,-.4],[23.3,4],[16.5,10.9],[9.4,13.5],[1.8,14],[-10.5,11.2]];
    const loop=(h,r)=>footprint.map(([u,v])=>[x+u*r,h,z+v*r]);
    const shell=(b,t,r,s,color)=>g.rings([loop(b,r),loop(t,s)],color,[0,0]);
    shell(3.36,4.45,1.08,1.08,0x52636c);
    for(let i=0;i<3;i++){
      const h=4.45+i*4.3,r=.89+.055*i;
      shell(h,h+.52,r+.036,r+.036,0x465768);
      shell(h+.52,h+4.3,r,r+.052,i?0x2a536b:0x335065);
      const lo=loop(h+.52,r),hi=loop(h+4.3,r+.052);
      for(let j=0;j<lo.length;j++){
        const k=(j+1)%lo.length;
        const length=Math.hypot(lo[j][0]-lo[k][0],lo[j][2]-lo[k][2]);
        for(let m=0;m<length/1.53;m++){
          const lerp=ring=>ring[j].map((v,d)=>v+(ring[k][d]-v)*m/Math.ceil(length/1.53));
          tube(g,lerp(lo),lerp(hi),.078,.078,0x273845);
        }
      }
    }
    shell(17.35,17.92,1.13,1.13,0x314878);
    g.face(loop(17.92,1.13),0xb9c2c7);
    for(const u of [-15,-9,-3,3,9,15]){
      const pt=(b,v)=>[x+u+b,18,z+v];
      g.face([pt(-2,-2),pt(2,-2),pt(2,2),pt(-2,2)],0x89989c);
    }
    for(let i=-3;i<=3;i++)tube(g,[x+i*2.6,4.1,z-14],[x+i*2.9,17.35,z-14.9],.21,.18,0xb6c2c4);
  }else if(k===15){
    pole(0,0,1.75,.047,0x2c5945);
    for(const h of [.31,1.66])box(2,h,0,4,.048,.05,0x345d4c);
    for(let i=1;i<16;i++)box(i/4,.98,0,.023,1.37,.024,0x487760);
  }else if(k===16){
    for(const u of [-.73,.73]){
      box(u,.23,0,.072,.52,.45,steel);
      box(u,.68,.24,.061,.56,.063,steel);
    }
    for(let i=0;i<4;i++){
      box(0,.51,i*.13-.2,1.86,.051,.115,0x624c39);
      box(0,.62+i*.095,.232,1.86,.081,.04,0x594532);
    }
  }else{
    // Wrap-around timber bench on the lawn, leaving the trunk clear.
    for(let j=0;j<12;j++){
      const t=j*Math.PI/6;
      const frame=(u,b,v)=>at(Math.cos(t)*u-Math.sin(t)*v,b,Math.sin(t)*u+Math.cos(t)*v);
      for(let r of [.78,.908,1.036])block(g,r,.487,0,.118,.067,.51*r,0x936545,frame);
      if(j%2===0)block(g,.91,.232,0,.3,.5,.085,steel,frame);
    }
  }
}

// Called by the shared worker. Its inputs hold no references to the
// renderer and never transfer a live height grid away from the streamer.
export async function gridMesh(cells){
  const {default:source}=await import('./yeouido-grid-data.js');
  const g=surfaceData(paint,false),tools={block,tube,shapes};
  for(const [x,z,h,id,marks] of cells){
    const [tx,tz,,polys,,rail,sq,axes]=source[id];
    if(x!==tx||z!==tz)throw new Error('Yeouido grid changed');
    paving(g,[x,z,h,polys,,rail,sq,axes]);
    const point=(u,v)=>[x*50+u/100,tileHeight(h,u/100,v/100),z*50+v/100];
    for(const [k,u,v,a,length,end,finish] of marks){
      if(k===29){
        const [X,Y,Z]=point(u,v),t=a?7.55:4.35;
        const stem=(b,d,r,w,c)=>tools.tube(g,[X,Y+b,Z],[X,Y+d,Z],r,w,c,[0,0],6);
        stem(.015,.43,.185,.142,0x555957);
        stem(.43,t,.097,.062,0x414c50);
        stem(t-.14,t,.105,.19,0x334348);
        stem(t,t+.235,.18,.268,0xfff2cd);
        stem(t+.235,t+.39,.333,.064,0x3c4a50);
      }
      if(k>=30&&k<=33){
        const [X,Y,Z]=point(u,v),c=Math.cos(a),s=Math.sin(a);
        const B=X+c*length,D=Z+s*length,H=finish;
        const at=(t,h,d)=>[X+c*t-s*d,Y+(H-Y)*t/length+h,Z+s*t+c*d];
        const strip=(u,v,r,w,col)=>g.face([at(0,u,r),at(length,u,r),at(length,v,w),at(0,v,w)],col);
        if(k===30){
          strip(-.035,.147,-.074,-.074,0x989892);
          strip(.147,.147,-.074,.074,0xd0cdc3);
          strip(.147,-.035,.074,.074,0x8c8985);
        }else if(k===33){
          const d=end?.33:.27;
          for(const side of [-d,d])strip(-.38,.19,side,side,end?0x928c7d:0x9c9a93);
          strip(.19,.19,-d,d,0xcac4b8);
          strip(.14,.19,d,d,0x767670);
        }else{
          const metal=k===31?0x8a9190:0x364d4d;
          tools.block(g,0,k===31?.39:.55,0,.094,k===31?.81:1.12,.091,metal,at);
          if(k===31){
            strip(.46,.56,-.058,-.104,0xabb0ac);
            strip(.56,.67,-.104,-.059,0x858d8d);
            strip(.67,.78,-.059,-.11,0xbac0bc);
            strip(.78,.78,-.11,.033,0xcdd2cc);
          }else{
            for(const y of [.32,.68,1.06]){
              strip(y-.028,y+.028,0,0,metal);
              strip(y+.028,y+.028,-.028,.028,0x657777);
            }
          }
        }
      }
      if(k===26){
        const [X,Y,Z]=point(u,v),B=X+length*Math.cos(a),D=Z+length*Math.sin(a),H=finish;
        tools.tube(g,[X,Y+.04,Z],[X,Y+1.04,Z],.041,.035,0x53595b);
        if(end)tools.tube(g,[B,H+.04,D],[B,H+1.04,D],.041,.035,0x53595b);
        for(const dy of [.65,1.04])tools.tube(g,[X,Y+dy,Z],[B,H+dy,D],.034,.034,0xb8bec0);
      }
      if(k>=11&&k<=14)portal(g,tools,...point(u,v),a,k-10);
      if((k>=4&&k<=10)||(k>=15&&k<=17)||(k>=19&&k<=25)||k===27||k===28||k===34)streetscape(g,tools,k,...point(u,v),a);
      if(k===3){
        const [X,Y,Z]=point(u,v);
        for(const [a,b,c] of [[.09,.49,0xe66125],[.49,.565,0xfff6dc],[.565,.64,0xe66125],[.64,.715,0xfff6dc],[.715,.795,0xe66125]])
          tools.tube(g,[X,Y+a,Z],[X,Y+b,Z],.049,.049,c);
      }
      if(k===2){
        const [X,Y,Z]=point(u,v);
        const at=(r,b)=>[X-Math.sin(a)*r,Y+b,Z+Math.cos(a)*r];
        tools.tube(g,at(0,0),at(0,7.35),.118,.067,0x556068);
        tools.tube(g,at(0,7.3),at(1.56,7.88),.065,.039,0x556068);
        tools.block(g,...at(1.61,7.84),.51,.13,.51,0x525961);
        tools.block(g,...at(1.61,7.76),.45,.044,.45,0xffefbd);
      }
    }
    for(const [u,v,r,w] of rail){
      const a=point(u,v),b=point(r,w);
      tools.block(g,a[0],a[1]+.55,a[2],.095,1.09,.095,0x394747);
      for(const y of [.31,.54,.77,1.04]){
        const radius=y===1.04?.038:.018;
        tools.tube(g,[a[0],a[1]+y,a[2]],[b[0],b[1]+y,b[2]],radius,radius,0xa7b0ac);
      }
    }
  }
  const result = pack(g, true), { p, ix } = result.value;
  // One conservative box per contiguous run, built in the same worker.
  const cut = split(p, ix, null, false, 256, 48, 18).next().value.data;
  result.value.cut = cut;
  result.move.push(cut.buffer);
  return result;
}

// Loading the full survey as a module on the page would retain its
// geometry after departure. The shared worker retires when idle.
// Send only the grid references, fallback heights and fixtures.
export async function surveyCells(){
  const {default:cells}=await import('./yeouido-grid-data.js');
  return cells.map(([x,z,h,,marks],i)=>[x,z,h,i,marks]);
}

export function buildGrid(T,scene,tools,grove,existing,getMeter){
  let grid, loading, closed=false, retry=0;
  return {
    get hasTrees(){return grid?.hasTrees;},
    setLeaves(enabled){grid?.setLeaves(enabled);},
    get pending(){return loading||grid?.pending;},
    update(p,dt){
      if(closed)return;
      if(grid)return grid.update(p,dt);
      if(loading)return;
      if(retry>0){retry-=dt;return;}
      loading=aside(import.meta.url,'surveyCells').then(cells=>{
        if(!closed)grid=makeGrid(T,scene,tools,grove,existing,getMeter,cells);
      }).catch(e=>{
        if(closed)return;
        retry=5;
        console.warn('[Yeouido] survey',e);
      }).finally(()=>{loading=null;});
    },
    dispose(){
      closed=true;
      grid?.dispose();
      grid=null;
    }
  };
}

function makeGrid(T,scene,tools,grove,existing,getMeter,cells){
  const groups=new Map(),plants=[];
  const samples=new Map(cells.map(([x,z,h])=>[x*2048+z,h]));
  function groundAt(x,z,fallback){
    const i=Math.floor(x/50),j=Math.floor(z/50),saved=samples.get(i*2048+j);
    // Tree rows and the other end of a rail may already have a metre
    // survey even when that group's pavement is still in the queue.
    const fine=saved?.length===2601 ? saved : getMeter?.(i,j);
    const h=fine?.length>=2601 ? fine : !getMeter && saved;
    if(h)return tileHeight(h,x-i*50,z-j*50);
    // If a surveyed cell has yet to arrive, leave its trees out and retry
    // any rail pointing into it. Only use an edge beyond the survey.
    if(!saved)return fallback;
  }
  // Only compare a tree to manual placements within one adjacent bin.
  const occupied=new Map();
  const bin=(i,j)=>i*2048+j;
  for(const [x,,z] of existing){
    const key=bin(Math.floor(x/10),Math.floor(z/10));
    if(!occupied.has(key))occupied.set(key,[]);
    occupied.get(key).push([x,z]);
  }
  function overlaps(x,z){
    for(let i=Math.floor((x-4.8)/10);i<=Math.floor((x+4.8)/10);i++){
      for(let j=Math.floor((z-4.8)/10);j<=Math.floor((z+4.8)/10);j++){
        if(occupied.get(bin(i,j))?.some(([a,b])=>(x-a)**2+(z-b)**2<4.8**2))return true;
      }
    }
    return false;
  }
  for(const cell of cells){
    const [x,z,h,,marks]=cell;
    const i=Math.floor(x/5),j=Math.floor(z/5),id=i+','+j;
    if(!groups.has(id))groups.set(id,{id,x:i*250+125,z:j*250+125,cells:[],source:[]});
    groups.get(id).source.push(cell);
    groups.get(id).cells.push(cell.slice());
    for(const [k,u,v,height] of marks){
      if(k!==1)continue;
      const X=x*50+u/100,Z=z*50+v/100,Y=tileHeight(h,u/100,v/100);
      if(overlaps(X,Z))continue;
      plants.push([X,Y,Z,height]);
    }
  }
  // Any circle of radius r fits into one strip of width 2r. Size the
  // buffers from the busiest strip, before removing any wet sites.
  const xs=plants.map(p=>p[0]).sort((a,b)=>a-b);
  function capacity(r){
    let n=0;
    for(let i=0,j=0;i<xs.length;i++){
      while(xs[i]-xs[j]>2*r+.01)j++;
      n=Math.max(n,i-j+1);
    }
    return n;
  }
  const limit=380;
  const nearTrees=grove(capacity(MAX_REACH),false),farTrees=grove(capacity(limit),true);
  const matrix=new T.Matrix4(),scale=new T.Vector3();
  for(const [key,pool] of [['',nearTrees],['-far',farTrees]]){
    pool.crown.name='yeouido-grid-foliage'+key;
    pool.trunk.name='yeouido-grid-trunks'+key;
    for(const m of [pool.crown,pool.trunk]){m.frustumCulled=false;m.count=0;}
  }
  // Get the far end of a rail from the next tile. The polygon rings
  // stay in the worker even when their outline has several holes.
  function prepare([x,z,h,id,marks]){
    let wait=false;
    const props=marks.map(row=>{
      const [k,u,v,a,length,end]=row;
      if(k!==26 && (k<30 || k>33))return row;
      const X=x*50+u/100+Math.cos(a)*length, Z=z*50+v/100+Math.sin(a)*length;
      let y=groundAt(X,Z,null);
      if(y===undefined)wait=true;
      if(y===null)y=tileHeight(h,Math.min(50,Math.max(0,X-x*50)),Math.min(50,Math.max(0,Z-z*50)));
      return [k,u,v,a,length,end,y];
    });
    return wait ? null : [x,z,h,id,props];
  }
  function ready(group){
    if(!getMeter)return true;
    const heights=[];
    for(const [x,z] of group.cells){
      const h=getMeter(x,z);
      if(h?.length!==2601)return false;
      heights.push(h);
    }
    for(let i=0;i<heights.length;i++){
      const [x,z]=group.cells[i];
      group.cells[i][2]=heights[i];
      samples.set(x*2048+z,heights[i]);
    }
    return true;
  }
  function attach(group,data){
    const m=packedMesh(T,scene,'grid-'+group.id,data);
    if (data.cut?.length && !globalThis.__game?.renderer?.isWebGPURenderer) viewRuns(T,m,data.cut,true);
    m.receiveShadow=true;
    // The fallback street remains under this group. Its two-pixel
    // depth bias can hide a whole crossing at a grazing angle, even
    // when the paint is 5 cm higher. Match roadDepth on attachment.
    Object.assign(m.material,{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
    m.material.onBeforeCompile=shader=>{
      shader.vertexShader='varying vec2 gridXZ;\n'+shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\ngridXZ=position.xz;');
      shader.fragmentShader='varying vec2 gridXZ;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 uv=mat2(.707,-.707,.707,.707)*gridXZ;
        float grain=fract(sin(dot(floor(gridXZ*33.),vec2(24.581,53.277)))*1631.27);
        float fade=1.-smoothstep(.025,.16,length(fwidth(gridXZ)));
        diffuseColor.rgb*=1.+(grain-.5)*.1*fade;
        if(diffuseColor.g>diffuseColor.r*1.16){
          diffuseColor.rgb*=.98+.045*sin(uv.x*1.3)+.025*sin(uv.y*2.6);
        }else if(diffuseColor.r>.48 && diffuseColor.r<.63 && diffuseColor.g>.44){
          vec2 f=abs(fract(uv*vec2(1.6,3.2))-.5);
          vec2 aa=fwidth(uv)*vec2(1.6,3.2);
          vec2 seam=smoothstep(.475-aa,.5+aa,f);
          diffuseColor.rgb*=1.-.22*max(seam.x,seam.y)*(1.-smoothstep(.01,.35,max(aa.x,aa.y)));
        }
      `);
    };
    group.mesh=m;group.cars=[];
    const cars=[[],[],[],[]];
    for(const [x,z,h,,marks] of group.cells){
      for(const [k,u,v,a] of marks){
        if(k!==18)continue;
        const X=x*50+u/100,Z=z*50+v/100;
        const slope=(dx,dz)=>tileHeight(h,u/100+dx,v/100+dz)-tileHeight(h,u/100,v/100);
        const c=Math.cos(a),s=Math.sin(a);
        const grade=(dx,dz)=>Math.max(-.12,Math.min(.12,(slope(dx,dz)-slope(-dx,-dz))/2));
        cars[(u+3*v)%4].push(new T.Matrix4().set(c,0,s,X,grade(c,-s),1,grade(s,c),tileHeight(h,u/100,v/100)+.06,-s,0,c,Z,0,0,0,1));
      }
    }
    cars.forEach((rows,i)=>{
      if(!rows.length)return;
      const paint=[0xeeeae3,0x303741,0xb4babe,0xf5f7f7][i];
      let detail;
      const car=tools.batch(T,scene,'grid-cars-'+group.id+'-'+i,g=>{
        tools.car(g,paint,i%2===0);
        detail=g.indexCount;
        tools.car(g,paint,i%2===0,true);
      },rows.length,.36);
      // Keep the bounds of all parked cars. The view can reorder and
      // shorten the visible rows without changing this distance test.
      let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
      rows.forEach((mat,j)=>{
        const x=mat.elements[12],z=mat.elements[14];
        x0=Math.min(x0,x);x1=Math.max(x1,x);
        z0=Math.min(z0,z);z1=Math.max(z1,z);
        car.setMatrixAt(j,mat);
      });
      car.userData.parking={x0,z0,x1,z1,detail};
      showCar(car);
      car.visible=true;
      if (tools.views && rows.length > 1) {
        const view = instanceView([car], 4); // includes the parking grade
        view.reset(rows.length);
        tools.views.add(view);
        car.geometry.addEventListener('dispose', () => tools.views.delete(view));
      }
      group.cars.push(car);
    });
  }
  // Switch a whole row together, using the closest edge of the parking
  // area. Allow 8 m of movement between checks and 30 m of overlap.
  function showCar(car){
    const geo=car.geometry,{x0,z0,x1,z1,detail}=car.userData.parking;
    const dx=Math.max(0,x0-lastX,lastX-x1),dz=Math.max(0,z0-lastZ,lastZ-z1);
    const far=dx*dx+dz*dz>(geo.drawRange.start?122:152)**2;
    geo.setDrawRange(far?detail:0,far?geo.index.count-detail:detail);
  }
  function drop(group){
    if(group.mesh){
      for(const m of [group.mesh,...group.cars]){
        m.visible=false;
        scene.remove(m);
        m.dispose?.();
        m.geometry.dispose();
        m.material.dispose();
      }
      group.mesh=group.cars=null;
    }
    for(let i=0;i<group.cells.length;i++){
      const [x,z,h]=group.source[i];
      group.cells[i][2]=h;
      samples.set(x*2048+z,h);
    }
  }
  let lastX=Infinity,lastZ=Infinity,queue=[],pending,dead=false,elapsed=0,retry=Infinity;
  function queueVisible(p){
    lastX=p.x;lastZ=p.z;
    queue=[];
    retry=Infinity;
    for(const group of groups.values()){
      group.distance=Math.hypot(group.x-p.x,group.z-p.z);
      const near=group.distance<615;
      if(group.mesh && group.distance>720)drop(group);
      if(group.mesh){
        group.mesh.visible=near;
        for(const car of group.cars){car.visible=near;if(near)showCar(car);}
      }else if(near)queue.push(group);
    }
    queue.sort((a,b)=>a.distance-b.distance);
  }
  // One job in flight, nearest first. Limit requests for tiles the
  // streamer has not delivered yet, especially during a stationary view.
  function work(){
    if(pending)return;
    while(queue.length){
      const group=queue.shift();
      if(group.mesh)continue;
      if(group.next>elapsed){retry=Math.min(retry,group.next);continue;}
      const cells=ready(group) && group.cells.map(prepare);
      if(!cells || cells.includes(null)){
        if(cells)drop(group);
        group.next=elapsed+.25;
        retry=Math.min(retry,group.next);
        continue;
      }
      pending=aside(import.meta.url,'gridMesh',[cells]).then(data=>{
        if(dead)return;
        if(group.distance>=615)drop(group);
        else attach(group,data);
      }).catch(error=>{
        if(dead)return;
        drop(group);
        console.warn('[Yeouido]',group.id,error);
        group.next=elapsed+5;retry=Math.min(retry,group.next);
      }).finally(()=>{pending=null;});
      return true;
    }
  }
  let reach;
  function showPlants(p){
    reach=treeReach();
    nearTrees.n=farTrees.n=0;
    for(const tree of plants){
      const [x,base,z,height]=tree;
      const d=(x-p.x)**2+(z-p.z)**2;
      if(d>limit**2)continue;
      const y=groundAt(x,z,base);
      if(y==null || y<4.4)continue;
      // Retain the current model through a 24 m band on a return visit.
      tree.far=farModel(d,tree.far,reach);
      const pool=tree.far?farTrees:nearTrees;
      const k=Math.min(1.8,.66+height*.072+.13*Math.sin(x*12+z*7));
      matrix.makeRotationY(x+z).scale(scale.set(k,Math.max(.79,height/6.2),k)).setPosition(x,y,z);
      pool.trunk.setMatrixAt(pool.n++,matrix);
    }
    for(const pool of [nearTrees,farTrees]){
      for(const m of [pool.crown,pool.trunk]){
        m.visible=!!pool.n;m.count=pool.n;
        if(!pool.view && pool.n)m.instanceMatrix.needsUpdate=true;
      }
      pool.view?.reset(pool.n);
    }
  }
  return {
    get hasTrees(){return !!(nearTrees.n||farTrees.n);},
    setLeaves(enabled){
      nearTrees.crown.visible=enabled && !!nearTrees.n;
      farTrees.crown.visible=enabled && !!farTrees.n;
    },
    get pending(){return pending;},
    update(p,dt){
      if(dead)return;
      elapsed+=dt;
      const moved=Math.hypot(lastX-p.x,lastZ-p.z)>=8;
      if(moved || elapsed>=retry)queueVisible(p);
      const changed=work();
      if(moved || changed || reach!==treeReach())showPlants(p);
    },
    dispose(){
      dead=true;
      for(const group of groups.values()){
        if(group.mesh)drop(group);
        // A posted job already owns its structured clone. Its callback
        // can finish after disposal, without retaining the height cache.
        group.cells.length=group.source.length=0;
      }
      queue.length=0;
      groups.clear();samples.clear();plants.length=0;
    }
  };
}
