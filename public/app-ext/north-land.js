// Middle distance terrain reuses the streamed KPT1 height field. The 2 km
// overview on its own misses narrow rivers, the Paektu rim and coastal inlets.
// One draw covers 10 km. Replace the centre in 1 km pieces as detail arrives.
const step = 40, radius = 2, quads = 2*radius+1, side = 2000/step;
const n = quads*side+1, half = side/2, floor = Math.floor;

function chunk(p, tx, tz, hidden, segment) {
  const i = tx-p.x0/1000, j = tz-p.z0/1000;
  if (i < 0 || j < 0 || i >= 2*quads || j >= 2*quads) return;
  const start = ((j*(n-1)+i)*half)*6;
  if (p.sv.has(start) === hidden) return;
  for (let z = 0; z < half; z++) segment(p, start + z*(n-1)*6, half*6, hidden);
  p.iA.needsUpdate = true;
  if (p.water) chunk(p.water,tx,tz,hidden,segment);
}

// Continue the same water, wave, ice and time uniforms through the distance
// transition. Ground and water have identical cell ranges for masking.
function waterGrid(T, ov, mat) {
  const { x0,z0,heights,cover }=ov;
  const wet = k => cover[k] === 3 && heights[k] > .3;
  if (!mat || !T || !cover.some((_,k) => wet(k))) return;
  const pos = new Float32Array(n*n*3), idx = new Uint16Array((n-1)*(n-1)*6);
  for (let j=0; j<n; j++) for (let i=0; i<n; i++) {
    const k=j*n+i;
    let y=heights[k];
    if (!wet(k)) {
      let level = -2;
      for (let t=Math.max(0,j-1);t<=Math.min(n-1,j+1);t++)
        for (let s=Math.max(0,i-1);s<=Math.min(n-1,i+1);s++)
          if (wet(t*n+s)) level=Math.max(level,heights[t*n+s]);
      y=Math.min(y-.11,level);
    }
    pos[k*3]=x0+i*step; pos[k*3+1]=y; pos[k*3+2]=z0+j*step;
    if (i<n-1 && j<n-1 && (wet(k)||wet(k+1)||wet(k+n)||wet(k+n+1))) {
      const p=(j*(n-1)+i)*6;
      idx[p]=k;idx[p+1]=k+n;idx[p+2]=idx[p+3]=k+1;idx[p+4]=k+n;idx[p+5]=k+n+1;
    }
  }
  for (let k=0;k<n*n;k++) if (wet(k)) heights[k]-=1.1;
  const geo=new T.BufferGeometry(), iA=new T.BufferAttribute(idx,1);
  geo.setAttribute('position',new T.BufferAttribute(pos,3));
  geo.setIndex(iA);
  const mesh=new T.Mesh(geo,mat);
  mesh.name='KP water';
  return { mesh, iA, idx, sv:new Map(), x0,z0 };
}

export function createRelief({ scene, horizon, field, surf, build, segment, hook, lakeMat, water }) {
  let active, task, desired;
  function apply(h, q, hide) {
    const offset = q*6;
    if (h.sv.has(offset) === hide) return;
    segment(h, offset, 6, hide);
    h.iA.needsUpdate = true;
  }
  function swap(p) {
    const h = horizon();
    if (active) {
      // Both shapes were made for this patch alone: their numbers leave memory now, and nothing is read back from disk
      // for a shape that will not be drawn again (a flight swaps patches every few seconds).
      const gone = globalThis.__koopRest?.discard;
      scene.remove(active.mesh);
      gone?.(active.mesh.geometry);
      active.mesh.geometry.dispose();
      active.mat.dispose();
      if (active.water) {
        scene.remove(active.water.mesh);
        gone?.(active.water.mesh.geometry);
        active.water.mesh.geometry.dispose();
      }
      for (const q of active.replaced) if (!p?.replaced.has(q)) apply(h, q, h.qC[q] >= 4);
    }
    active = p;
    if (!p) return;
    for (const q of p.replaced) apply(h, q, true);
    for (let j=0; j<quads*2; j++) for (let i=0; i<quads*2; i++) {
      const x = p.x0/1000+i, z = p.z0/1000+j;
      if (h.mT.has(x*65536+z)) chunk(p,x,z,true,segment);
    }
  }

  async function load(a, b, key) {
    const h = horizon(), x0 = (a-radius)*2000, z0 = (b-radius)*2000;
    const cells = [], sources = new Map(), replaced = new Set();
    for (let j=0; j<quads; j++) for (let i=0; i<quads; i++) {
      const x = x0+2000*i, z = z0+2000*j;
      const q = (z-h.z0)/2000*h.qW+(x-h.x0)/2000;
      if (h.sq[q] || q < 0 || q >= h.sq.length) continue;
      // Preserve the adjoining KR elevation sheet at the land border.
      if (![0,1,2,3].every(d => surf.terrainAt(x/1000+(d&1),z/1000+(d>>1)))) continue;
      const gx = floor(x/16000), gz = floor(z/16000), id = gx+'_'+gz;
      if (!sources.has(id)) sources.set(id, field(id));
      cells.push({ i,j,q,gx,gz,id });
    }
    await Promise.all(Array.from(sources,async ([id,p]) => sources.set(id,await p)));
    if (key !== desired) return;
    const heights = new Float32Array(n*n), cover = new Uint8Array(n*n).fill(3);
    const { heights: low, cover: lc, nx } = h.source;
    const coarse = k => (lc[k] === 3 ? -1.2 : low[k])-3.2;
    const grid = new Uint8Array(quads*quads);
    for (const {i,j,q,id} of cells) if (sources.get(id)) {
      replaced.add(q); grid[j*quads+i]=1;
    }
    if (!replaced.size) { swap(null); return; }
    const gap = (i,j) => i<0 || j<0 || i>=quads || j>=quads || !grid[j*quads+i];
    for (const { i,j,q,gx,gz,id } of cells) {
      const f = sources.get(id);
      if (!f) continue;
      const west = (x0 + i*2000 - gx*16000)/step, north = (z0 + j*2000 - gz*16000)/step;
      const l = f.cell/f.res, stride = 16000/f.res+1, t = q+floor(q/h.qW);
      const u = coarse(t), v = coarse(t+1), w = coarse(t+nx), y = coarse(t+nx+1);
      // Taper to the exact two triangles of the surrounding overview, including
      // corners where a patch meets an unowned or missing neighbour.
      const margins = [];
      for (let r=-1; r<=1; r++) for (let s=-1; s<=1; s++) {
        if (gap(i+s,j+r)) margins.push([s,r]);
      }
      for (let z=0; z<=side; z++) for (let x=0; x<=side; x++) {
        const k = (j*side+z)*n+i*side+x, src = (north+z)*f.n+west+x;
        const land = cover[k] = f.cover[((north+z)*stride+west+x)*l];
        const elevation = f.values[src]*.5;
        const fine = land === 3 ? (elevation > .3 ? elevation : -1.2) : Math.max(1,elevation);
        let fade = 18;
        for (const [dx,dz] of margins) {
          const d = Math.max(dx<0?x:dx>0?side-x:0, dz<0?z:dz>0?side-z:0);
          if (d<fade) fade=d;
        }
        const fx=x/side, fz=z/side;
        const base = fx+fz < 1 ? u+(v-u)*fx+(w-u)*fz : y+(w-y)*(1-fx)+(v-y)*(1-fz);
        const weight = fade/18;
        heights[k] = base + (fine-base)*weight*weight*(3-2*weight);
      }
    }
    const ov = { heights, cover, nx:n, nz:n, x0, z0, cell:step };
    const river = waterGrid(globalThis.__game?.THREE, ov, lakeMat && (water(2*a,2*b,lakeMat) || lakeMat));
    const p = build(scene, ov, { kr:1, relief:true, em:h.mat.emissive.getHex(), hook,
      name:'KP relief', mask(idx) {
        for (let j=0; j<quads; j++) for (let i=0; i<quads; i++) if (!grid[j*quads+i])
          for (let z=0; z<side; z++) {
            const begin=((j*side+z)*(n-1)+i*side)*6;
            idx.fill(0,begin,begin+side*6);
            river?.idx.fill(0,begin,begin+side*6);
          }
      } });
    if (river) { p.water=river; scene.add(river.mesh); }
    // The vertex lists were made for this patch alone and nobody else holds them: once the graphics card and the disk have the
    // numbers they are emptied (as src/spent.js giveUp), instead of waiting for the browser's clean up after they go to rest.
    // The index lists stay: tile masks keep rewriting them.
    for (const g of [p.mesh.geometry, river?.mesh.geometry]) if (g)
      for (const a of Object.values(g.attributes)) if ('_a' in a) a._own = a._a;
    // The working grids of this patch were read for the last time while its two shapes were made.
    for (const a of [heights, cover]) a.buffer.transfer?.(0);
    p.replaced = replaced;
    swap(p);
  }

  return {
    dispose() { desired = task = null; swap(null); },
    update(x,z) {
      if (!scene || !horizon()) return;
      const a=floor(x/2000), b=floor(z/2000);
      const key=surf.terrainAt(floor(x/1000),floor(z/1000)) ? a+','+b : '';
      if (key === desired) return task;
      desired=key;
      if (!key) { swap(null); task=null; return; }
      task=load(a,b,key).catch(err=>{
        if (desired !== key) return;
        desired = undefined;
        console.warn('KP terrain overview',err);
      });
      return task;
    },
    mask(tx,tz,on,q) {
      if (!active?.replaced.has(q)) return false;
      chunk(active,tx,tz,on,segment);
      return true;
    },
    light(hex) { active?.mat.emissive.setHex(hex); },
  };
}

// West bank in the local frame of the central square. Bend points measured
// from OSM water relation 2364383, including the river landing and park steps.
// The deck and the sampled terrain share this line, including across tile seams.
export const shore = [
  [275,-346],[285,-328],[285,-254],[272,-248],[272,-28],[276,-22],
  [276,57],[272,63],[272,274],[263,280],[263,455],[262,528],[268,535],
];
// Terrain tiles round the bank grade to 7.20 m. Keep the paving above
// those triangles and below the adjoining road, without regrading it.
export const level = 7.24;
export function front(z) {
  for (let k=1; k<shore.length; k++) {
    const [x,b]=shore[k];
    if (z<=b) {
      const [a,t]=shore[k-1];
      return a+(x-a)*(z-t)/(b-t);
    }
  }
  return shore.at(-1)[0];
}
// OSM w979388166 and w304526013 in the same frame as the bank.
// Half-width along each hull, from the stern to the bow. These stations
// define both the rendered gunwale and the walkable water boundary.
export const rim = [[-1,0],[-.97,.63],[-.83,1],[.75,1],[.93,.66],[1,0]];
function mooring(x,z,angle,length,beam,deck) {
  const a=angle*Math.PI/180;
  return { x,z,a,c:Math.cos(a),s:Math.sin(a),length,beam,deck };
}
export const cruise=mooring(301.683,217.955,90.21,119.8,25.7,5);
export const ferry=mooring(279.464,515.907,88.31,28.3,5.9,3.5);
function onBoard(p,x,z) {
  const u=x-p.x,v=z-p.z;
  const a=(p.c*u+p.s*v)*2/p.length, b=Math.abs(p.c*v-p.s*u)*2/p.beam;
  if(a < -1 || a > 1 || b > 1)return;
  for(let i=1;i<rim.length;i++){
    const [t,r]=rim[i];
    if(a>t)continue;
    const [s,q]=rim[i-1];
    if(b<=q+(r-q)*(a-s)/(t-s))return p.deck;
    return;
  }
}
// East bank, from water relation 2364383. The local X axis at the tower
// runs downstream. Keep the returns at both landings clear of the river.
export const eastEdge=[
  [-240,135.27],[-102.7,139.44],[-102.7,149.28],[-42.4,151.27],
  [-42.4,148.34],[41,151.22],[41,154.87],[101,155],[101,146.99],
  [239.25,150.61],[255.21,150.35],
];
export const eastLevel=5.26;
export function eastFront(u) {
  for(let i=1;i<eastEdge.length;i++){
    const [x,b]=eastEdge[i], [a,t]=eastEdge[i-1];
    if(u<=x&&x>a)return t+(b-t)*(u-a)/(x-a);
  }
  return eastEdge.at(-1)[1];
}

function eastQuay(site) {
  const angle=(site.angle+90)*Math.PI/180,c=Math.cos(angle),s=Math.sin(angle);
  const first=eastEdge[0][0],last=eastEdge.at(-1)[0];
  function grade(x,z,h,cover,wet,k){
    const dx=x-site.x,dz=z-site.z;
    if(Math.abs(dx)>263||Math.abs(dz)>348)return;
    const v=c*dz-s*dx;
    if(v<68||v>190)return;
    const u=c*dx+s*dz;
    if(u<first-18||u>last+18)return;
    const distance=eastFront(u)-v;
    if(distance<.4){
      cover[k]=3;wet[k]=2.5;h[k]=1.4;
      return;
    }
    // The raw grid treated the ornamental basins as river water. Restore
    // their dry surrounds and grade the public path down to the low quay.
    const fade=Math.min(1,(u-first+18)/14,(last+18-u)/14);
    const across=Math.min(1,Math.max(0,(Math.abs(u)-50)/15));
    const blend=Math.min(1,(v-68)/10);
    const slope=v<=78?10.35:Math.max(eastLevel-.12,10.35-(v-78)*.116);
    const lower=Math.max(eastLevel-.12,7.87-(v-108)*.151);
    const target=Math.min(lower,v>=114?slope:slope*across+h[k]*(1-across));
    const scale=fade*blend;
    h[k]+=(target-h[k])*scale;
    if(scale>=.5||cover[k]===3){
      cover[k]=v>=126?0:2;
      wet[k]=0;
    }
  }
  function deck(x,z){
    const dx=x-site.x,dz=z-site.z;
    if(Math.abs(dx)>225||Math.abs(dz)>321)return;
    const v=c*dz-s*dx;
    if(v<129||v>155)return;
    const u=c*dx+s*dz;
    if(u>=first&&u<=last&&v<=eastFront(u))return eastLevel;
  }
  return {grade,deck};
}

export function embankment(site,tower) {
  const east=tower&&eastQuay(tower);
  const angle=site.angle*Math.PI/180, c=Math.cos(angle), s=Math.sin(angle);
  function grade(x,z,heights,cover,wet,k) {
    east?.grade(x,z,heights,cover,wet,k);
    const dx=x-site.x,dz=z-site.z;
    if (Math.abs(dx)>480 || Math.abs(dz)>645) return;
    const v=c*dz-s*dx, u=c*dx+s*dz;
    if (v < -346 || v > 535 || u < 158 || u>321) return;
    const d=front(v)-u;
    if (d<=.3) {
      cover[k]=3; heights[k]=1.4; wet[k]=2.5;
      return;
    }
    if (d<31 || (u>165 && v>=-33 && v<=69)) cover[k]=0;
    const base=7.182;
    if (d<=30) heights[k]=base;
    else if (Math.abs(v-18)<56) heights[k]=base+(12-base)*Math.min(1,(d-30)/72);
    else if (d<64) heights[k]=base+(heights[k]-base)*(d-30)/34;
    if (cover[k]!==3) wet[k]=0;
  }
  function deck(x,z) {
    const lower=east?.deck(x,z);
    if(lower!==undefined)return lower;
    const dx=x-site.x,dz=z-site.z;
    if (Math.abs(dx)>480 || Math.abs(dz)>645) return;
    const v=c*dz-s*dx;
    if (v < -346 || v > 535) return;
    const u=c*dx+s*dz,d=front(v)-u;
    if (d>=0 && d<=20) return level;
    if (u>=288 && u<=316 && v>157 && v<279) return onBoard(cruise,u,v);
    if (u>=275 && u<=284 && v>501 && v<531) return onBoard(ferry,u,v);
  }
  return { grade,deck };
}

// Wonsan. The links w148256117 and w300974596 describe the route down
// the middle. The first is a suspension bridge, the rest is reclaimed
// stone and concrete. Use the actual rim of w301136627 for the fishing
// ledges and the far bend, both here and in the mesh generator.
export const seaWalk = [
  [-349.41,59.52],[-295.78,41.06],[-289.03,39.37],[-280.07,37.19],[119.95,-40.95],
  [129.06,-41.45],[137.39,-41.33],[142.98,-40.77],[148.24,-40.24],[153.42,-39.29],
  [158.07,-38.34],[163.27,-37],[168.52,-35.35],[174.07,-33.5],[178.58,-31.39],
  [184.65,-28.36],[192.79,-24.16],[200.57,-19.46],[206.25,-14.8],[247.42,15.51],
  [295.9,22.31],
];
export const pierRim = [
  [297.55,20.7],[297.14,24.29],[247.14,17.76],[205.28,-13.36],[199.2,-18.02],
  [191.91,-22.82],[183.96,-26.93],[178.01,-29.98],[173.36,-32],[168.04,-34.08],
  [162.71,-35.45],[157.75,-36.65],[153.37,-37.53],[147.97,-38.41],[142.94,-39.04],
  [137.38,-39.53],[128.92,-39.33],[120.23,-39.1],[54.81,-26.28],[55.35,-23.71],
  [21.24,-17.03],[20.71,-19.6],[-129.51,9.52],[-128.63,14.37],[-174.25,23.88],
  [-175.37,18.46],[-210.35,25.34],[-210.1,26.55],[-222.86,29.06],[-223.11,27.85],
  [-241.94,31.55],[-280.16,39.22],[-296.2,43.2],[-297.55,39.51],[-281.29,35.09],
  [-281.11,35.94],[-176.67,15.54],[-130.22,6.45],[20.88,-22.47],[67.88,-32.24],
  [67.1,-36.75],[70.77,-37.36],[70.58,-38.46],[75.76,-39.31],[76.66,-34.12],
  [119.76,-42.5],[128.57,-43.19],[137.03,-43.08],[143.32,-42.8],[148.31,-42.33],
  [153.29,-41.32],[158.74,-40.04],[163.95,-38.75],[169.12,-37.09],[174.49,-34.95],
  [179.42,-32.81],[185.27,-29.98],[193.64,-26.01],[201.7,-20.7],[207.82,-15.85],
  [248.26,13.85],
];

// Tangent of the mapped south edge, in the same local frame as the deck.
// Leave the knees of the seated figure outside the lip and both of the
// standing figure's feet on concrete. The people and positions are fictional.
function fishingSpot(i,t,seated){
  const [a,b]=pierRim[i],[x,z]=pierRim[i+1];
  const yaw=Math.atan2(z-b,a-x), setback=seated?.166:.503;
  return {x:a+(x-a)*t-setback*Math.sin(yaw), z:b+(z-b)*t-setback*Math.cos(yaw), yaw, seated};
}
export const pierSpots=[fishingSpot(30,.81,true),fishingSpot(21,.615,false)];

// Centre the table on the widest seaward bay. The rim follows the
// mapped quay. Its use as a seafood stall and the setback are estimates.
export function seafoodBay(){
  const [a,b]=pierRim[23],[u,v]=pierRim[24];
  const angle=Math.atan2(v-b,u-a);
  return {x:(a+u)/2-1.75*Math.sin(angle),z:(b+v)/2+1.75*Math.cos(angle),angle};
}

export function shoreDeck(sites) {
  const line = sites.find(p => p.key === 'walkway'), pier = sites.find(p => p.key === 'wonsan');
  if (!line || !pier) return () => undefined;
  const c = Math.cos(pier.angle*Math.PI/180), s = Math.sin(pier.angle*Math.PI/180);
  const [[x0,z0],[x1,z1]]=seaWalk, span=Math.hypot(x1-x0,z1-z0);
  const u=(x1-x0)/span, v=(z1-z0)/span;
  // Test only edges in this 16 m strip. The winding test casts a ray
  // along +Z, so edges in other strips cannot change its parity.
  const strips=Array.from({length:40},()=>[]);
  for(let i=0;i<pierRim.length;i++){
    const [x,z]=pierRim[i],[a,b]=pierRim[(i+1)%pierRim.length];
    const edge=[x,z,a,b];
    for(let j=Math.floor((Math.min(x,a)+320)/16);j<=Math.floor((Math.max(x,a)+320)/16);j++)
      strips[j].push(edge);
  }
  return (x,z) => {
    if (Math.abs(x-line.x) > 355 || Math.abs(z-line.z) > 432) return;
    const dx = x-pier.x, dz = z-pier.z;
    if (Math.abs(c*dx+s*dz)<=45.5 && Math.abs(c*dz-s*dx)<=5.74) return pier.y;
    const r=x-line.x,t=z-line.z;
    if(Math.abs(t)>63)return;
    if(r<x1+2 && Math.abs((t-z0)*u-(r-x0)*v)<=2.04){
      const d=(r-x0)*u+(t-z0)*v;
      if(d>=-.55 && d<=span+.55)return line.y;
    }
    if(r<-298 || r>298 || t>44 || t<-43.5)return;
    let inside=false;
    for(const [a,b,h,k] of strips[Math.floor((r+320)/16)]){
      if((a>r)!==(h>r) && t<b+(k-b)*(r-a)/(h-a))inside=!inside;
    }
    if(inside)return line.y;
  };
}
