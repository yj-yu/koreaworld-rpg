// Enamel, blinds, etched glass and night lamps. The map and light mask
// share the same sixteen UV patches as the baked cars. No photo textures.
export function trainPaint(T,night) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=512;
  const c=canvas.getContext('2d');
  c.fillStyle=night?'#000':'#fff';
  c.fillRect(0,0,512,512);
  const tile=k=>c.setTransform(1,0,0,1,128*(k%4),128*(k>>2));
  function rect(x,y,w,h,t,r=0){
    c.fillStyle=t;
    if(!r)c.fillRect(x,y,w,h);
    else{c.beginPath();c.roundRect(x,y,w,h,r);c.fill();}
  }
  function circle(x,y,r,col){
    c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function label(text,size,x,y,w,t){
    c.fillStyle=t;c.font='bold '+size+'px sans-serif';
    c.textAlign='center';c.textBaseline='middle';
    c.fillText(text,x,y,w);
  }
  const black=night?'#000':'#1b262a',rim=night?'#000':'#c1c6c4';
  const blue=night?'#000':'#92b8ce',green=night?'#000':'#335742';
  for(const k of [1,4,8,9,10]){
    tile(k);
    const passenger=k>=8;
    rect(0,0,128,128,passenger?green:k===4?(night?'#000':'#fff'):blue);
    rect(1,1,126,126,black,14);
    rect(3,3,122,122,rim,13);
    rect(7,7,114,114,black,10);
    const col=night?(passenger?k===8?'#493a27':'#c49965':'#251d13'):passenger?'#415457':'#293b47';
    rect(10,10,108,108,col,8);
    if(passenger){
      const gap=k===8?84:k===9?24:60;
      for(const s of [-1,1]){
        const x=s===1?118-gap:10;
        for(let j=0;j<gap;j++){
          const tone=Math.round(141+19*Math.cos(j*.68+s)+6*Math.sin(j*1.6));
          const r=night?tone-59:tone;
          rect(x+j,11,1,104,'rgb('+r+','+(r-5)+','+(r-20)+')');
        }
      }
      if(k===10){
        rect(47,71,23,25,black,9);
        rect(37,93,45,25,black,8);
      }
      rect(9,41,110,5,rim);
    }else{
      rect(10,75,108,12,black);
      rect(9,92,110,23,black);
      if(k===1)for(let x=12;x<=108;x+=8)rect(x,10,8,8,night?'#120e06':'#917755',3);
    }
    if(!night){
      rect(11,21,105,6,'#accad62e');
      rect(12,29,102,2,'#bbd5df3e');
      rect(16,13,8,99,'#c2d7df22');
    }
  }
  for(const k of [2,15]){
    tile(k);const red=k===15;
    rect(0,0,128,128,black);circle(64,64,62,rim);
    circle(64,64,55,black);
    circle(64,64,50,red?'#ad341c':night?'#ffdfa4':'#d6cbb6');
    circle(64,62,36,red?'#f15335':'#fff0bf');
    circle(51,43,11,'#fff3de');
  }
  for(const k of [12,13]){
    tile(k);const cab=k===12;
    rect(0,0,128,128,black);
    rect(4,2,120,124,cab?blue:green);
    if(cab){
      rect(4,75,120,51,night?'#000':'#375651');rect(4,72,120,3,rim);
    }
    rect(20,9,88,55,rim,11);rect(23,10,82,53,black,10);
    rect(29,13,70,47,night?cab?'#241f10':'#685032':'#34484e',7);
    rect(13,66,20,3,rim);rect(12,66,5,6,rim);
    rect(10,119,108,3,black);
  }
  if(!night){
    tile(3);rect(0,0,128,128,'#752920');rect(3,7,122,114,'#e2b564');
    rect(5,12,118,104,'#a63222');
    c.save();c.scale(1,3.36);label('붉은기5048',26,64,19,108,'#f9dc89');c.restore();
    tile(5);rect(0,0,128,128,'#3f494c');
    for(let j=0;j<6;j++){
      rect(3,4+j*21,122,12,'#1f2529');rect(5,16+j*21,118,4,'#616b6d');
    }
    tile(6);rect(0,0,128,128,'#92b8ce');circle(64,64,62,'#712f29');
    circle(64,64,55,'#c79d4a');circle(64,64,47,'#c0cbc9');
    rect(27,67,74,21,'#94adac');rect(32,71,64,6,'#687e7d');
    for(let i=0;i<7;i++)rect(41+7*i,62,4,34,'#b79857');
    rect(35,94,58,9,'#952d23',4);
    c.beginPath();
    for(let j=0;j<10;j++){
      const a=Math.PI*(j/5-.5),r=j%2?9:19;
      c.lineTo(64+r*Math.cos(a),36+r*Math.sin(a));
    }
    c.fill();
    tile(7);rect(0,0,128,128,'#1b2124');circle(64,64,63,'#696b69');
    circle(64,64,58,'#24292c');circle(64,64,46,'#31393e');
    for(let j=0;j<8;j++)circle(64+34*Math.cos(.7854*j),64+34*Math.sin(.7854*j),5,'#13191d');
    circle(64,64,18,'#565b5b');circle(64,64,12,'#292e32');
    tile(11);rect(0,0,128,128,'#776647');rect(3,8,122,112,'#e2dabf');
    c.save();c.scale(1,4.3);label('6014',24,64,15,102,'#6b342c');c.restore();
    tile(14);rect(0,0,128,128,'#554d47');rect(6,18,116,99,'#352f29',4);
    rect(10,22,108,89,'#524d45',4);
    for(const y of [25,64,103]){
      rect(12,y,104,9,'#373531');rect(12,y-2,104,6,'#60564b');
    }
    for(let k=0;k<82;k++)rect(11+(k*43)%91,9+(k*37)%110,6+k%10,2,'#37291942');
    for(const x of [22,103])for(const y of [27,66,105])circle(x,y,2,'#201e1d');
  }
  const t=new T.CanvasTexture(canvas);
  t.colorSpace=T.SRGBColorSpace;
  if(!night)t.anisotropy=4;
  return t;
}

// One local consist at a time. Distances are metres along the rendered
// rail, including the short joins at cell boundaries. Timing is estimated.
const {hypot,min,max,abs,atan2,sqrt}=Math;
const dwellTime=32, decel=.66, visible=565, fineRange=45;
function project(r,x,z){
  let d2=Infinity,s=0;
  for(let i=0;i+1<r.pts.length;i++){
    const a=r.pts[i],b=r.pts[i+1],u=b[0]-a[0],v=b[1]-a[1];
    const t=max(0,min(1,((x-a[0])*u+(z-a[1])*v)/(u*u+v*v||1)));
    const miss=(a[0]+u*t-x)**2+(a[1]+v*t-z)**2;
    if(miss<d2){d2=miss;s=r.D[i]+t*(r.D[i+1]-r.D[i]);}
  }
  return {s,d:sqrt(d2)};
}
function point(r,s){
  let i=0,j=r.pts.length-1;
  while(j-i>1){const k=(i+j)>>1;if(r.D[k]<=s)i=k;else j=k;}
  const a=r.pts[i],b=r.pts[j],t=(s-r.D[i])/(r.D[j]-r.D[i]||1);
  return [a[0]+t*(b[0]-a[0]),a[2]+t*(b[2]-a[2])+.47,a[1]+t*(b[1]-a[1])];
}
const along=(t,u)=>t.dir===1?u:t.r.L-u;
const carTypes={
  electric:[18.86,5.18,'six',1.87],
  coach:[23.1,7.54,'four',1.27],
  gondola:[13.58,4.19,'short',.89]
};
function consist(passenger){
  const cars=[];let len=0;
  for(let i=0;i<=(passenger?4:6);i++){
    const key=!i?'electric':passenger?'coach':'gondola';
    const [l,pivot,truck,axle]=carTypes[key];
    cars.push({key,pivot,truck,axle,offset:len+l/2,full:key==='gondola'&&i%3!==1});
    len+=l+.04;
  }
  return {cars,len:len-.04,vmax:passenger?17:13,passenger};
}
const passenger=consist(true),freight=consist(false);

// Project surveyed stops onto these same tracks. Do not stop at a
// platform on the parallel track, on a siding or just outside a loaded tile.
function corridor(r,stops,x,z){
  const nearest=project(r,x,z);
  if(nearest.d>720)return null;
  let stop=null;
  for(const [a,b] of stops){
    const d=hypot(x-a*.1,z-b*.1);
    if(d>680||d>=(stop?.d??Infinity))continue;
    const hit=project(r,a*.1,b*.1);
    if(hit.d<.4 && min(hit.s,r.L-hit.s)>passenger.len*.5+8)stop={s:hit.s,d};
  }
  return {r,nearest,stop,score:stop?stop.d*.2-200:nearest.d};
}
function spawn(c,previous) {
  const {r,nearest,stop}=c;
  const dir=previous?-previous.dir:r.pts.at(-1)[1]<r.pts[0][1]?1:-1;
  const type=(previous? !previous.passenger : !!stop)?passenger:freight;
  const t={...type,r,dir,u:0,v:type.vmax,dwell:0,halt:null};
  if(type.passenger&&stop)t.halt=along(t,stop.s)+type.len/2;
  if(!previous&&stop&&stop.d<350){
    t.u=t.halt;t.halt=null;t.dwell=dwellTime;t.v=0;
  }else{
    const center=along(t,nearest.s);
    t.u=max(0,min(center-(previous?visible:170),t.halt==null?Infinity:t.halt-150));
    if(t.halt!=null)t.v=min(t.v,sqrt(2*decel*(t.halt-t.u)));
  }
  return t;
}
// Match a consist after changes to ground samples, tile order or detail
// level. Re-project a vehicle near the middle, preserving travel direction.
function carry(previous,c){
  if(!previous)return null;
  const u=previous.u-previous.len*.5;
  if(u<2||u>previous.r.L-2)return null;
  const p=point(previous.r,along(previous,u)),q=point(previous.r,along(previous,u+1));
  const a=project(c.r,p[0],p[2]),b=project(c.r,q[0],q[2]);
  if(max(a.d,b.d)>.4 || abs(a.s-b.s)<.8)return null;
  const t={...previous,r:c.r,dir:b.s>a.s?1:-1};
  t.u=along(t,a.s)+t.len/2;
  if(t.halt!=null)t.halt=c.stop?along(t,c.stop.s)+t.len/2:null;
  if(t.halt!=null&&t.halt<t.u)t.halt=null;
  return t;
}
function advance(t,dt){
  if(t.dwell>0){t.dwell=max(0,t.dwell-dt);return;}
  const left=t.halt==null?Infinity:t.halt-t.u;
  const v=min(t.vmax,t.v+dt*.51,sqrt(max(0,2*decel*left)));
  t.u+=.5*(v+t.v)*dt;t.v=v;
  if(t.halt!=null&&t.u>=t.halt-.002){
    t.u=t.halt;t.halt=null;t.dwell=dwellTime;t.v=0;
  }
}

// Use independent swivelling bogies. A chord across the entire coach
// places the wheels inside the curve. Each truck follows its own axles.
export function railFleet({T,scene,decode,service,cars}) {
  const yard=new T.Group(),batches=new Map(),trains=[];
  const frame=new T.Object3D();
  yard.name='KP regional trains';
  scene.add(yard);
  let archive,paint,choice,dead=false;
  const api={runs:[],trains,rebuild,tick,hide,reset,dispose};
  function batch(key,level){
    archive??=decode(T,cars);
    const p=archive.directory.get(key);
    if(!p[level])level='near';
    const name=key+' '+level;
    if(batches.has(name))return batches.get(name);
    const g=archive.geo(p[level]);
    paint??=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,
      map:trainPaint(T,false),emissive:0xfff3dc,emissiveMap:trainPaint(T,true)});
    const mesh=new T.InstancedMesh(g,paint,12);
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.count=0;mesh.name=name;mesh.frustumCulled=false;
    mesh.castShadow=level!=='far';mesh.receiveShadow=true;
    yard.add(mesh);batches.set(name,mesh);
    return mesh;
  }
  function place(key,level,b,f,span){
    const mesh=batch(key,level);
    const dx=f[0]-b[0],dy=f[1]-b[1],dz=f[2]-b[2],d=hypot(dx,dz);
    frame.position.set((f[0]+b[0])/2,(f[1]+b[1])/2,(f[2]+b[2])/2);
    frame.rotation.set(0,-atan2(dz,dx),atan2(dy,d),'YXZ');
    frame.scale.x=hypot(d,dy)/span;
    frame.updateMatrix();
    mesh.setMatrixAt(mesh.count++,frame.matrix);
  }
  function hide(){yard.visible=false;}
  function reset(){hide();trains.length=0;}
  function rebuild(sections,join,x,z){
    if(dead)return null;
    const legs=[];
    for(const [p,S] of sections){
      if(service.masks[p.tile]?.[p.slot]!=='1')continue;
      legs.push(S.map(q=>[q[0],q[1],q[2]]));
    }
    const next=join(legs).map(r=>corridor(r,service.stops,x,z)).filter(Boolean)
      .sort((a,b)=>a.score-b.score);
    choice=next[0];
    api.runs=choice?[choice.r]:[];
    if(!choice)reset();
    else trains[0]=carry(trains[0],choice)||spawn(choice);
    return api;
  }
  function tick(dt,x,z){
    if(dead||!choice)return;
    const g=globalThis.__game,limit=g?.mobile?.lowSpecActive?75:155;
    let t=trains[0]??=spawn(choice);
    advance(t,dt);
    const center=along(t,choice.nearest.s);
    if(t.u-t.len>min(t.r.L,center+visible+80))t=trains[0]=spawn(choice,t);
    for(const m of batches.values())m.count=0;
    const at=u=>point(t.r,along(t,u));
    for(const c of t.cars){
      const u=t.u-c.offset;
      if(u<c.pivot || u>t.r.L-c.pivot)continue;
      const b=at(u-c.pivot),f=at(u+c.pivot);
      const d=hypot((b[0]+f[0])*.5-x,(b[2]+f[2])*.5-z);
      if(d>visible)continue;
      const level=d>=limit?'far':d<fineRange?'fine':'near';
      place(c.key,level,b,f,2*c.pivot);
      if(c.full)place('load',level,b,f,2*c.pivot);
      for(const v of [u-c.pivot,u+c.pivot])place(c.truck,level,at(v-c.axle),at(v+c.axle),2*c.axle);
    }
    const tod=g?.env?.tod;
    if(paint)paint.emissiveIntensity=tod==='night'?.98:tod==='sunset'?.55:.17;
    for(const m of batches.values()){
      m.visible=m.count>0;
      if(m.visible)m.instanceMatrix.needsUpdate=true;
    }
    yard.visible=true;
  }
  function dispose(){
    if(dead)return;
    dead=true;reset();choice=null;api.runs=[];
    for(const m of batches.values()){m.geometry.dispose();m.dispose();}
    paint?.map.dispose();paint?.emissiveMap.dispose();paint?.dispose();
    batches.clear();yard.removeFromParent();yard.clear();
  }
  return api;
}
