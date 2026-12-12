// Estimated toll canopies and approach speeds from mapped OSM booth clusters.
// One instanced draw per nearby plaza. Distant sites have no scene objects.
export function createTollPlazas({ THREE, scene, heightAt, coll, lowSpec }, data) {
  const grid = new Map(), rendered = new Map(), cells = v => Math.floor(v / 1200);
  for (const row of data.tolls) {
    const [name, x, z, angle, lo, hi, road, posts] = row;
    if (![x,z,angle,lo,hi,road].every(Number.isFinite) || !(hi > lo) || !Array.isArray(posts)) continue;
    const key = cells(x) + ',' + cells(z);
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push({ name, x, z, angle, lo, hi, posts, sin: Math.sin(angle), cos: Math.cos(angle) });
  }
  // Apply only the local deviation. Retain the newer day, holiday and night curves.
  const cities = data.cities.filter(c => c[3]?.length === 24 && c[3].every(Number.isFinite));
  const mean = Array.from({length:24}, (_, h) => cities.reduce((n, c) => n + c[3][h], 0) / cities.length);
  function model(t) {
    const {name, x, z, angle, lo, hi, posts} = t;
    const width = hi - lo + 2.4, mid = (lo + hi) / 2;
    const group = new THREE.Group(), m = new THREE.Matrix4();
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshLambertMaterial(), 3 + posts.length * 4);
    let i = 0;
    function box(w,h,d,color,u,y,v) {
      mesh.setMatrixAt(i,m.makeScale(w,h,d).setPosition(u,y,v));
      mesh.setColorAt(i++,new THREE.Color(color));
    }
    box(width,1.1,16,0xe9ecef,mid,6.6,0);
    for (const side of [-1,1]) box(width,.6,.3,0x1f6fb2,mid,6.3,8.1*side);
    for (const p of posts) {
      for (const side of [-1,1]) box(.7,6.1,.7,0xc9cdd2,p,3.05,5*side);
      box(1.4,.35,14,0xd8c34a,p,.18,0);
      box(1.1,2.4,2.2,0xf1f3f5,p,1.55,0);
    }
    group.add(mesh);
    if (name && !lowSpec && typeof document !== 'undefined') {
      const cv = document.createElement('canvas'); cv.width = 512; cv.height = 64;
      const ctx = cv.getContext?.('2d');
      if (ctx) {
        ctx.fillStyle='#1f6fb2';ctx.fillRect(0,0,512,64);
        ctx.fillStyle='#fff';ctx.font='bold 40px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(name,256,32,500);
        const map = new THREE.CanvasTexture(cv); map.colorSpace=THREE.SRGBColorSpace;
        const material = new THREE.MeshBasicMaterial({map});
        const geometry = new THREE.PlaneGeometry(Math.min(width-2,14),1.75);
        for (const side of [-1,1]) {
          const sign = new THREE.Mesh(geometry,material);
          sign.position.set(mid,6.6,8.16*side);
          if (side<0) sign.rotation.y=Math.PI;
          group.add(sign);
        }
      }
    }
    group.name = name || 'toll-plaza';
    group.position.set(x,0,z);group.rotation.y=angle+Math.PI;
    scene.add(group);
    return group;
  }
  function remove(t,group) {
    group.removeFromParent();
    const [mesh,sign]=group.children;
    mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();
    if (sign) {sign.geometry.dispose();sign.material.map.dispose();sign.material.dispose();}
    rendered.delete(t);
  }
  let near=[], city, last=-Infinity, lx=0, lz=0;
  function update(active, x, z, time) {
    if (!active) {
      if (near.length) {near=[];for (const [t,g] of rendered) remove(t,g);}
      city=null;last=-Infinity;return;
    }
    if (time-last<.5 && Math.abs(x-lx)+Math.abs(z-lz)<90) return;
    last=time;lx=x;lz=z;
    let best=35000**2;city=null;
    for (const c of cities) {
      const d=(c[1]-x)**2+(c[2]-z)**2;
      if (d<best) {best=d;city=c;}
    }
    const a=cells(x), b=cells(z);
    near=[];
    for (let i=a-1;i<=a+1;i++) for (let j=b-1;j<=b+1;j++) {
      const bucket=grid.get(i+','+j);
      if (bucket) for (const t of bucket) {
        t.d=(t.x-x)**2+(t.z-z)**2;
        if (t.d<1200**2) near.push(t);
      }
    }
    near.sort((p,q)=>p.d-q.d);
    const visible=near.filter(t=>t.d<(lowSpec?450:900)**2).slice(0,lowSpec?1:3);
    for (const [t,g] of rendered) if (!visible.includes(t)) remove(t,g);
    if (!scene?.add) return;
    for (const t of visible) {
      const y=heightAt(t.x,t.z);
      if (!Number.isFinite(y) || y < -1e8) continue;
      const surface=coll?.roadAt?.(t.x,t.z,y+1.5);
      if (!rendered.has(t)) rendered.set(t,model(t));
      rendered.get(t).position.y=Number.isFinite(surface)&&surface > -1e8 ? surface : y;
    }
  }
  function adjustDensity(density,hour,wd) {
    if (!city || wd===0 || wd===6 || !Number.isFinite(hour)) return density;
    const hour0=Math.floor(hour),i=((hour0%24)+24)%24,j=(i+1)%24,f=hour-hour0;
    const delta=(city[3][i]-mean[i])*(1-f)+(city[3][j]-mean[j])*f;
    return Math.max(0,Math.min(1,density+delta));
  }
  // Slow only traffic aligned with the plaza, never a perpendicular crossing.
  function limit(speed,m) {
    for (const t of near) {
      if (Math.abs(m[7]*t.sin+m[8]*t.cos)<.85) continue;
      const dx=m[4]-t.x,dz=m[6]-t.z,along=Math.abs(dx*t.sin+dz*t.cos),side=-dx*t.cos+dz*t.sin;
      if (along<150 && side>t.lo-1 && side<t.hi+1)
        speed=Math.min(speed,Math.sqrt(69+3.2*Math.max(0,along-12)));
    }
    return speed;
  }
  return { update, limit, adjustDensity, get active(){return near.length>0;} };
}
