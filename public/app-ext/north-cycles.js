// Anonymous ambient traffic on mapped paths or a local square. No trip or person is
// added to the population simulation. Distances are in world metres.
import {roadster,rim,axle} from './north-utility-bike.js';
import {bikeMaterial,detailed,zoomed,FIT} from '../traffic-ext/bicycle.js';
import {fitCyclist,CLOSE,NEAR} from '../traffic-ext/cycle-rider.js';
import {loadPerson,releaseCitizen} from '../npc/citizen-double.js';
const {abs,atan2,min,max,hypot,floor}=Math;
const clamp=(x,a,b)=>max(a,min(x,b));
// Plain jackets in muted colours, mild and cold weather (estimated). Two of the four riders wear a cap.
const COAT=[['#39475a','#9da8ac','#737569','#e2e3dc'],['#283246','#522d37','#383c40','#302e34']];
const TROUSERS=['#24272e','#313544','#353a3c','#383339'],CAP=['#343842',null,'#6c6758',null];

// One bicycle with its rider: a group that holds the version of the bicycle for this distance (models are shared, wheel and crank
// angles are its own) and one of the game's citizens on the saddle. `shape(style,level)` returns the shared model.
function pair(T,shape,style,cold,id) {
  const o=new T.Group(),turn={value:[0,0]},material=bikeMaterial(T,'north',turn),meshes={},person={o:new T.Group()};
  material.alphaHash=true;material.roughness=.6;
  o.name='KP cyclist';person.o.name='rider';o.add(person.o);
  const people=globalThis.__game?.avatar?.makeDouble||globalThis.__game?.ensureAvatar;
  let pose,skins=[],faded=1;
  const name='kp-cyclist-'+id;
  if(people)loadPerson(person,look=>{
    const seed=look.hashOf(name),profile=look.archAvatar({uuid:name,age:21+seed%42},style%2?'kr-office-f':'kr-office-m',{ht:(seed>>>10)%3-1});
    delete profile.trim;Object.assign(profile.colors,{top:COAT[+cold][style],bottom:TROUSERS[style],shoes:'#202127'});
    if(style%2)profile.feet='f-casual-feet';
    if(CAP[style])profile.acc={...profile.acc,hat:['cap',CAP[style]]};
    return {profile};
  }).then(()=>{
    if(person.closed||!person.d)return;
    person.d.step?.(0);person.d.obj.position.set(0,0,0);
    person.d.obj.traverse(m=>{if(m.isMesh)skins.push({m,solid:m.material});});
    pose=fitCyclist(T,person.d.obj,FIT.north);pose?.(turn.value[1]);
  });
  // Citizens share their materials with the people on the street, so a fading rider wears copies.
  function fade(alpha) {
    material.opacity=alpha;
    if(alpha===faded&&alpha===1)return;
    faded=alpha;
    const copy=m=>Object.assign(m.clone(),{onBeforeCompile:m.onBeforeCompile,customProgramCacheKey:m.customProgramCacheKey,alphaHash:true});
    for(const s of skins){
      if(alpha<1&&!s.ghost)s.ghost=Array.isArray(s.solid)?s.solid.map(copy):copy(s.solid);
      s.m.material=alpha<1?s.ghost:s.solid;
      for(const m of alpha<1?[s.ghost].flat():[])m.opacity=alpha;
    }
  }
  return {
    o,style,cold,fade,
    // Nobody rolls along on an empty bicycle: the pair waits for its rider, unless bodies cannot load at all.
    get ready(){return !people||!!pose||!!person.failed;},
    show(level,shadow) {
      const mesh=meshes[level]??=new T.Mesh(shape(style,level),material);
      if(!mesh.parent){mesh.name=level;mesh.receiveShadow=true;o.add(mesh);}
      for(const k in meshes)meshes[k].visible=k===level;
      mesh.castShadow=shadow;
      for(const s of skins)s.m.castShadow=shadow;
    },
    // Two wheel revolutions per turn of the crank.
    roll(distance,legs) {
      turn.value[0]=distance/rim;
      if(!legs)return;
      turn.value[1]=distance/rim/FIT.north.ratio;
      pose?.(turn.value[1]);
    },
    dispose() {
      for(const s of skins)for(const m of [s.ghost??[]].flat())m.dispose();
      releaseCitizen(person);material.dispose();o.removeFromParent();
    }
  };
}

export function cyclePath([one,...line],id) {
  const points=[];
  let x=0,z=0,length=0;
  for(let i=0;i<line.length;i+=2){
    const dx=line[i]*.1,dz=line[i+1]*.1;
    if(i&&!dx&&!dz)continue;
    if(i)length+=hypot(dx,dz);
    x+=dx;z+=dz;
    points.push({x,z,s:length});
  }
  // Local binary search keeps even the longest riverside path inexpensive.
  function point(s) {
    let lo=0,hi=points.length-1;
    while(lo+1<hi){
      const i=(lo+hi)>>1;
      if(points[i].s<s)lo=i;else hi=i;
    }
    const a=points[lo],b=points[hi],t=clamp((s-a.s)/(b.s-a.s),0,1);
    return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};
  }
  function sample(s,dir) {
    const a=point(s-1.5*dir),b=point(s+1.5*dir),c=point(s);
    const l=hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;
    // In X east / Z south the right-hand side of a southbound bike is west.
    const offset=one?0:.51;
    return {x:(a.x+b.x+4*c.x)/6-dz*offset,z:(a.z+b.z+4*c.z)/6+dx*offset,dx,dz};
  }
  function nearest(px,pz) {
    let d2=Infinity,s=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],u=b.x-a.x,v=b.z-a.z;
      const t=clamp(((px-a.x)*u+(pz-a.z)*v)/(u*u+v*v),0,1);
      const q=(a.x+t*u-px)**2+(a.z+t*v-pz)**2;
      if(q<d2){d2=q;s=a.s+t*(b.s-a.s);}
    }
    return {d2,s};
  }
  return {length,one,id,nearest,sample};
}

// One transparent strip per nearby bicycle, batched even on devices
// without shadow maps. Wheel patches sit below the two points of contact.
function contacts(T,scene) {
  const w=.6,l=1.16,pixels=new Uint8Array(32*64*4).fill(255);
  for(let i=0;i<32*64;i++){
    const x=((i%32+.5)/16-1)*w,z=((floor(i/32)+.5)/32-1)*l;
    const body=max(0,1-(x/w)**2-(z/l)**2);
    const tyre=max(0,1-(x/.14)**2-((abs(z)-axle)/.30)**2);
    pixels[4*i+3]=40*body*body+121*tyre*tyre;
  }
  const map=new T.DataTexture(pixels,32,64);
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  const g=new T.BufferGeometry(),idx=[],uv=[];
  const point=new T.BufferAttribute(new Float32Array(60),3).setUsage(T.DynamicDrawUsage);
  const tint=new T.BufferAttribute(new Uint8Array(80).fill(255),4,true).setUsage(T.DynamicDrawUsage);
  for(let i=0;i<20;i+=4){
    idx.push(i,i+2,i+1,i+1,i+2,i+3);
    uv.push(0,0,1,0,0,1,1,1);
  }
  g.setIndex(idx);
  g.setAttribute('position',point);g.setAttribute('color',tint);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  const mat=new T.MeshBasicMaterial({color:0x111727,map,transparent:true,vertexColors:true,
    depthWrite:false,toneMapped:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  const mesh=new T.Mesh(g,mat);
  mesh.name='KP bicycle contacts';mesh.visible=mesh.frustumCulled=false;
  scene.add(mesh);
  let n=0;
  return {
    clear(){n=0;mesh.visible=false;},
    place(p,front,rear,a){
      // Keep millimetre precision hundreds of kilometres from the origin.
      if(!n)mesh.position.set(p.x,0,p.z);
      const x=p.x-mesh.position.x,z=p.z-mesh.position.z,k=1/hypot(p.dx,p.dz);
      for(let j=0;j<4;j++){
        const u=j&1?w:-w,v=j&2?l:-l;
        const h=(front+rear)*.5+.012+v*(front-rear)/(2*axle);
        point.setXYZ(n,x+(u*p.dz+v*p.dx)*k,h,z+(v*p.dz-u*p.dx)*k);
        tint.array[n++*4+3]=Math.round(255*a);
      }
    },
    draw(){
      if(!n)return;
      mesh.visible=true;g.setDrawRange(0,n*1.5);
      point.needsUpdate=tint.needsUpdate=true;
    },
    dispose(){scene.remove(mesh);map.dispose();g.dispose();mat.dispose();}
  };
}

export function cyclists({T,scene,collider,rows=[],trips=[],steer,name='KP cycleways'}) {
  const network=rows.map(cyclePath),group=new T.Group(),pool=[],rides=trips.slice();
  group.name=name;scene.add(group);
  let last,shadows,elapsed=0;
  function rebuild(x,z) {
    if(!network.length)return;
    rides.length=0;
    for(const path of network){
      const {s,d2}=path.nearest(x,z);
      if(d2>238**2)continue;
      // Stagger the first pass by direction and path. Keep its original
      // phase when crossing a streaming boundary or pausing the game.
      const {length,id,one}=path;
      const count=max(1,Math.round(length/(one?132:204)));
      if(!path.trips){
        path.trips=[];
        for(const dir of one?[1]:[1,-1]){
          const speed=3.16+(id*7+dir*9+11)%14*.084;
          const spacing=length/count;
          const start=clamp(s+((id*53)%31-15)*dir-(dir<0?39:0),14,length-14);
          for(let i=0;i<count;i++){
            const seed=(id*73+31*i+(dir>0?0:62))>>>0;
            path.trips.push({dir,speed,seed,path,phase:start+i*spacing-dir*elapsed*speed});
          }
        }
      }
      rides.push(...path.trips);
    }
  }
  // The three versions of the four bicycles, each made when first needed.
  const models=new Map(),shape=(style,level)=>{
    const key=style+level;
    if(!models.has(key))models.set(key,roadster(T,style,level));
    return models.get(key);
  };
  let born=0;
  function assign(trip,cold) {
    let item=pool.find(q=>q.trip===trip&&q.cold===cold);
    if(item)return item;
    const style=trip.seed%4;
    item=pool.find(q=>!q.keep&&q.style===style&&q.cold===cold);
    if(!item){
      if(pool.length>=5){
        const old=pool.find(q=>!q.keep);
        if(!old)return;
        old.dispose();
        pool.splice(pool.indexOf(old),1);
      }
      item=pair(T,shape,style,cold,name+'-'+born++);
      group.add(item.o);pool.push(item);
    }
    item.trip=trip;item.nextPedal=0;
    return item;
  }

  // Sample a short regular profile on the same streamed terrain and raised
  // paving as the walker. Interpolate between probes instead of scanning
  // every sidewalk triangle twice on every animation frame.
  function surface(trip,s,game) {
    if(trip.path.deck!=null)return trip.path.deck;
    const i=floor(s*2),f=s*2-i;
    const cache=trip.heights??=new Array(8);
    function height(j){
      const known=cache[j&7];
      if(known?.j===j && known.until>elapsed)return known.y;
      const {x,z}=trip.path.sample(j*.5,trip.dir);
      if(game.streamer?.hasTerrainAt?.(x,z)===false)return NaN;
      const ground=game.heightAt(x,z);
      // A cycleway is a class 6 paved strip, not a pedestrian sidewalk.
      // Probe the highest nearby solid surface, never the viaduct above it.
      const path=collider?.roadAt?.(x,z,ground+.48)??-Infinity;
      const y=path>ground&&path-ground<.48?path:ground;
      cache[j&7]={j,y,until:elapsed+.9};
      return y;
    }
    return height(i)*(1-f)+height(i+1)*f;
  }
  const visible=[];
  function frame(now,pos,skyHour){
    const dt=last==null?0:clamp((now-last)*.001,0,.18);
    last=now;elapsed+=dt;
    for(const q of pool){q.o.visible=false;q.keep=false;}
    shadows?.clear();
    if(!rides.length)return;
    const game=globalThis.__game;
    if(!game||(network.length&&!game.heightAt))return;
    const wx=game.weather,hour=skyHour??game.clockH?.()??12;
    if(hour<5.5||hour>20.5||wx?.mode==='storm'||wx?.mode==='snow')return;
    const low=game.mobile?.lowSpecActive,limit=low?2:5,range=low?88:132;
    const cold=wx?.feelsC!=null?wx.feelsC<9:[11,0,1].includes(new Date().getUTCMonth());
    visible.length=0;
    for(const trip of rides){
      if((hour<6.5||hour>19||wx?.mode==='rain') && trip.seed%3)continue;
      const {dir,phase,speed,path}=trip;
      const arc=phase+dir*speed*elapsed;
      const s=arc-floor(arc/path.length)*path.length;
      if(s<2||s>path.length-2)continue;
      const p=path.sample(s,dir),d2=(p.x-pos.x)**2+(p.z-pos.z)**2;
      if(d2>range*range)continue;
      visible.push({trip,s,p,d2});
    }
    visible.sort((a,b)=>a.d2-b.d2);
    let count=0;
    for(const v of visible){
      const {trip,p}=v;
      if(count===limit)break;
      // Only mapped paths can intersect. The two lanes around the
      // gallery have different arc lengths and pass side by side.
      let clear=true;
      if(network.length)for(let i=0;i<count;i++){
        const q=visible[i];
        if(q.trip.path!==trip.path&&(q.p.x-p.x)**2+(q.p.z-p.z)**2<3.2**2){clear=false;break;}
      }
      if(!clear)continue;
      visible[count++]=v;
      const item=pool.find(q=>q.trip===trip&&q.cold===cold);
      if(item)item.keep=true;
    }
    let made=false;
    const rich=detailed(scene),reach=zoomed();
    for(let i=0;i<count;i++){
      const {trip,s,p,d2}=visible[i],{path,dir,speed}=trip;
      const front=surface(trip,s+dir*axle,game),rear=surface(trip,s-dir*axle,game);
      if(!Number.isFinite(front+rear)||abs(front-rear)>.23)continue;
      const existing=pool.find(q=>q.trip===trip&&q.cold===cold);
      if(!existing&&made)continue;
      const item=existing||assign(trip,cold);
      if(!item)continue;
      if(!existing)made=true;
      const {o}=item;
      item.keep=true;o.visible=item.ready;
      if(!o.visible)continue;
      const d=Math.sqrt(d2),near=d<42;
      item.show(d>NEAR*reach?'far':rich&&d<CLOSE*reach?'detail':'plain',near);
      if(steer&&near)steer(trip,p,s,dt,elapsed,pos,game);
      o.position.set(p.x,(front+rear)*.5+.007,p.z);
      const before=path.sample(s-dir*1.45,dir),after=path.sample(s+dir*1.45,dir);
      const curvature=(before.dx*after.dz-before.dz*after.dx)/2.9;
      const lean=clamp(atan2(speed*speed*curvature,9.81),-.13,.13);
      o.rotation.set(-atan2(front-rear,2*axle),atan2(p.dx,p.dz),lean,'YXZ');
      // Fade at survey gaps instead of jumping a river or making a U-turn.
      const alpha=min(1,(s-2)/7,(path.length-s-2)/7,(range-d)/14);
      item.fade(alpha);
      if(d<30)(shadows??=contacts(T,scene)).place(p,front,rear,alpha*min(1,(30-d)/9));
      const legs=elapsed>=item.nextPedal;
      item.roll(s*dir,legs);
      if(legs)item.nextPedal=elapsed+(near?0:d<83?.036:.075);
    }
    shadows?.draw();
  }
  function dispose(){
    shadows?.dispose();
    scene.remove(group);
    for(const item of pool)item.dispose();
    for(const g of models.values())g.dispose();
    models.clear();
    pool.length=rides.length=visible.length=0;
    group.clear();
  }
  return {rebuild,frame,dispose};
}
