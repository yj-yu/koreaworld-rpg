import { crossingFloors, underpasses } from './metro-grades.js';
import { railCuts, openPlatforms, openTracks } from './metro-surface-data.js';

const {min,max,abs,hypot}=Math;
export const structure=(station,line)=>station.intercity ? (station.underground?0:1) : openPlatforms[station.id+'/'+line] || 0;
// Car floor heights above the game's sea datum, estimated against the
// city bridge meshes. Keep the rivers level even when the DEM dips.
const riverDeck={
  '1/yongsan/noryangjin':28,'2/dangsan/hapjeong':25,'2/ov-198/ov-197':32,
  '3/ov-132/ov-138':27,'4/ov-055/ov-111':26,'7/ov-155/ov-163':22,
  '공항/dmc/magongnaru':20
};
export const conductorRail=line=>['용인','의정부','자기부상','인천2','김포골드'].includes(line);
const smooth=t=>t>=1?1:t<=0?0:t*t*(3-2*t);

// The same terrain must be available before streamed tiles arrive. Blend
// only at the edges of each 75 m patch to avoid a step in the next leg.
export function railGround(base) {
  return (x,z)=>{
    const coarse=base(x,z);
    for(const {x0,z0,cell,nx,nz,heights} of railCuts) {
      const u=(x-x0)/cell,v=(z-z0)/cell;
      const edge=min(u,v,nx-1-u,nz-1-v);
      if(edge<=0) continue;
      const i=Math.floor(u),j=Math.floor(v),k=j*nx+i;
      const row=n=>heights[n]+(heights[n+1]-heights[n])*(u-i);
      const local=row(k)*(1-v+j)+row(k+nx)*(v-j);
      return coarse+(local-coarse)*smooth(edge*cell/1100);
    }
    return coarse;
  };
}

// Opposite trains use the same survey in reverse. Gajwa's Seoul Station
// service branches at street level above the tracks towards Hongik Univ.
export function alignment(a,b,line,local) {
  const key=(u,v)=>line+'/'+u.id+'/'+v.id+(local && v.id==='ov-090'?'/local':'');
  const forward=openTracks[key(a,b)], data=forward || openTracks[key(b,a)];
  if (!data) return;
  const [spans,bends]=data;
  const nodes=[[0,0,0],...bends,[10000,0,0]];
  let index=forward?1:nodes.length-1, section=forward?0:spans.length-1;
  const length=hypot(b.x-a.x,b.z-a.z);
  const name=forward?key(a,b):key(b,a);
  const ramp=min(400,length*.43);
  function sample(t,x,z) {
    const d=10000*(forward?t:1-t);
    while (index>1 && d<nodes[index-1][0]) index--;
    while (index<nodes.length-1 && d>nodes[index][0]) index++;
    while (section && d<spans[section-1][0]) section--;
    while (section<spans.length-1 && d>spans[section][0]) section++;
    const p=nodes[index-1],q=nodes[index], f=(d-p[0])/(q[0]-p[0] || 1);
    // Ease the surveyed curve into the game's straight station throats.
    const weight=smooth((min(t,1-t)*length-30)/ramp);
    const follow=(u,k,i)=>u+weight*(a[k]+t*(b[k]-a[k])+p[i]*(1-f)+q[i]*f-u);
    return {x:follow(x,'x',1),z:follow(z,'z',2),y:0,yaw:0,d:0,ground:0,kind:spans[section][1]};
  }
  // There is very little space between the Paldang road and the ridge
  // portals. Use a shallow slab here instead of a deep box girder.
  const shallow=a.id==='osm-5447332140' || b.id==='osm-5447332140';
  return {sample,line,name,shallow,forward:!!forward,river:riverDeck[name],truss:name==='1/yongsan/noryangjin'};
}

// The DEM includes river beds and embankments. Carry the deck between
// bridge abutments and fit approaches to both platforms with an 8% cap.
export function fitSurface(points,grade,survey) {
  const end=points.length-2, first=points[1], last=points[end];
  first.d=0;
  first.kind=points[0].kind; last.kind=points.at(-1).kind;
  for (let i=2;i<end;i++) {
    const p=points[i];
    p.y=p.ground+(p.kind===2?10:p.kind?2.12:-8);
  }
  for (let i=2;i<end;i++) {
    if (points[i].kind!==2) continue;
    const a=points[i];
    while (i+1<end && points[i+1].kind===2) i++;
    const b=points[i],len=b.d-a.d;
    if(len<25 || len>4500) continue;
    const high=survey.river && len>500?survey.river:max(a.y,b.y);
    for(let k=i;k>1 && points[k].d>=a.d;k--) {
      const p=points[k];
      p.y=survey.river && len>500?high:max(p.y,high-.012*min(p.d-a.d,b.d-p.d));
    }
  }
  // A mountain tunnel follows the chord between portals, not the ridge.
  // Allow a lower ceiling under thin cover. The grade passes below fit
  // both approaches without letting a high summit pull the train uphill.
  for(let i=2;i<end;i++) {
    if(points[i].kind) continue;
    const a=points[i-1];
    while(i+1<end && !points[i+1].kind) i++;
    const b=points[i+1];
    for(let k=i;k>1 && points[k].d>a.d;k--) {
      const p=points[k];
      p.y=min(p.y,a.y+(b.y-a.y)*(p.d-a.d)/(b.d-a.d));
    }
  }
  const flat=min(52,max(0,(last.d-abs(last.y-first.y)/grade)/2));
  const reach=(d,y)=>y+grade*max(0,d-flat);
  for(let i=2;i<end;i++) {
    const p=points[i];
    p.y=max(p.y,-reach(p.d,-first.y),-reach(last.d-p.d,-last.y));
  }
  for (const dir of [1,-1]) for(let i=2;i<end;i++) {
    const k=dir>0?i:end+1-i,p=points[k],prev=points[k-dir];
    p.y=max(p.y,prev.y-grade*abs(p.d-prev.d));
  }
  for (let i=2;i<end;i++) {
    const p=points[i];
    p.y=min(p.y,reach(p.d,first.y),reach(last.d-p.d,last.y));
  }
  // Keep headroom under buildings. Carry the low ceiling outwards at
  // the same grade, bounded by the two fixed station approaches.
  function limitCover(clearance) {
    for (const dir of [1,-1]) {
      let cap=Infinity;
      for(let i=2;i<end;i++) {
        const k=dir>0?i:end+1-i,p=points[k];
        cap+=grade*abs(p.d-points[k-dir].d);
        if(!p.kind) cap=min(cap,p.ground-clearance);
        p.y=min(p.y,max(cap,-reach(p.d,-first.y),-reach(last.d-p.d,-last.y)));
      }
    }
  }
  if(survey.fit) limitCover(8);
  // Smooth vertical kinks without changing the level station approaches.
  for(let pass=0;pass<6;pass++) {
    let previous=first.y;
    for(let i=2;i<end;i++) {
      const p=points[i],a=points[i-1],b=points[i+1],original=p.y;
      p.y=(original+previous+(b.y-previous)*(p.d-a.d)/(b.d-a.d || 1))*.5;
      previous=original;
    }
  }
  // Both directions use the same samples. Project each surveyed road
  // crossing onto the grade envelope between fixed platform leads.
  const floors=crossingFloors[survey.name];
  if(floors) {
    for(let i=0;i<floors.length;i+=2) {
      const p=points[survey.forward?floors[i]:points.length-1-floors[i]];
      if(p?.kind)p.y=max(p.y,floors[i+1]/10);
    }
    for(const dir of [1,-1])for(let i=2;i<end;i++) {
      const k=dir>0?i:end+1-i,p=points[k],q=points[k-dir];
      if(p.kind && q.kind)p.y=max(p.y,q.y-grade*abs(p.d-q.d));
    }
    for(const dir of [1,-1])for(let i=2;i<end;i++) {
      const k=dir>0?i:end+1-i,p=points[k],q=points[k-dir];
      if(p.kind)p.y=min(p.y,q.y+grade*abs(p.d-q.d));
    }
  }
  // Where a fixed portal leaves no room to go over a road, extend
  // that bore under it. Lower both approaches at the same grade.
  const caps=underpasses[survey.name];
  if(caps) {
    const index=i=>survey.forward?i:points.length-1-i;
    for(const [at,portal,cap] of caps){
      const a=index(at),b=index(portal);
      points[a].y=min(points[a].y,cap/10);
      for(let j=min(a,b);j<=max(a,b);j++)points[j].kind=0;
    }
    for(const dir of [1,-1])for(let i=2;i<end;i++){
      const k=dir>0?i:end+1-i,p=points[k],q=points[k-dir];
      p.y=max(-reach(p.d,-first.y),-reach(last.d-p.d,-last.y),
        min(p.y,q.y+grade*abs(p.d-q.d)));
    }
  }
  // Smoothing across a steep valley can consume the roof margin.
  if(survey.fit) limitCover(4.6);
  for (const p of points) {
    const clearance=p.y-p.ground;
    p.kind=!p.kind || clearance<.76?0:clearance>4.2?2:1;
  }
}
