// Free practice on the mapped line. The colours, seat tiers and timing gates are estimates.
// Only nearby ground is sampled. Draw the track and buildings in one local mesh.
import { shapes } from '../visit/kit.js';
import { nearestOn } from './loop.js';

export function buildTrack(T, site, height) {
  const s = shapes(T), ground = (x,z) => height(site.x+x,site.z+z);

  for (const { T: loop, width } of site.tracks) {
    const { X, Z, TX, TZ, n } = loop, pos = [], color = [], indices = [];
    const half = width / 2;
    for (let i = 0; i < n; i++) {
      for (const offset of [-half-.55,-half,half,half+.55]) {
        const x = X[i]+TZ[i]*offset, z = Z[i]-TX[i]*offset;
        pos.push(x,ground(x,z)+.09,z);
      }
      const a = 4*i, b = 4*((i+1)%n);
      for (let k = 0; k < 3; k++) {
        const c = k === 1 ? (i === 0 ? 0xf3f2ee : 0x45464b) : i%2 ? 0xbf3730 : 0xf5efe2;
        const p = a+k, q = b+k;
        indices.push(p,q,p+1,q,q+1,p+1);
        color.push(c,c);
      }
    }
    const strip = new T.BufferGeometry();
    strip.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    strip.setIndex(indices);
    strip.computeVertexNormals();
    // Preserve the hard paint edges between the three bands.
    const expanded = strip.toNonIndexed();
    strip.dispose();
    const p = expanded.attributes.position, normal = expanded.attributes.normal;
    const sorted = new Map();
    for (let i=0;i<color.length;i++) {
      let batch = sorted.get(color[i]);
      if (!batch) sorted.set(color[i],batch={p:[],n:[]});
      for (let j=3*i;j<3*i+3;j++) {
        batch.p.push(p.getX(j),p.getY(j),p.getZ(j));
        batch.n.push(normal.getX(j),normal.getY(j),normal.getZ(j));
      }
    }
    expanded.dispose();
    for (const [paint,batch] of sorted) {
      const g = new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(batch.p,3));
      g.setAttribute('normal',new T.Float32BufferAttribute(batch.n,3));
      s.add(g,paint);
    }
  }
  for (const b of site.stands) {
    const {x,z,yaw,long:w,deep:d,high:h} = b;
    s.at(x,ground(x,z),z,yaw);
    for (let i=0;i<5;i++) s.box(i%2 ? 0x517896 : 0x34516c,0,0,d*(.4-i/5),w,h*(i+1)/5,d/5);
    if (b.roof) {
      for (const side of [-1,1]) s.box(0x95999f,w*.45*side,0,-d*.45,.6,h+3,.6);
      s.box(0xced3d6,0,h+3,0,w,.4,d);
    }
  }
  for (const b of site.garages) {
    const {x,z,yaw,long:w,deep:d,high:h} = b;
    s.at(x,ground(x,z),z,yaw);
    s.box(0xb6b3ae,0,0,0,w,h,d);
    s.box(0x31465a,0,h*.61,d/2,w*.96,h*.24,.2);
    s.box(0xcd4239,0,h,0,w+.4,.45,d+.6);
    const bays = Math.max(1,Math.round(w/7));
    for (let i=0;i<bays;i++) s.box(0x494f55,((i+.5)/bays-.5)*w,0,d/2,w*.82/bays,h*.48,.16);
  }
  const mesh=s.mesh('raceway-'+site.id,{shadow:false});
  mesh.position.x+=site.x;
  mesh.position.z+=site.z;
  return mesh;
}

// A forward crossing starts a lap. Leaving the asphalt, reversing across
// the line or teleporting cannot complete one. There is no money or XP.
export function lapClock(track) {
  const {T,width} = track;
  let last, start, travelled = 0;
  return function sample(x,z,time) {
    const {s,far} = nearestOn(T,x,z);
    const delta = last == null ? 0 : s-last;
    const move = delta < -T.L/2 ? delta+T.L : delta > T.L/2 ? delta-T.L : delta;
    last = s;
    if (far > width/2+1 || Math.abs(move)>55 || move < -3) {
      start = last = undefined;
      travelled = 0;
      return;
    }
    travelled += move;
    if (delta < -T.L/2) {
      const elapsed = start != null && travelled > T.L-55 ? time-start : null;
      start = time;
      travelled = 0;
      return { elapsed };
    }
  };
}

export function openTrack(T,scene,data) {
  let mesh, clocks, wait=0, state, level;
  function clear() {
    if (mesh) { mesh.removeFromParent(); mesh.material.dispose(); mesh.geometry.dispose(); mesh=null; }
  }
  return {
    step(dt,p) {
      if ((wait -= dt)>0) return;
      wait=.2;
      const g=globalThis.__game, st=g?.st;
      if (!g?.heightAt || !st) return;
      const x=p.x-data.x, z=p.z-data.z;
      const y=g.heightAt(p.x,p.z);
      if (!Number.isFinite(y)) return;
      if (!mesh || Math.abs(level-g.heightAt(data.x,data.z))>.5) {
        const centre=g.heightAt(data.x,data.z);
        if (!Number.isFinite(centre)) return;
        clear();
        level=centre;
        mesh=buildTrack(T,data,(a,b)=>{ const h=g.heightAt(a,b); return Number.isFinite(h) ? h : centre; });
        scene.add(mesh);
      }
      if (st.mode!=='drive' || st.car?.raceMode) { clocks=null; return; }
      if (!clocks || state!==st) { clocks=data.tracks.map(lapClock); state=st; }
      const now=performance.now();
      clocks.forEach((clock,i)=>{
        const lap=clock(x,z,now);
        if (lap) {
          const {name,id}=data.tracks[i];
          g.toast?.('🏁 '+(globalThis.document?.documentElement.lang === 'en' ? id.toUpperCase() : name)+'  '+(lap.elapsed==null?'▶':(lap.elapsed/1000).toFixed(2)+' s'));
        }
      });
    },
    dispose: clear,
  };
}
