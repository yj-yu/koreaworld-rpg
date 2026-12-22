// Anonymous adults waiting at KP shelters and on the Pyongyang platforms.
// Shelters keep an open aisle inside the 4.2 x 1.5 m checked footprint.
// Station clusters use the steel shed's own frame and the walkable deck.
import {figureTier} from './north-tiers.js';
const {sin,cos,PI,min,max,abs,imul}=Math;
const summer=[0xedece2,0xaac5d4,0xb4bcb3,0xe2c7c5,0xcbd5db];
const summerElse=[0xc9ccc1,0xbeb8ac,0x9bafa8,0xc9b0bb,0xd0d4d6];
const city=[0x253145,0x6f3951,0x635a51,0x48647a,0x3a424f];
const country=[0x47534e,0x7c5359,0x666154,0x51636b,0x3a474b];
const winter=[0x273448,0x4d3950,0x35373b,0x4e3642,0x3a4149];
const cityAlt=[0x3a4157,0x566579,0x4d554e,0x81434d,0x5d554f];
const workAlt=[0x565852,0x514551,0x5b544f,0x45555a,0x4d5555];
const trousers=[0x293244,0x35333e,0x45434a,0x3e4855,0x282d36];
const skin=[0xe7ab87,0xf3c3a6,0xd89870,0xe9b492,0xeab18d];
const sizes=[1.04,.963,.989,.934,1];
export function season(temp,month) {
  return Number.isFinite(temp)?(temp<8?0:temp<23?1:2):month<=3||month>=11?0:month>=6&&month<=8?2:1;
}

// Keep hand-authored geometry and morph normals in one read-only buffer.
// A small per-figure colour stream is the only weather-dependent attribute.
export function parsePassengers(bytes) {
  const view=new DataView(bytes),parts=[];
  if(bytes.byteLength<4||view.getUint32(0)!==0x4b505331)throw Error('Missing KP stops geometry');
  let at=4;
  for(let type=0;type<5;type++){
    const n=view.getUint16(at,true),count=view.getUint16(at+2,true);
    at+=4;
    if(!n||!count||count%3)throw Error('Bad passenger index count');
    const index=new Uint16Array(bytes,at,count);at+=count*2;
    const mm=new Int16Array(bytes,at,9*n);at+=18*n;
    const dye=new Uint8Array(bytes,at,4*n);at+=4*n;
    const normal=new Int8Array(bytes,at,9*n);at+=9*n+(n&1);
    parts.push({index,mm,dye,normal,n});
  }
  if(at!==bytes.byteLength)throw Error('Bad passenger asset size');
  return parts;
}

export function passengerGeometry(T,part,type,capital,weather,alternate=false){
  const {index,mm,dye,normal,n}=part;
  const g=new T.BufferGeometry(),a=new Float32Array(3*n);
  const faint=new T.Color(),sun=weather===2;
  const jacket=alternate?(capital?cityAlt:workAlt):(capital?city:country);
  const pick=alternate?(type+2)%5:type;
  const textile=sun?(capital?summer:summerElse)[pick]:weather===0?winter[pick]:jacket[type];
  const bottom=trousers[pick],flesh=skin[pick];
  const t=faint.setHex(textile).multiplyScalar(sun?.77:1.36).getHex();
  const palette=[0,textile,t,sun?0xffffff:0xe9e6de,sun?flesh:textile,0x494554,bottom,
    weather===0?0x38313a:0xc38b73,weather===0?0x693446:t,flesh,0x706c65].map(k=>faint.setHex(k).toArray());
  for(let i=0;i<n;i++) {
    const key=dye[4*i];
    if(key)a.set(palette[key],3*i);
    else for(let j=0;j<3;j++)a[3*i+j]=(dye[4*i+1+j]/255)**2;
  }
  g.setIndex(new T.BufferAttribute(index,1));
  g.setAttribute('color',new T.BufferAttribute(a,3));
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[];
  g.morphAttributes.normal=[];
  for(let j=0;j<3;j++){
    const p=new T.BufferAttribute(mm.subarray(j*3*n,(j+1)*3*n),3);
    const b=new T.BufferAttribute(normal.subarray(j*3*n,(j+1)*3*n),3,true);
    if(j){
      g.morphAttributes.position.push(p);g.morphAttributes.normal.push(b);
    }else{g.setAttribute('position',p);g.setAttribute('normal',b);}
  }
  g.boundingSphere=new T.Sphere(new T.Vector3(0,816,80),1090);
  return g;
}

// Narrowest two-panel stops retain an uninterrupted central opening.
// The reader uses a mapped bench only. Short queues are staged, without
// assuming passenger counts from maps or photographs.
export function positions(row,busy){
  const [X,Z,,angle,flags]=row,r=angle*PI/18000,c=cos(r),s=sin(r);
  const seed=(imul(X,73129)^imul(Z,17891))>>>0,lead=(seed^seed>>>16)&3,side=seed&64?1:-1;
  const candidates=[];
  function add(type,u,v,turn) {
    const k=sizes[type];
    candidates.push({type,alternate:seed%3===1,x:X/100+u*c-v*s,z:Z/100+u*s+v*c,yaw:PI-r+turn,k,
      phase:((seed+type*11791)%1049)*.027});
  }
  if(flags&2){
    add(4,-side*.39,.197,0);
    add(lead,side*1.69,-.296,.14*side);
    if(busy)add((lead+3)%4,-side*1.69,-.287,-.19*side);
  }else if(!(flags&1)){
    add(lead,1.246*side,.044,-.61);
    add((lead+1)%4,-1.247*side,.016,-.29);
  }else{
    add(lead,1.094*side,.044,.46);
    add((lead+1)%4,.05*side,.017,.92);
    if(busy)add((lead+3)%4,-1.147*side,.073,.81);
  }
  return candidates;
}

export function glance(mesh,type,seconds,reduced){
  const m=mesh.morphTargetInfluences,reading=type===4;
  const t=seconds%15,b=Math.max(0,Math.min(1,(t-5)*.71,(10-t)*.71));
  const f=reduced?0:b*b*(3-2*b);
  m[0]=reading?.95*(1-f):reduced?.16:.19+.15*sin(seconds*1.1);
  m[1]=f;
}

// Fixed standing positions get a small footprint. Seated readers stay on
// the existing bench collider. Keeping movement clear takes priority over
// the desired number of people, including when a player first teleports.
export function waiting({T,scene,collider,capitalAt,bytes,platform}){
  const parts=parsePassengers(bytes);
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const active=new Map(),geometry=new Map();
  let next=0,lastX=Infinity,lastZ=Infinity,lastSeason,lastBusy,lastLow;
  function remove(item){
    if(item.box)collider?.removeExtra(item.box);
    scene.remove(item.mesh);
  }
  function empty(){
    for(const item of active.values())remove(item);
    active.clear();
    for(const g of geometry.values())g.dispose();
    geometry.clear();
  }
  function floor(p,row,game){
    if(game?.streamer?.hasTerrainAt?.(p.x,p.z)===false)return;
    const y=row[2]/100;
    if(platform){
      const tread=platform(p.x,p.z);
      if(abs(tread-y)<.025)return tread;
      return;
    }
    if(p.type===4)return y;
    const base=game?.heightAt?.(p.x,p.z)??y;
    const walk=collider?.sidewalkAt?.(p.x,p.z,2)??-Infinity;
    const surface=walk>base && walk<base+.44?walk:base;
    if(abs(surface-y)<.45)return surface;
  }
  function place(p,weather,y){
    const {x,z,k,yaw,type,phase}=p,capital=!!capitalAt(x,z);
    const id=type+(capital?5:0)+(p.alternate?10:0);
    if(!geometry.has(id))geometry.set(id,passengerGeometry(T,parts[type],type,capital,weather,p.alternate));
    const mesh=new T.Mesh(geometry.get(id),mat);
    mesh.name=platform?'KP platform passenger':type===4?'KP seated reader':'KP waiting passenger';
    mesh.scale.setScalar(.001*k);
    mesh.position.set(x,y,z);
    mesh.rotation.y=yaw;
    mesh.castShadow=mesh.receiveShadow=true;
    scene.add(mesh);
    let box;
    if(type!==4) {
      const x0=x-.159,z0=z-.159,x1=x+.159,z1=z+.159;
      box=[{pts:[x0,z0,x1,z0,x1,z1,x0,z1],x0,z0,x1,z1,low:y-.08,top:y+1.65*k}];
      collider?.addExtra(box);
    }
    return {mesh,box,type,phase};
  }
  function update(pos,rows,hour,game,seconds=performance.now()/1000){
    const low=!!game?.mobile?.lowSpecActive;
    const style=season(game?.weather?.feelsC,new Date().getUTCMonth()+1);
    const busy=hour>=7&&hour<9.5||hour>=16&&hour<19.5;
    if(seconds>=next||busy!==lastBusy||low!==lastLow||style!==lastSeason||
        (lastX-pos.x)**2+(lastZ-pos.z)**2>3**2){
      if(style!==lastSeason)empty();
      next=seconds+.68;
      lastX=pos.x;lastZ=pos.z;lastSeason=style;lastBusy=busy;lastLow=low;
      const near=[];
      for(const row of rows){
        const d=(row[0]/100-pos.x)**2+(row[1]/100-pos.z)**2;
        if(d<(low?35:61)**2)near.push({d,row});
      }
      near.sort((a,b)=>a.d-b.d);
      const keep=new Set();
      const limit=platform?(low?3:10):(low?2:5);
      for(const {row} of near){
        if(keep.size===limit)break;
        const candidates=platform?row[3]:positions(row,busy);
        for(const p of candidates){
          if(p.peak&&!busy)continue;
          if(keep.size===limit)break;
          const key=row[0]+','+row[1]+'/'+p.type;
          const old=active.get(key),y=floor(p,row,game);
          if(!Number.isFinite(y)||(!old&&(p.x-pos.x)**2+(p.z-pos.z)**2<1.04))continue;
          if(!old||abs(old.mesh.position.y-y)>.018){
            if(old)remove(old);
            active.set(key,place(p,style,y));
          }
          keep.add(key);
        }
      }
      for(const [id,item] of active)if(!keep.has(id)){remove(item);active.delete(id);}
    }
    for(const item of active.values()){
      const p=item.mesh.position;
      figureTier(T,item.mesh,Math.hypot(p.x-pos.x,p.z-pos.z),'passenger'+item.type,.001,low||undefined);
      glance(item.mesh,item.type,seconds+item.phase,reduced?.matches);
    }
  }
  return {update,clear(){empty();next=0;},dispose(){empty();mat.dispose();}};
}

// Body types 0 to 3 already carry a briefcase, handbag, shoulder bag or
// wrapped parcel. Keep the two main paths, the stairs and the train doors
// clear. The island pair look back towards the same track.
export function platformGroup({T,scene,collider,bytes,site,spot:deck}){
  const group=waiting({T,scene,collider,bytes,capitalAt:()=>true,platform:deck});
  const a=(site.angle-90-.344)*PI/180,c=cos(a),s=sin(a);
  const rows=[];
  function person(type,u,v,turn,alternate=false,peak=false){
    const x=site.x+u*c-v*s,z=site.z+u*s+v*c;
    const p={type,x,z,yaw:PI-a+turn,k:sizes[type],alternate,peak,phase:rows.length*4.37};
    rows.push([100*x,100*z,100*(site.y+1.028),[p]]);
  }
  person(3,18.22,-56.27,-.68);
  person(0,19.34,-56.84,1.06);
  person(2,18.73,-55.34,-.39,true,true);
  person(2,-4.87,-56.32,.27);
  person(1,-5.48,-55.26,-.46,true);
  person(0,-21.46,-56.77,-.32,true);
  person(1,36.91,-55.95,-.58);
  person(3,38.08,-56.42,1.18,true,true);
  person(3,9.23,-74.79,PI-.53,true);
  person(2,10.37,-74.22,PI+.66,true);
  let lit=false;
  function update(pos,light){
    const game=globalThis.__game,h=light??game?.clockH?.()??12;
    const open=h>=6&&h<20.5&&game?.weather?.mode!=='storm';
    if(open)group.update(pos,rows,h,game);
    else if(lit)group.clear();
    lit=open;
  }
  return {update,dispose:group.dispose};
}
