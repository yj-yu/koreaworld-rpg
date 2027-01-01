// Tram exteriors. OSM geometry is in decimetres, speed in m/s, time in
// seconds. The envelopes below are estimates, independent of player traffic.
const { min,max,hypot,floor,sqrt }=Math;
const clamp=(t,hi)=>min(hi,max(0,t));
const wrap=(s,n)=>s-n*floor(s/n);
function segment(a,s) {
  let lo=0,hi=a.length-1;
  while(lo+1<hi) {
    const m=(lo+hi)>>1;
    if(a[m]<=s)lo=m;
    else hi=m;
  }
  return lo;
}

export function service({ path,stops,city,line }) {
  const way=path.map(v=>v*.1), dist=[0];
  let length=0;
  for(let i=2;i<way.length;i+=2) {
    length+=hypot(way[i]-way[i-2],way[i+1]-way[i-1]);
    dist.push(length);
  }
  // Cap acceleration, coast through the middle of a leg, brake to a
  // complete stop, then dwell. Short legs never reach the line speed.
  const acc=.88, cruise=7.4, wait=14, legs=[], departures=[0], at=stops.map(s=>s/10);
  const points=at.concat(at[0]+length);
  let duration=0;
  for (let i=0;i<at.length;i++) {
    const start=at[i], run=(i+1<at.length?at[i+1]:at[0]+length)-start;
    const v=min(cruise,sqrt(acc*run)),ramp=v/acc,travel=run/v+ramp;
    legs.push({ start,run,v,ramp,travel });
    duration+=travel+wait;
    departures.push(duration);
  }
  function timeAt(s) {
    // Projected stops are in integer decimetres. An exact stop maps to
    // departure, including the first stop immediately after the loop seam.
    s=wrap(s,length);
    if (s<at[0]) s+=length;
    const i=segment(points,s),{ start,run,v,ramp,travel }=legs[i];
    if (points[i+1]-s < 1e-8) return departures[i+1];
    const x=s-start, edge=.5*v*ramp;
    return departures[i]+(x<edge?sqrt(2*x/acc):run-x<edge?travel-sqrt(2*(run-x)/acc):x/v+.5*ramp);
  }
  function distance(t) {
    t=wrap(t,duration);
    const i=segment(departures,t), {start,run,v,ramp,travel}=legs[i];
    const a=t-departures[i], b=max(0,travel-a);
    return wrap(start+(a<ramp?.5*acc*a*a:b<ramp?run-.5*acc*b*b:v*(a-.5*ramp)),length);
  }
  // Leave the doors latched while coasting, braking and during both
  // margins of the stop. Use service time across the wrap at stop zero.
  function opening(t){
    t=wrap(t,duration);
    const i=segment(departures,t);
    const left=departures[i+1]-t;
    const k=clamp((min(left,wait-left)-.75)/1.4,1);
    return k*k*(3-2*k);
  }
  function xy(s) {
    const d=wrap(s,length),i=segment(dist,d),k=i*2;
    const u=(d-dist[i])/(dist[i+1]-dist[i]);
    return [way[k]+(way[k+2]-way[k])*u,way[k+1]+(way[k+3]-way[k+1])*u];
  }
  function nearest(x,z) {
    let best=Infinity,arc;
    for(let i=0;i<way.length-2;i+=2) {
      const a=x-way[i],b=z-way[i+1],u=way[i+2]-way[i],v=way[i+3]-way[i+1];
      const d=clamp((a*u+b*v)/(u*u+v*v),1), error=(a-u*d)**2+(b-v*d)**2;
      if(error<best) {
        best=error;
        arc=dist[i/2]+d*(dist[i/2+1]-dist[i/2]);
      }
    }
    return { miss:sqrt(best), arc };
  }
  return { length,duration,city,line,distance,timeAt,opening,xy,nearest };
}

// Only geometry that the rail renderer actually drew is eligible. Interpolate
// its two rail heads, including over bridge approaches and terrain tile seams.
function profile(tracks,px,pz) {
  const index=new Map(), cells=[];
  const key=(x,z)=>floor(x/20)*65536+floor(z/20);
  for(const row of tracks) for(let i=1;i<row.length;i++) {
    const [x,z,y]=row[i-1], [a,b,h]=row[i], dx=a-x,dz=b-z,d=dx*dx+dz*dz;
    if (d<.0001 || (x-px)**2+(z-pz)**2>930**2) continue;
    const seg={x,z,y:y+.47,dx,dz,dy:h-y,d};
    cells.push(seg);
    for(let u=floor((min(x,a)-1.65)/20);u<=floor((max(x,a)+1.65)/20);u++)
      for(let v=floor((min(z,b)-1.65)/20);v<=floor((max(z,b)+1.65)/20);v++){
        const k=u*65536+v;
        if(!index.has(k))index.set(k,[]);
        index.get(k).push(seg);
      }
  }
  function top(x,z,clearance=.93,contact) {
    let value,e=clearance*clearance;
    const segs=index.get(key(x,z));
    if(segs)for(const a of segs) {
      const u=x-a.x,v=z-a.z,t=clamp((u*a.dx+v*a.dz)/a.d,1);
      const err=(u-a.dx*t)**2+(v-a.dz*t)**2;
      if(err<e){
        e=err;value=a.y+t*a.dy;
        // Track tiles simplify the mapped line by up to 30 cm. Seat
        // the bogie on the same chord without changing service time.
        if(contact){contact[0]=a.x+t*a.dx;contact[1]=a.z+t*a.dz;}
      }
    }
    return value;
  }
  return {top,cells};
}

// Catenary, arms and isolated messenger supports share one draw. Sections
// belong to the visible piece of track, so leaving the city removes them too.
function wires(T,tracks,top,px,pz) {
  const boxes=[],white=0xbcc5c3,dark=0x404a47;
  const beam=(a,b,w,c)=>boxes.push([a,b,w,c]);
  const base=q=>[q[0],q[2]+.47,q[1]];
  const high=([x,y,z],h=5.39)=>[x,y+h,z];
  for(const row of tracks) {
    let step=0,prev;
    for(let i=1;i<row.length;i++){
      const p=base(row[i-1]),q=base(row[i]);
      const dx=q[0]-p[0],dz=q[2]-p[2],d=hypot(dx,dz);
      if(d<.01 || (p[0]-px)**2+(p[2]-pz)**2>790**2){prev=null;continue;}
      const near=(p[0]-px)**2+(p[2]-pz)**2<235**2;
      beam(high(p),high(q),near?.034:.052,dark);
      if(near) {
        beam(high(p,6.04),high(q,6.04),.028,dark);
        if(i%3===1)beam(high(p),high(p,6.04),.025,dark);
      }
      step+=d;
      if(prev && step<34)continue;
      prev=p;step=0;
      const x=p[0]-2.48*dz/d,z=p[2]+2.48*dx/d;
      if(top(x,z,1.6)!=null)continue;
      const foot=[x,p[1]-.78,z],mast=[x,p[1]+6.6,z];
      beam(foot,mast,.126,0x707d79);
      beam(foot,[x,p[1]+.83,z],.21,white);
      beam([x,p[1]+5.56,z],high(p,5.56),.079,dark);
      beam(mast,high(p,5.56),.047,dark);
      beam(high(p,5.39),high(p,5.61),.12,white);
    }
  }
  if (!boxes.length) return;
  const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshLambertMaterial(),boxes.length);
  const dir=new T.Vector3(),o=new T.Object3D(),col=new T.Color(),up=new T.Vector3(0,1,0);
  boxes.forEach(([[a,h,b],[x,y,z],w,c],i)=>{
    dir.set(x-a,y-h,z-b);
    o.position.set((a+x)*.5,(h+y)*.5,(b+z)*.5);
    o.scale.set(w,dir.length()+.016,w);o.quaternion.setFromUnitVectors(up,dir.normalize());
    o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,col.setHex(c));
  });
  m.name='KP tram overhead'; m.computeBoundingSphere();
  return m;
}

export function paint(T,number,lamp) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');
  const fill=(x,y,w,h,col)=>{ c.fillStyle=col;c.fillRect(x,y,w,h); };
  fill(0,0,512,512,lamp?'#000':'#fff');
  for(let i=1;i<=3;i++) {
    const x=128*i;
    fill(x,0,128,128,lamp?'#795d37':['','#384b56','#3c535b','#2c4449'][i]);
    fill(x,0,128,14,lamp?'#ecd4a1':'#536a77');
    fill(x,86,128,42,lamp?'#261d16':'#2a383b');
    fill(x+15,34,4,71,lamp?'#362819':'#89908a');
    // Depth behind the fixed handrail and high window vent.
    for(let j=0;j<i;j++){
      const a=x+35+j*34,b=58+(j+i)%2*11;
      const coat=lamp?'#1f1b12':['#20323b','#474338','#1e2c31','#252d33'][i+j-1]||'#303738';
      const hair=lamp?'#130f09':'#182026';
      c.fillStyle=coat;c.beginPath();c.roundRect(a-15,b+12,30,42,9);c.fill();
      c.fillStyle=lamp?'#423327':'#766356';
      c.beginPath();c.ellipse(a,b,8,12,0,0,Math.PI*2);c.fill();
      c.fillStyle=hair;c.beginPath();c.ellipse(a-2,b-4,9,10,-.3,0,Math.PI*2);c.fill();
      fill(a-11,b-4,8,i===3&&j===1?21:10,hair);
    }
    if(!lamp){
      fill(x,29,128,28,'#a4b7b934');
      c.fillStyle='#c7dbea1e';c.beginPath();c.moveTo(x+52,0);c.lineTo(x+117,0);
      c.lineTo(x+58,128);c.lineTo(x+3,128);c.fill();
    }
    // The narrow vent is set into the pane. Keep it in its own lighting
    // pass, so the transom never glows and the far car keeps the same grid.
    fill(x,41,128,6,lamp?'#000':'#17242c');
    fill(x,41,128,2,lamp?'#000':'#aeb5b2');
    fill(x+39,0,3,42,lamp?'#000':'#161d1f');
  }
  fill(0,128,128,128,'#242623');
  c.save();c.translate(64,193);c.scale(.7,2.7);
  c.font='bold 36px sans-serif';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle='#ffd698';c.fillText(number?String(number):'전차',0,0);c.restore();
  fill(128,128,128,128,lamp?'#fff3bd':'#fffbdd');
  fill(256,128,128,128,'#ed4230');
  // Each cell is 128 px. Make the splits and handles part of the same
  // map as the glass so the doors remain in place in the distant model.
  const round=(x,y,w,h,r,col)=>{
    c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  };
  const black=lamp?'#000':'#1d2728', cream=lamp?'#000':'#f5f1e6';
  const line=lamp?'#000':'#737a75',inside=lamp?'#5c482a':'#23363f';
  const body=lamp?'#000':'#c93032';
  const text=(msg,x,y,w,h,col)=>{
    c.save();c.translate(x,y);
    c.font='bold 52px sans-serif';c.textAlign='center';c.textBaseline='middle';
    c.scale(w/142,h/38);c.fillStyle=col;c.fillText(msg,0,1.5);c.restore();
  };
  // Three leaves at the cab and four at the full width doors.
  for(const n of [3,4]){
    const x=128*(n-3),w=120/n;
    fill(x,256,128,128,black);
    for(let j=0;j<n;j++){
      const u=x+4+j*w;
      fill(u,258,w-1,124,cream);
      for(const y of [262,320]){
        round(u+4,y,w-9,y===262?54:42,6,black);
        round(u+6,y+2,w-13,y===262?50:38,4,y===262?inside:black);
      }
      fill(u+7,289,w-15,3,line);
      fill(u+7,264,2,49,line);
      if(j===0)fill(u+1,312,3,13,black);
    }
  }
  // Black glazed pairs and the contrasting fleet number below them.
  fill(384,128,128,128,black);
  for(const x of [388,451]){
    fill(x,131,57,79,lamp?'#000':'#22313c');
    round(x+4,134,49,39,4,inside);
    fill(x+4,141,48,6,lamp?'#493d29':'#455866');
    fill(x+4,174,49,2,line);
    fill(x+4,184,49,17,lamp?'#160f0d':'#1a232b');
    fill(x,205,57,6,lamp?'#000':'#891f30');
  }
  fill(384,216,128,40,cream);
  if(!lamp)text('10'+String(3+(Number(number)||0)).padStart(2,'0'),448,236,94,18,'#812731');
  // Cab glass, a driver and two rails, behind separate wipers.
  fill(384,256,128,128,lamp?'#312612':'#385563');
  fill(384,256,128,21,black);
  fill(384,363,128,21,black);
  fill(464,297,3,74,line);
  round(408,313,17,24,8,black);
  round(400,335,34,30,9,black);
  fill(384,308,128,8,lamp?'#342815':'#9fb4b634');
  fill(384,346,128,2,line);
  // A fleet number in the observed 10xx series, illustrative per route.
  fill(0,384,128,128,body);
  if(!lamp)text('10'+String(13+(Number(number)||0)*7),64,448,94,70,'#fff2de');
  fill(256,384,128,128,lamp?'#000':'#b8242b');
  if(!lamp)text('11'+String(61+(Number(number)||0)*4),320,448,98,75,'#fff2de');
  fill(128,384,128,128,cream);
  for(let y=397;y<493;y+=12)fill(138,y,108,6,line);
  // Hub, recessed axle head and rim bolts. Cell 15 is the vestibule.
  fill(256,256,128,128,'#000');
  if(!lamp){
    for(const [r,col] of [[65,'#202529'],[48,'#495256'],[38,'#283133'],[20,'#8f918c'],[13,'#767875']])
      round(320-r,320-r,2*r,2*r,r,col);
    for(let j=0;j<6;j++){
      const t=j*Math.PI/3;
      round(317+Math.cos(t)*28,317+Math.sin(t)*28,6,6,3,'#a5aba8');
    }
  }
  fill(384,384,128,128,lamp?'#624925':'#2b3534');
  fill(395,391,106,12,lamp?'#fff1a7':'#adac92');
  fill(388,408,120,42,lamp?'#8c6740':'#425c63');
  fill(384,456,128,56,lamp?'#211b10':'#212524');
  for(const x of [399,491]){
    fill(x,392,4,120,lamp?'#b87f25':'#d6a547');
    fill(x,468,15,34,lamp?'#383027':'#814e32');
  }
  // Four patches unused by both unnumbered lines. Wonsan keeps
  // the same short cream car. A through visit needs no new textures.
  if(number===0){
    const light=lamp?'#917246':'#476373',stripe=lamp?'#000':'#197d75';
    fill(384,128,128,128,black);
    round(388,132,120,120,12,light);
    // Pleated valance and a low blue instrument shelf.
    for(let i=0;i<16;i++){
      fill(391+i*7.2,133,3.4,19+i%3,lamp?'#392919':'#91a9b7');
      fill(391+i*7.2,134,1.6,18+i%3,lamp?'#54432e':'#bacece');
    }
    fill(465,152,4,89,black);fill(395,152,7,65,lamp?'#16120d':'#263b44');
    fill(398,154,102,10,lamp?'#31241b':'#4c3445');
    round(420,189,17,23,7,black);
    round(406,208,46,29,12,black);
    fill(390,224,115,23,lamp?'#243022':'#176380');
    fill(407,224,91,2,lamp?'#948d59':'#5899ae');
    fill(397,169,4,47,lamp?'#544a2d':'#cfdcd95e');
    // White fleet numerals above the wing badge.
    fill(0,256,128,128,stripe);
    if(!lamp)text('1115',64,320,97,48,'#f7f5eb');
    fill(0,384,128,128,inside);
    fill(1,385,126,8,line);
    for(let s=0;s<3;s++){
      const x=8+s*39;
      for(let i=0;i<5;i++){
        const dx=i*7;
        fill(x+dx,392,3,20+i%2*9,lamp?'#382d19':'#aeafb2');
        fill(x+dx,399,2,31-dx*.5,lamp?'#282619':'#919398');
      }
      fill(x+8,422,2,57,black);
    }
    fill(6,454,116,4,black);fill(6,455,116,1,line);
    fill(0,491,128,18,lamp?'#16120d':'#263b44');
    fill(128,384,128,128,lamp?'#473720':'#314651');
    fill(132,391,120,11,lamp?'#ffdfa2':'#b6c2bf');
    fill(128,418,128,35,lamp?'#896238':'#53686c');
    fill(128,455,128,57,lamp?'#211b10':'#202b30');
    for(const u of [149,232]){
      fill(u,415,3,75,lamp?'#856236':'#c6a147');
      fill(u,486,14,20,line);
    }
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  return texture;
}

// Deform the small, contiguous set of door vertices. Keep the common
// geometry immutable because another tram may be moving at the same time.
function fold(source,copy,ranges,amount){
  const pos=source.attributes.position, normal=source.attributes.normal;
  const to=copy.attributes.position, n=copy.attributes.normal;
  const s=Math.sin(amount*1.43), c=Math.cos(amount*1.43);
  for(let i=0;i<ranges.length;i++){
    const start=ranges[i].start, end=ranges[i+1]?.start??pos.count;
    if(end-start===12){
      // Sliding doors first unlock outwards and then clear the jambs.
      const width=(pos.getX(end-2)-pos.getX(start))*.48;
      const gap=width*clamp((amount-.12)/.88,1);
      for(let k=start;k<end;k++){
        to.setX(k,pos.getX(k)+(k<start+6?-gap:gap));
        to.setZ(k,pos.getZ(k)+.086*clamp(amount/.12,1));
      }
      continue;
    }
    for(let j=start;j<end;j+=6){
      const index=(j-start)/6, right=index>=2;
      const fixed=pos.getX(right?end-2:start);
      const flip=index%2===1 || right&&end-start===18;
      const base=pos.getX(flip?j+1:j);
      const inner=pos.getX(start+7), leaves=right?(end-start)/6-2:2;
      const width=Math.abs(fixed-inner)/leaves;
      for(let k=j;k<j+6;k++){
        const x=pos.getX(k);
        to.setX(k,fixed+(x-fixed)*c);
        to.setZ(k,pos.getZ(k)-(x===base?0:width*s));
        n.setX(k,(flip?-1:1)*normal.getZ(k)*s);
        n.setZ(k,normal.getZ(k)*c);
      }
    }
  }
  for(const a of [to,n]){
    const first=ranges[0].start;
    a.clearUpdateRanges();a.addUpdateRange(first*3,(pos.count-first)*3);
    a.needsUpdate=true;
  }
}

export function streetcars({ T,scene,lines,cars,decode }) {
  const { directory,geo }=decode(T,cars);
  const routes=lines.map(service), geometries=new Map(), materials=new Map();
  const group=new T.Group(), pool=[];
  group.name='KP streetcars'; scene.add(group);
  let active=[],used=0,folding=0,wire,top,last,elapsed=0;
  function rebuild(tracks,px,pz) {
    if(wire) {
      group.remove(wire);wire.geometry.dispose();wire.material.dispose();wire.dispose();wire=null;
    }
    for(const m of pool)m.visible=false;
    if(folding||doors.has(0)){
      const line=routes.find(r=>r.city==='청진시');
      if(!tracks.length||!line||line.nearest(px,pz).miss>910){
        for(let i=0;doors.has(i);i++){
          const {source,copy}=doors.get(i);
          for(const mesh of pool)if(mesh.geometry===copy)mesh.geometry=source;
          copy.dispose();
          doors.delete(i);
        }
        folding=0;
      }
    }
    active=[];
    if(!tracks.length) {top=null;return;}
    const sheet=profile(tracks,px,pz);
    if(!sheet.cells.length){top=null;return;}
    top=sheet.top;
    wire=wires(T,tracks,top,px,pz);
    if(wire)group.add(wire);
    for(const route of routes){
      const { arc,miss }=route.nearest(px,pz);
      if(miss>910)continue;
      // A continuous phase per corridor, including when a terrain tile
      // refreshes. Phase is set once at first arrival, never on every rebuild.
      route.phase??=route.timeAt(arc-4)-elapsed;
      route.count=Math.max(2,Math.round(route.length/1880));
      active.push(route);
    }
  }
  // A slot is reusable. Allocate its private copy only on the first
  // near stop. Do not touch the buffers again while fully open.
  const doors=new Map(), reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  function atStop(slot,geometry,parts,amount){
    if(!amount||!parts?.length)return geometry;
    let own=doors.get(slot);
    if(own?.source!==geometry){
      own?.copy.dispose();
      own={source:geometry,copy:geometry.clone(),last:-1};
      doors.set(slot,own);
    }
    if(own.last!==amount){
      fold(geometry,own.copy,parts,amount);
      own.last=amount;
    }
    return own.copy;
  }
  function draw(route,key,level,pose,amount){
    const [x,y,z,dx,dy,dz,d,n]=pose;
    const p=directory.get(key);
    if(!p[level])level='near';
    const g=key+level;
    if(!geometries.has(g))geometries.set(g,geo(p[level]));
    const geometry=geometries.get(g);
    if(!materials.has(route.line))materials.set(route.line,new T.MeshLambertMaterial({
      vertexColors:true,side:T.DoubleSide,map:paint(T,route.line,false),emissive:0xfff3dc,
      emissiveMap:paint(T,route.line,true),emissiveIntensity:.28
    }));
    const material=materials.get(route.line);
    let m=pool[used];
    if(!m) {
      m=new T.Mesh(geometry,material);
      group.add(m);pool.push(m);
    }
    used++;m.visible=true;m.castShadow=level!=='far';m.receiveShadow=true;
    m.name=route.city+' 전차 '+(route.line||'');
    // On the loop the same single car changes draw slot as other
    // cars enter range. Pool only simultaneous open cars by number.
    const slot=key==='green'&&amount?folding++:m;
    m.geometry=atStop(slot,geometry,level==='fine'?p.fineMotion:p.motion,amount);m.material=material;
    m.position.set(x,y,z);
    m.rotation.set(0,-Math.atan2(dz,dx),Math.atan2(dy,d),'YXZ');
    m.scale.x=hypot(d,dy)/n;
  }
  // The two bogies carry each short car. On the articulated set the
  // inner bogies sit under the hinges. Sample the same point on both
  // sides of a joint, then extend the cab beyond its outer bogie.
  const high=['nose','middle','rear'],low=['swiftNose','swiftLink','swiftRear'];
  const current=directory.has('swiftLink');
  const short=[-3.98,3.98];
  const pivots={
    nose:[-5.05,1.48],middle:[-5.05,5.05],rear:[-1.48,5.05],
    swiftNose:[-4.98,1.36],swiftLink:[-3.13,3.13],swiftRear:[-1.36,4.98],
  };
  function pose(route,arc,key) {
    const [lo,hi]=pivots[key]??short, n=hi-lo;
    const back=route.xy(arc+lo), front=route.xy(arc+hi);
    const h=top(back[0],back[1],.93,back), t=top(front[0],front[1],.93,front);
    const [x,z]=back,[a,b]=front;
    if(h==null||t==null||Math.abs(t-h)>n*.185)return;
    const dx=a-x, dy=t-h, dz=b-z, d=hypot(dx,dz);
    if(d<n*.5)return;
    const k=-lo/n;
    return [x+dx*k,h+dy*k,z+dz*k,dx,dy,dz,d,n];
  }
  function frame(now,pos,skyHour) {
    const dt=last==null ? 0 : clamp((now-last)*.001,.18);
    last=now;elapsed+=dt;
    if(!active.length)return;
    used=folding=0;
    const hour=globalThis.__game?.clockH?.() ?? 12;
    const night=Math.abs((skyHour??hour)-12)>6;
    for(const material of materials.values())material.emissiveIntensity=night?.9:.26;
    // Two lines share part of their track. Avoid rendering a following
    // vehicle over another consist if their estimated phases coincide.
    const shown=[];
    for (const r of active)for(let i=0;i<r.count;i++) {
      if ((hour<5 || hour>23) && i%3) continue;
      const t=r.phase+elapsed+i*r.duration/r.count, arc=r.distance(t);
      const [x,z]=r.xy(arc),dist=(x-pos.x)**2+(z-pos.z)**2;
      if(dist>550**2 || shown.some(q=>(x-q[0])**2+(z-q[1])**2<33**2))continue;
      const green=r.city==='청진시';
      const type=(i+r.line)%3,car=green||type===0;
      const sleek=current&&type===2&&r.city==='평양시';
      const keys=car?[green?'green':'cream']:sleek?low:high;
      const step=car?13.9:sleek?8.11:current?10.1:8.84;
      const list=keys.map((key,j)=>pose(r,arc-j*step,key));
      if(list.some(v=>!v))continue;
      shown.push([x,z]);
      // The Sabong stops are outside the two tracks. Use the right
      // side shown on the single car, also away from the terminal.
      const near=dist<185**2, moving=near&&(green||r.city==='평양시')&&!reduced?.matches;
      const amount=moving?r.opening(t):0;
      const level=!near?'far':dist<45**2?'fine':'near';
      keys.forEach((name,j)=>draw(r,name,level,list[j],amount));
    }
    for(let i=used;i<pool.length;i++)pool[i].visible=false;
  }
  function dispose() {
    rebuild([]);
    scene.remove(group);
    for(const {copy} of doors.values())copy.dispose();
    doors.clear();
    for(const g of geometries.values())g.dispose();
    for(const m of materials.values()){
      m.map.dispose();
      m.emissiveMap.dispose();
      m.dispose();
    }
  }
  return { rebuild,frame,dispose };
}
