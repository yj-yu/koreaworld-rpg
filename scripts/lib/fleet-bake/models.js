// Authored in metres, ground at y=0, nose towards +Z. One vertex-colour mesh per moving assembly.
// Station values below describe the silhouette from tail to nose in half-lengths.
import * as THREE from 'three';
import { FleetSpecs as specs } from '../../../src/fleet/specs.js';
import { scooter } from './scooter.js';
import { thin } from "./thin.js";
import * as FleetRoadster from './roadster.js';
import { passenger, intake, valance } from './passenger.js';
import * as FleetDetails from './details.js';
import * as FleetPoliceModel from './police-model.js';
import { swat } from './swat.js';
import * as Trucks from './trucks.js';
import { lightTruck } from './light-truck.js';
import * as Buses from './buses.js';
import { doubleDeck } from './double-deck.js';
import { Car, build as buildCar, isCar } from './cars.js';
const T = THREE;
const zShuttle = u => 10 * ((u - 1) / 1022 - 0.5);
const FleetShuttle = { gates: [[zShuttle(910), zShuttle(989)], [zShuttle(442), zShuttle(551)]], sill: 2.98 - (251 - 1) / 254 * (2.98 - 0.35), lintel: 2.98 - (39 - 1) / 254 * (2.98 - 0.35), share: () => {} };
const trim=0x20252b, glass=0x405e70, windowEdge=0x212e39, chrome=0xb7c4c9, lamp=0xe8faff, red=0xdd323c;
const profiles = FleetDetails.fleetExtra.profiles;
// 실제 차 기준(2026-12-19 확인): [축거 m, 앞 오버행 m, 타이어 반지름 m]. 축거와 타이어는 제조사 제원, 앞 오버행은 (전장-축거)의 약 47%로 둔 추정.
// sedan_c 준중형(아반떼급 4,710/2,720, 225/45R17), sedan_mid 중형 택시(쏘나타급 4,910/2,840, 215/55R17), sedan_l 대형(그랜저급 5,035/2,895, 235/55R18),
// suv_c 준중형 SUV(투싼급 4,640/2,755, 235/65R17), suv_mid 중형 SUV(쏘렌토급 4,815/2,815, 235/65R17), kcar_box 박스형 경차(레이급 3,595/2,520, 165/60R14),
// truck_1t 1톤(포터2 초장축급 축거 2,640, 195R15, 캡오버라 앞 오버행 추정 1.1 m), van/hatch는 교통 전용 변형.
const REAL = {
  sedan_c: [2.72, .93, .318], sedan_mid: [2.84, .97, .334], sedan_l: [2.895, 1.0, .358],
  suv_c: [2.755, .89, .369], suv_mid: [2.815, .94, .369], kcar_box: [2.52, .53, .277],
  truck_1t: [2.64, 1.1, .325], van: [2.815, .86, .369], hatch: [2.52, .55, .30],
};
// 제원 겉치수 맞춤 보정 [반길이에서 뺄 m, 반폭 배율, 높이에서 뺄 m]
const FIT = {
  sedan_c: [.032, .968, .052], sedan_mid: [.032, .969, .05], sedan_l: [.032, .969, .049],
  suv_c: [.032, .958, .041], suv_mid: [.037, .959, .036], kcar_box: [.05, .951, .033],
  truck_1t: [.033, .969, 0], van: [.037, 1, 0], hatch: [.05, .951, .03],
};
const white=0xe5e9ec;
const clamp=v=>Math.max(0,Math.min(1,v));
const colorCache=new Map();
function rgb(n){if(!colorCache.has(n))colorCache.set(n,new T.Color(n));return colorCache.get(n);}
const laminatedGlass=new T.MeshPhongMaterial({vertexColors:true,specular:0x7896a7,shininess:76,transparent:true,opacity:.73,depthWrite:false,side:T.DoubleSide});
const surface=new T.MeshStandardMaterial({vertexColors:true,metalness:.17,roughness:.43,side:T.DoubleSide});
Car.surface=surface;Car.glass=laminatedGlass;
const cache=new Map(),parkedCache=new Map(), localRigs=new WeakMap();
// Positions can be rounded on emission. Keep colors in double precision until
// each builder finishes tinting its panels and glass.
function shape(){return {p:new Float32Array(0),c:[]};}
function tri(s,col,a,b,c){
  const i=s.c.length;
  if(i===s.p.length){
    const p=new Float32Array(i?i*2:144);
    p.set(s.p);s.p=p;
  }
  const p=s.p,v=rgb(col);
  p[i]=a[0];p[i+1]=a[1];p[i+2]=a[2];
  p[i+3]=b[0];p[i+4]=b[1];p[i+5]=b[2];
  p[i+6]=c[0];p[i+7]=c[1];p[i+8]=c[2];
  s.c.push(v.r,v.g,v.b,v.r,v.g,v.b,v.r,v.g,v.b);
}
function quad(s,col,a,b,c,d){tri(s,col,a,b,c);tri(s,col,a,c,d);}
function box(s,col,x,y,z,w,h,d){
  const p=[];for(const i of [-1,1])for(const j of [-1,1])for(const k of [-1,1])p.push([x+i*w/2,y+j*h/2,z+k*d/2]);
  for(const [a,b,c,d] of [[0,1,3,2],[4,6,7,5],[0,4,5,1],[2,3,7,6],[0,2,6,4],[1,5,7,3]])quad(s,col,p[a],p[b],p[c],p[d]);
}
// Connect cross sections. Each ring is horizontal (x,y) at one longitudinal station.
function loft(s,col,rings,cap=true){
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i];
    for(let k=0;k<a.length;k++){const j=(k+1)%a.length;quad(s,col,a[k],b[k],b[j],a[j]);}
  }
  if(cap)for(const [i,reverse] of [[0,true],[rings.length-1,false]]){
    const r=rings[i];for(let k=1;k<r.length-1;k++)tri(s,col,r[0],r[reverse?k+1:k],r[reverse?k:k+1]);
  }
}
function beam(s,col,a,b,w){
  const u=new T.Vector3(...a),v=new T.Vector3(...b),axis=v.clone().sub(u).normalize();
  const n=new T.Vector3().crossVectors(axis,Math.abs(axis.y)>.92?new T.Vector3(1,0,0):new T.Vector3(0,1,0)).normalize().multiplyScalar(w/2);
  const m=new T.Vector3().crossVectors(axis,n);
  const ring=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>p.clone().addScaledVector(n,i).addScaledVector(m,j).toArray());
  loft(s,col,[ring(u),ring(v)]);
}
function geometry(s){
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(s.p.subarray(0,s.c.length),3));g.setAttribute("color",new T.Float32BufferAttribute(s.c,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
function part(g,name,s,pivot=[0,0,0]){
  if(!s.c.length)return null;
  const geom=geometry(s);geom.translate(-pivot[0],-pivot[1],-pivot[2]);
  const mesh=new T.Mesh(geom,surface);mesh.position.fromArray(pivot);mesh.name=name;mesh.castShadow=(name==="body");mesh.receiveShadow=true;g.add(mesh);return mesh;
}
// 트럭, 버스, 작업차(trucks.js, buses.js)의 입체는 제 법선과 색을 가지고 온다. paintNormals의 반사 색 배율을 곱하지 않는다.
let level=''; // 굽는 단계: '' 디테일, '~std' 일반, '~far' 멀리(kit.js geometry)
const solidRoots=new WeakSet();
function solidPart(g,name,s,pivot=[0,0,0]){
  if(!s.p.length)return null;
  if(name==="body")s.cull(); // 문과 유리는 따로 있는 부품이라 가리는 쪽에 들지 않는다
  const light=level==='~far'||level&&name==="shuttle-interior"; // 버스 실내는 열린 문으로만 보인다
  const geom=s.geometry({mid:level&&!light,far:light});geom.translate(-pivot[0],-pivot[1],-pivot[2]);solidRoots.add(g);
  const mesh=new T.Mesh(geom,surface);mesh.position.fromArray(pivot);mesh.name=name;mesh.castShadow=(name==="body");mesh.receiveShadow=true;g.add(mesh);return mesh;
}
const WORK={dump:Trucks.dump,excav:Trucks.excavator,container:Trucks.container,mixer:Trucks.mixer,tow:Trucks.tow,crane:Trucks.crane};
// A recessed rim and separate tread shoulder preserve the tyre profile without individual lug meshes.
function wheel(s,x,y,z,r,thick,side,style){
  const n=style==="roadster"?20:style==="pickup_ev"?10:style==="sedan_l"?18:16,rx=x+side*(thick/2+.002), ring=(xx,rr,i)=>[xx,y+rr*Math.sin(i*Math.PI*2/n),z+rr*Math.cos(i*Math.PI*2/n)];
  for(let i=0;i<n;i++){
    const j=i+1,inner=x-side*thick/2,mid=rx-side*.025;
    quad(s,0x202328,ring(inner,r*.96,i),ring(inner,r*.96,j),ring(mid,r,j),ring(mid,r,i));
    quad(s,0x303238,ring(mid,r,i),ring(mid,r,j),ring(rx,r*.91,j),ring(rx,r*.91,i));
    quad(s,0x25282d,ring(rx,r*.91,i),ring(rx,r*.91,j),ring(rx,r*.66,j),ring(rx,r*.66,i));
    quad(s,0xb6bec3,ring(rx+side*.002,r*.675,i),ring(rx+side*.002,r*.675,j),ring(rx+side*.002,r*.63,j),ring(rx+side*.002,r*.63,i));
    const disk=style==="cab_2s"?0x4a5056:style==="pickup_ev"?0x30363b:style==="suv_ev"?0x343b41:0x40484e;
    tri(s,disk,[rx,y,z],ring(rx,r*.63,i),ring(rx,r*.63,j));
    if(style==="police_ev")continue; // The cut aero spokes are part of its dedicated wheel face.
    if(style==="roadster"){
      if(i%4===0){
        const face=rx+side*.013;
        quad(s,0xb3b7bc,ring(face,r*.16,i),ring(face,r*.80,i+.1),ring(face,r*.75,i+.98),ring(face,r*.23,i+.74));
        quad(s,0x505962,ring(face,r*.23,i+.74),ring(face,r*.75,i+.98),ring(face,r*.57,i+1.29),ring(face,r*.19,i+1.05));
      }
      continue;
    }
    if(style==="sedan_l"||style==="sedan_mid"||style==="kcar_box"){
      const split=style==="kcar_box"?2:1;
      if(i%split===0){
        quad(s,0xa6b1ba,ring(rx+side*.005,r*.21,i),ring(rx+side*.005,r*.61,i+.43),ring(rx+side*.005,r*.58,i+1.01),ring(rx+side*.005,r*.22,i+.41));
      }
      continue;
    }
    if(style!=="cab_2s"&&i%2===0){
      quad(s,style==="roadster"?0x777e83:style==="pickup_ev"?0x454b51:0x9da6ac,ring(rx+side*.003,r*.18,i),ring(rx+side*.003,r*.61,i-.15),ring(rx+side*.003,r*.62,i+(style==="suv_ev"?1.65:.82)),ring(rx+side*.003,r*.17,i+.47));
    }
  }
}
function cushion(s,x,y,z,w=.40){
  box(s,0x35373a,x,y,z,w,.105,.40);box(s,0x424347,x,y+.21,z-.16,w,.37,.10);
  box(s,0x383a3e,x,y+.45,z-.16,w*.62,.14,.095);
}
function human(s,x,y,z,i,bike){
  const shirt=[0x506c82,0xa36b5a,0x7c8070,0x5c6477][i%4];
  box(s,shirt,x,y+.23,z,.34,.4,.22);
  box(s,0xd0a282,x,y+.52,z+.014,.21,.23,.19);
  box(s,bike?0x394551:0x423a36,x,y+.64,z,.23,bike?.14:.074,.21);
  for(const d of [-1,1]){
    beam(s,shirt,[x+d*.16,y+.34,z],[x+d*.21,y+.20,z+.14],.10);
    beam(s,0xcc9c7b,[x+d*.21,y+.20,z+.14],[x+d*.19,y+.24,z+.28],.074);
    beam(s,0x394455,[x+d*.12,y+.04,z],[x+d*.13,y+.02,z+.26],.13);
    beam(s,0x394455,[x+d*.13,y+.02,z+.26],[x+d*.14,y-.26,z+.27],.11);
  }
}
function seatOrder(id,n,i){
  if(i===0||i===1)return [i?-1:1,0];
  if(id==="truck_1t")return [0,0];
  if(id==="shuttle")return [i%2?-1:1,Math.ceil((i-1)/2)];
  if(n===6)return [i%2?-1:1,Math.floor(i/2)];
  return [i===4?0:i===2?1:-1,1];
}
function seatList(id,spec,H,W,L){
  const n=spec.seats;
  return Array.from({length:n},(_,i)=>{
    const [side,row]=seatOrder(id,n,i);
    if(id==="roadster")return [side*W*.46,.29,-.005*L];
    if(id==="shuttle")return [side*.56,.89, i===0?L-.8:i===1?L-2.15:L-1.62-row*.73];
    const front=id==="truck_1t"?.52:id==="roadster_open"?-.09:.135;
    const floor=id==="truck_1t"?.67:id==="roadster_open"?.29:H*.32;
    return [side*W*(id==="truck_1t"?.60:.48),floor,L*(front-(n===6?.35:.42)*row)];
  });
}
function shell(id,g,finish,spec){
  // finish "van": 중형 SUV 치수에 지붕을 뒤까지 높인 승합차(교통 전용 변형, 흰 차체), 단면은 박스형 경차처럼 짧은 보닛
  // finish "amb": 같은 승합차에 지붕 경광등(빨강,파랑: 교통 셰이더 경광등 색 판별 값)과 옆 빨간 띠를 단 구급차
  // finish "hatch"(kcar_box 키): 박스형 경차 치수(3.6 m)에 준중형 세단 얼굴,문을 쓰고 뒤를 짧게 깎은 소형 해치백(교통 전용 변형, 흰 차체)
  const hatch=finish==="hatch";if(hatch){id="sedan_c";spec={...spec,height:1.45,seats:4};finish=0xf2f4f7;}
  const amb=finish==="amb",van=amb||finish==="van";if(van)finish=0xf2f4f7;
  let [base,belt,tail,back,crown,front,hood,frontAxle,rearAxle,R,roofWidth,tip]=van?[0,.56,-.97,-.93,-.1,.38,.72,.64,-.62,.36,.9,.55]:hatch?[0,.6,-.97,-.76,-.04,.2,.6,.66,-.68,.31,.78,.5]:profiles[id];
  // 겉치수는 제원(전장,전폭,전고)에 맞춘다: 끝면 장식, 펜더 부풀림, 지붕 곡률이 더하는 만큼을 FIT으로 미리 뺀다(scripts/fleet-measure.mjs로 잰 값).
  const fit=FIT[hatch?"hatch":van?"van":id]||[0,1,0];
  const L=spec.length/2-fit[0],W=spec.width/2*fit[1],H=(id==="truck_1t"?2.0:van?1.96:spec.height)-fit[2],B=H*belt;
  // 축거, 앞 오버행, 타이어 반지름은 실제 차에 맞춘다(REAL 표). 바퀴 위치는 겉 길이(spec.length) 기준이다.
  const real=REAL[hatch?"hatch":van?"van":id];
  if(real){const [wb,fo,r]=real,nose=spec.length/2;frontAxle=(nose-fo)/L;rearAxle=(nose-fo-wb)/L;R=r;}
  // finish "open": 1톤 화물차 짐칸을 탑 대신 낮은 알루미늄 적재함(문짝 3면, 앞 보호대)으로 굽는다(교통 전용 변형, 흰 차체)
  // finish "pack": 쓰레기 압축 수거차(교통 전용 변형): 둥근 지붕 적재함과 뒤 투입구 문짝, 흰 차체
  const pack=finish==="pack",open=finish==="open",col=open||pack?0xf2f4f7:finish??base,s=shape(),windscreen=shape(),slots=seatList(id,spec,H,W,L);
  g.userData.wheelContact={front:frontAxle*L,rear:rearAxle*L,track:2*(W-.091)};
  const style={truck:id==="truck_1t",boxy:["kcar_box","suv_mid","suv_c"].includes(id)};
  const rocker=Math.max(.18,R*.64),frontDoor=hood-.025,rearDoor=id==="truck_1t"?tail+.025:Math.max(tail+.12,-.62);
  const split=id==="kcar_box"?-.12:id==="suv_mid"?-.04:-.035;
  const twoDoor=style.truck;
  // y/width at the waist and roof are sampled by fixed body and moving door panels.
  const rearCrown=H*.964,frontCrown=H*.977;
  const stations=[[tail,B,.947],[back,rearCrown,roofWidth],[crown,H,roofWidth+.014],[front,frontCrown,roofWidth],[hood,B,.947]];
  function cap(z){
    let i=1;while(i<stations.length-1&&stations[i][0]<z)i++;
    const a=stations[i-1],b=stations[i],f=clamp((z-a[0])/(b[0]-a[0]));
    let y=a[1]+(b[1]-a[1])*f;
    const topSection=i>1&&i<4;
    const arch=topSection||style.boxy ? .012 : design ? .067 : .045;
    y+=H*arch*Math.sin(f*Math.PI);
    return [y,width(z)*(a[2]+(b[2]-a[2])*f)];
  }
  const design=!van&&!style.truck&&passenger(id,{quad,tri,s,W,L,col,back,front,cap,top,boxy:style.boxy});
  const canopyCuts=[tail,back,crown,front,hood];
  for(let i=1;i<stations.length;i++)canopyCuts.push((stations[i-1][0]+stations[i][0])/2);
  canopyCuts.sort((a,b)=>a-b);
  for(let j=1;j<canopyCuts.length;j++){
    const a=canopyCuts[j-1],b=canopyCuts[j],i=stations.findIndex(p=>p[0]>=b),wind=i===1||i===4;
    const target=i===4?windscreen:s;
    const paint=wind?glass:id==="kcar_box"?0xc2c9bf:col;
    // Production windscreens wrap forward through the centre. The upper edge turns
    // into the roof header while the lower edge meets a curved, black cowl.
    const fractions=[-1,-.82,-.48,0,.48,.82,1];
    const row=z=>{
      const [h,w]=cap(z),sag=style.boxy?.052:.073;
      const f=i===4?(z-front)/(hood-front):i===1?(back-z)/(back-tail):0;
      const bow=wind?(i===4?1:-1)*(.024+.115*f):0;
      return fractions.map(x=>[x*w,h-sag*x*x,z*L+bow*(1-x*x)]);
    };
    const r=row(a),t=row(b);
    for(let k=0;k<r.length-1;k++){
      quad(target,design&&design.roof(k,a,b)?design.sunGlass:paint,r[k],r[k+1],t[k+1],t[k]);
      if(wind){
        const colors=target.c;
        for(let vertex=0;vertex<6;vertex++){
          const z=[a,a,b,a,b,b][vertex],f=(z-stations[i-1][0])/(stations[i][0]-stations[i-1][0]);
          const x=fractions[k+[0,1,1,0,1,0][vertex]];
          const brightness=1.10-(i===4?.31:.20)*f-.25*x*x+.11*x;
          for(let c=0;c<3;c++)colors[colors.length-18+vertex*3+c]*=brightness;
        }
      }
    }
    if(i===4&&b===hood){
      for(let k=0;k<t.length-1;k++){
        const lower=p=>[p[0],p[1]-.036,p[2]+.019];
        quad(s,windowEdge,t[k],t[k+1],lower(t[k+1]),lower(t[k]));
      }
    }
    for(const side of [-1,1]){
      const p=r[side<0?0:r.length-1],q=t[side<0?0:t.length-1];
      beam(i===4?s:target,wind?col:windowEdge,p,q,wind?.05:.032);
    }
  }
  function longitudinal(z,x=1){
    const f=Math.max(0,(Math.abs(z)-.83)/.17);
    return z*L-Math.sign(z)*(.095+(style.boxy?0:.065))*f*Math.abs(x)**3;
  }
  function width(z){
    const t=Math.max(0,(Math.abs(z)-.78)/.22);
    return W*(1-t*(style.boxy?.065:style.truck?.045:.107));
  }
  function top(z){if(z>hood)return B+(H*tip-B)*((z-hood)/(1-hood))**1.35;
    if(z<tail)return B+(B*(.89)-B)*((tail-z)/(tail+1));return B;}
  function low(z){
    for(const axle of [rearAxle,frontAxle]){
      const dx=Math.abs(z-axle)*L,rad=R+.048;if(dx<rad)return Math.max(rocker,R+Math.sqrt(rad*rad-dx*dx));
    }return rocker;
  }
  const cuts=[-1,tail,rearDoor,split,frontDoor,hood,1,-.90,-.78,.78,.90,...canopyCuts];
  for(const axle of [frontAxle,rearAxle])for(let i=0;i<=8;i++)
    cuts.push(axle+Math.cos(Math.PI*i/8)*(R+.05)/L);
  const zz=[...new Set(cuts.filter(z=>z>=-1&&z<=1))].sort((a,b)=>a-b);
  const doorData=[];
  for(const side of [1,-1]){
    const doors=(twoDoor?[[rearDoor,frontDoor]]:[[split,frontDoor],[rearDoor,split]]).map(([a,b],k)=>{
      const idx=k*2+(side<0?1:0),d={a,b,idx,side,panel:shape(),pivot:[side*width(b)*.98,B-.12,b*L]};
      doorData.push(d);return d;
    });
    for(let j=1;j<zz.length;j++){
      const a=zz[j-1],b=zz[j],mid=(a+b)/2,d=doors.find(d=>mid>d.a&&mid<d.b);
      const panel=d?d.panel:s;
      const coords=z=>{
        const w=width(z),h=top(z),bottom=Math.min(h-.07,low(z)),x=side*w;
        const p=longitudinal(z),sculpt=id==="sedan_c"||id==="suv_c";
        const crease=sculpt?Math.cos((z+.17)*6)*.18:0;
        const flare=.026*Math.max(...[rearAxle,frontAxle].map(a=>Math.exp(-((z-a)**2)/.030)));
        return [[x*(.913+flare),bottom,p],[x*.944+side*flare,bottom+(h-bottom)*(.40+crease),p],[x*(.965+flare),bottom+(h-bottom)*.66,p],[x*(.99+flare),h-.11,p],[x*.947,h,p]];
      };
      const v=coords(a),u=coords(b);
      if(style.truck&&mid<tail)continue;
      for(let k=0;k<v.length-1;k++){
        quad(panel,id===policeID&&k===3?0x235bbe:col,v[k],v[k+1],u[k+1],u[k]);
        if(id===policeID&&k===2)beam(panel,0xffcc29,v[3],u[3],.029);
        const light=[.68,.83,1.02,1.12][k];
        for(let c=panel.c.length-18;c<panel.c.length;c++)panel.c[c]*=light;
      }
      if(mid>tail&&mid<hood){
        const glassSide=(z,f)=>{const [h,w]=cap(z),sag=style.boxy?.047:.07;return [side*(W*.947*(1-f)+w*f),B*(1-f)+(Math.max(B+.013,h-sag))*f,z*L];};
        const pillar=mid<back-.10&&style.boxy||id==="kcar_box"&&mid<-.71||id==="truck_1t"&&mid<.265;
        quad(panel,pillar?col:glass,glassSide(a,.03),glassSide(a,.96),glassSide(b,.96),glassSide(b,.03));
        for(let k=0;k<6;k++){
          const f=[.56,1,1,.56,1,.56][k];
          for(let c=0;c<3;c++)panel.c[panel.c.length-18+k*3+c]*=f;
        }
        if(design&&!pillar)design.window(panel,side,a,b,glassSide);
        else {
          const pa=glassSide(a,.95),pb=glassSide(b,.95),qa=glassSide(a,.82),qb=glassSide(b,.82);
          for(const v of [pa,pb,qa,qb])v[0]+=side*.002;
          if(!pillar)quad(panel,0x49616e,pa,pb,qb,qa);
          const loA=glassSide(a,.02),loB=glassSide(b,.02),bot=p=>[p[0]+side*.007,p[1]-.024,p[2]];
          quad(panel,id==="suv_c"?chrome:windowEdge,loA,loB,bot(loB),bot(loA));
        }
        if(mid<back+.115&&mid>back-.04&&["sedan_l","suv_mid","suv_c"].includes(id))
          quad(panel,id==="suv_c"?chrome:col,glassSide(a,.015),glassSide(a,.968),glassSide(b,.968),glassSide(b,.015));
      }
      if(!d||mid<tail||mid>hood)continue;
      if(!twoDoor&&Math.abs(a-split)<.0001){
        const [h,w]=cap(a);beam(panel,windowEdge,[side*W*.95,B,a*L],[side*w,h-.026,a*L],.079);
      }
    }
    for(const d of doors){
      const z=d.a+.17*(d.b-d.a),w=width(z);
      box(d.panel,chrome,side*(w+.012),B-.140,z*L,.036,.031,.16);
      // Narrow shut lines remain with the door when it opens.
      for(const edge of [d.a,d.b]){
        const w=width(edge),hi=top(edge),lo=Math.min(hi-.07,low(edge)),p=edge*L;
        const pts=[[side*w*.951,hi,p],[side*(w*1.022),hi-.11,p],[side*(w*1.003),lo+(hi-lo)*.66,p],[side*(w*.973),lo+(hi-lo)*.40,p],[side*w*.949,lo,p]];
        for(let k=1;k<pts.length;k++){
          const a=pts[k-1],b=pts[k],off=v=>[v[0],v[1],v[2]+.012];
          quad(d.panel,0x42484c,a,b,off(b),off(a));
        }
      }
    }
    if(id==="kcar_box"&&side<0)beam(s,trim,[side*W, B-.084,rearDoor*L],[side*W,B-.084,tail*L+.04],.025);
    if(!["truck_1t","kcar_box"].includes(id)){
      const z=id==="sedan_l"?-.52:id==="suv_c"?-.61:back+.04,q=cap(z),to=[side*q[1],q[0]-.058,z*L],from=[side*width(z-.07)*.948,B+.018,(z-.07)*L];
      beam(s,id==="suv_c"?chrome:windowEdge,from,to,id==="sedan_l"?.065:.052);
    }
    if(id!=="truck_1t"){
      for(const d of doors){
        // A different stamped character line on each door, following the actual panel when opened.
        const pts=[];
        for(let i=0;i<5;i++){
          const z=d.a+(d.b-d.a)*i/4,y=top(z),v=low(z),x=side*width(z);
          const frac=id==="sedan_c"?.56+.23*(1-Math.abs(z+.08)*1.7):id==="suv_mid"||id==="suv_c"?.52:.72;
          pts.push([x*.991,v+(y-v)*frac,z*L]);
        }
        for(let i=1;i<pts.length;i++){
          const a=pts[i-1],b=pts[i],low=p=>[p[0]-side*.019,p[1]-.038,p[2]];
          quad(d.panel,col,a,b,low(b),low(a));
          for(let k=d.panel.c.length-18;k<d.panel.c.length;k++)d.panel.c[k]*=.79;
        }
      }
    }
    const mirror=doors[0].panel;
    beam(mirror,trim,[side*W*.96,B+.015,frontDoor*L-.035],[side*(W+.045),B+.07,frontDoor*L-.044],.043);
    const mx=side*(W+.089),mz=frontDoor*L-.065;
    loft(mirror,col,[-.094,.009,.088].map((off,i)=>{const w=i===1?.098:.073,h=i===1?.056:.033;return [[mx-w,B+.089-h,mz+off],[mx-w,B+.089+h,mz+off],[mx+w,B+.089+h,mz+off],[mx+w,B+.089-h,mz+off]];}));
    const archColor=style.boxy?trim:col;
    for(const axle of [rearAxle,frontAxle]){
      for(let i=0;i<8;i++){
        // 아치 테두리는 그 높이의 옆판 바로 바깥(6 mm)에 붙인다. 예전엔 전폭 끝(W)에 떠서 아래쪽이 차체에서 8 cm까지 떨어졌다.
        const skin=(y,z)=>{const h=top(z/L),f=clamp((y-rocker)/(h-rocker)),k=f<.4?.913+.031*f/.4:f<.66?.944+.021*(f-.4)/.26:.965+.025*(f-.66)/.34;return width(z/L)*(k+.026)+.006;};
        const point=t=>{const y=R+(R+.062)*Math.sin(t),z=axle*L+(R+.062)*Math.cos(t);return [side*skin(y,z),y,z];};
        beam(s,archColor,point(i*Math.PI/8),point((i+1)*Math.PI/8),style.boxy?.066:.040);
      }
      wheel(s,side*(W-.091),R,axle*L,R,.20,side,id);
    }
    if(style.truck)box(s,trim,side*W*.95,rocker+.05,.46*L,.086,.07,.66);
    else box(s,trim,side*W*.94,rocker,0,.065,.066,Math.max(.4,(frontAxle-rearAxle)*L-2*R));
  }
  for(const d of doorData){
    const mesh=part(g,"door-"+d.idx,d.panel,d.pivot);
    mesh.userData.side=d.side;
    mesh.userData.mode=id==="kcar_box"&&d.idx===3?"slide":"swing";
  }
  // Closed bonnet and boot sections stop at the cabin; an open door reveals the cabin floor.
  for(let i=1;i<zz.length;i++){
    const a=zz[i-1],b=zz[i],mid=(a+b)/2;
    if(mid>tail&&mid<hood||style.truck&&mid<tail)continue;
    const cross=z=>{const w=width(z),h=top(z);
      const camber=Math.min(1,(1-Math.abs(z))/.16),fall=.027;
      return [[-w*.947,h,longitudinal(z)],[-w*.69,h+.035*camber,longitudinal(z,.69)],[0,h+(.039+fall)*camber,longitudinal(z,0)],[w*.69,h+.035*camber,longitudinal(z,.69)],[w*.947,h,longitudinal(z)]];};
    const r=cross(a),t=cross(b);for(let k=0;k<r.length-1;k++)quad(s,col,r[k],r[k+1],t[k+1],t[k]);
  }
  for(const end of [-1,1]){
    if(style.truck&&end<0)continue;
    const w=width(end),h=top(end),sections=[-1,-.69,0,.69,1];
    const row=(x,y,scale,dz)=>[x*w*scale,y,longitudinal(end,x)+end*dz];
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i],rows=[[rocker,.913,0],[rocker+(h-rocker)*.4,.944,0],[rocker+(h-rocker)*.66,.965,.001],[h-.11,.990,.002],[h,.947,0]];
      for(let k=1;k<rows.length;k++){
        if(id==="sedan_mid" && end===1 && k===4){
          // Cut the taxi light strip into the bumper itself. Its housing and
          // lens share edges with the paint, including the swept corners.
          const strip=(x,dy)=>{
            const low=row(x,...rows[k-1]), high=row(x,...rows[k]);
            const t=(.032+.046*x*x+dy)/.11;
            return low.map((p,i)=>p+(high[i]-p)*t);
          };
          let left=row(a,...rows[k-1]),right=row(b,...rows[k-1]);
          for(const [color,dy] of [[col,-.019],[windowEdge,-.009],[0xe5f4fd,.009],[windowEdge,.019]]){
            const l=strip(a,dy),r=strip(b,dy);
            quad(s,color,left,right,r,l);
            left=l;right=r;
          }
          quad(s,col,left,right,row(b,...rows[k]),row(a,...rows[k]));
        }else quad(s,k===1?trim:col,row(a,...rows[k-1]),row(b,...rows[k-1]),row(b,...rows[k]),row(a,...rows[k]));
      }
    }
  }
  box(s,trim,0,rocker+.035,(frontDoor+rearDoor)*L/2,W*1.80,.07,(frontDoor-rearDoor+.12)*L);
  box(s,trim,0,B-.165,(hood-.105)*L,W*1.61,.125,.27);
  const panel=part(g,"windscreen",windscreen);panel.material=laminatedGlass;
  for(const side of [-1,1]){
    const [y,w]=cap(hood);
    beam(s,trim,[side*w*.86,y+.011,(hood-.013)*L],[side*w*.21,y+.026,(hood-.045)*L],.020);
  }
  slots.forEach(([x,y,z])=>cushion(s,x,y,z,spec.id==="truck_1t"?.34:W*.43));
  const [x,y,z]=slots[0];const radius=.148;
  for(let i=0;i<9;i++){
    const p=a=>[x+radius*Math.cos(a),y+.36+radius*Math.sin(a),z+.35+Math.sin(a)*.032];
    beam(s,trim,p(i*2*Math.PI/9),p((i+1)*2*Math.PI/9),.026);
  }
  if(style.boxy&&id!=="kcar_box")for(const side of [-1,1]){
    const x=side*W*.69,ends=[back+.063,crown,front-.075];
    for(let i=1;i<ends.length;i++){
      const a=ends[i-1],b=ends[i],roof=z=>cap(z)[0]-.026;
      const atop=[x,roof(a)+.031,a*L],btop=[x,roof(b)+.031,b*L];
      const foot=(p,dir)=>[p[0],p[1]-.037,p[2]+dir*.055];
      beam(s,chrome,atop,btop,.034);
      if(i===1)beam(s,trim,foot(atop,-1),atop,.040);
      if(i===ends.length-1)beam(s,trim,foot(btop,1),btop,.040);
    }
  }
  if(style.boxy){
    // A pressed lip follows the top of the tailgate, with curved corners flush against the roof.
    const colors=id==="kcar_box"?col:rgb(col).clone().multiplyScalar(.78).getHex();
    const xEnd=cap(back)[1]*.99,sag=.044,z=back*L;
    for(let i=0;i<6;i++){
      const a=-1+i/3,b=a+1/3;
      const p=(x,t)=>[x*xEnd,cap(back)[0]-.003-sag*x*x-.023*t,z+.029-(1-.37*x*x)*.094*t];
      quad(s,colors,p(a,0),p(b,0),p(b,1),p(a,1));
    }
  }
  if(id===policeID){
    for(const side of [-1,1]){
      const lens=shape(),color=side>0?0xde333d:0x2363c5;
      box(s,color,side*.35,1.735,.04,.68,.10,.26);
      box(lens,color,side*.35,1.735,.04,.684,.103,.264);
      part(g,side>0?"patrol-red":"patrol-blue",lens).visible=false;
    }
  }else koreanFascia(id,s,W,L,top(1),top(-1),col,!!design);
  if(design)design.deck();
  for(const side of [-1,1]){
    // Lamp lenses turn the corner onto the fender. The side surface bows out over the tyre.
    const tailZ=-.90;
    const tailFace=(z,y)=>[side*width(z)*.992,top(z)+y,longitudinal(z)];
    quad(s,0x932635,tailFace(-.99,-.08),tailFace(-.99,-.16),tailFace(tailZ,-.118),tailFace(tailZ+.015,-.056));
    if(!style.truck){
      const va=[side*W*.57,top(.94)+.048,.94*L],vb=[side*W*.69,top(hood)+.046,hood*L];
      beam(s,col,va,vb,.021);
    }
  }
  if(id==="truck_1t"){
    (open?openBed:pack?packer:cargo)(s,W,L,H);
    box(s,0x31383e,0,.51,-L*.32,W*1.2,.19,L*1.28);
    for(const side of [-1,1]){
      box(s,trim,side*W*.86,.60,-L*.60,.22,.10,.83);
      box(s,0x7d8284,side*W*.77,.46,-.38,.22,.29,.54);
    }
  }
  // 경광등은 칠하지 않는 부품("beacon"): "body"면 paintNormals 반사 배율(옆 0.8, 위 1.09)로 색이 교통 셰이더 경광등 판별 범위(±0.03) 밖으로 나가 밤에도 켜지지 않았음
  // [BLDG-A] V43 지붕 경광등을 지붕 폭 가까이(반쪽 .76 m, 높이 .16 m)로 키우고 뒤 윗모서리에 빨강,파랑 등 한 쌍을 더함: 밤에 약해 보였음(gpu-a 1212-y 1).
  // 셰이더는 그대로(켜진 쪽 색,밝기는 셰이더가 정함), 빛나는 면적만 약 2배(경광등 면 0.885 -> 1.893 ㎡, 폭 1.1 -> 1.76 m). 왼쪽 빨강, 오른쪽 파랑(셰이더가 옆으로 번갈아 켬)
  if(amb){const bc=shape();box(bc,0xcb1919,-.4,H+.09,.1,.76,.16,.3);box(bc,0x2759c4,.4,H+.09,.1,.76,.16,.3);box(bc,0xcb1919,-(W-.22),H-.12,-L+.03,.3,.16,.06);box(bc,0x2759c4,W-.22,H-.12,-L+.03,.3,.16,.06);part(g,"beacon",bc);for(const side of [-1,1])box(s,0xd52b2b,side*(W+.004),B-.05,-.3,.012,.14,3);}
  if(id==="sedan_mid"){box(s,0xf6df92,0,H+.072,-.04,.42,.135,.18);box(s,trim,0,H+.02,-.04,.46,.04,.21);}
  part(g,"body",s);return slots;
}
// Each fascia is drawn in its own orthographic front elevation, then formed around the
// convex bumper. Thin lenses, radiator openings, intake vanes and the plated rims all
// have separate depths. This preserves the identity at oblique angles with a single material.
function koreanFascia(id,s,W,L,h,t,paint,design){
  const dark=0x161a1f, graphite=0x373d43, smoke=0x53616d, sil=0x9fadb6, ice=0xe5f4fd;
  const square=["kcar_box","suv_c","suv_mid"].includes(id);
  let back=false,depth=.043;
  // 앞뒤 판은 차체 끝면 바로 위(6 mm)에 붙인다. 겹 사이 깊이는 원래 값의 30%로 줄여 등과 그릴이 차체에서 떠 보이지 않게 한다.
  const SEAT=.006,RELIEF=.3;
  const point=(x,y)=>{
    const sign=back?-1:1,top=back?t:h;
    const bow=(square?.095:.16)*Math.min(1,Math.abs(x)/(.947*(square?.935:id==="truck_1t"?.955:.893)))**3;
    return [x*W,y*top,sign*(L-bow+SEAT+(depth-(back?.038:.043))*RELIEF)];
  };
  function polygon(c,points){
    const v=points.map(([x,y])=>point(x,y));for(let i=1;i<v.length-1;i++)tri(s,c,v[0],v[i],v[i+1]);
  }
  // Ruled strips follow the bumper curve even when almost two metres wide.
  function band(c,x0,x1,bot,top,z=0){
    const previous=depth;depth+=z;
    const steps=Math.max(1,Math.ceil(Math.abs(x1-x0)/.115));
    for(let i=0;i<steps;i++){
      const a=x0+(x1-x0)*i/steps,b=x0+(x1-x0)*(i+1)/steps;
      const val=(v,x)=>typeof v==="function"?v(x):v;
      polygon(c,[[a,val(bot,a)],[b,val(bot,b)],[b,val(top,b)],[a,val(top,a)]]);
    }
    depth=previous;
  }
  function trace(c,points,thick,z=0){
    depth+=z;
    for(let i=1;i<points.length;i++){
      const [ax,ay]=points[i-1],[bx,by]=points[i],n=Math.max(1,Math.ceil(Math.abs(ax-bx)/.14));
      const dx=(bx-ax)*W,dy=(by-ay)*(back?t:h),len=Math.hypot(dx,dy)||1;
      const nx=-dy/len*thick*.5/W,ny=dx/len*thick*.5/(back?t:h);
      for(let j=0;j<n;j++){
        const x=ax+(bx-ax)*j/n,y=ay+(by-ay)*j/n,xx=ax+(bx-ax)*(j+1)/n,yy=ay+(by-ay)*(j+1)/n;
        quad(s,c,point(x-nx,y-ny),point(xx-nx,yy-ny),point(xx+nx,yy+ny),point(x+nx,y+ny));
      }
    }
    depth-=z;
  }
  function mirrored(fn){for(const side of [-1,1])fn(side);}
  function flank(k,c,points,z=0){depth+=z;polygon(c,points.map(([x,y])=>[k*x,y]));depth-=z;}
  function lamps(k,points,width=.026){
    trace(0x7b95a6,points.map(([x,y])=>[k*x,y]),width*1.6,.063);
    trace(ice,points.map(([x,y])=>[k*x,y]),width,.069);
  }
  function plate(y,taxi=false){
    const v=point(0,y),z=v[2]+(back?-.012:.012);
    box(s,trim,0,v[1],z,.385,.095,.018);
    box(s,taxi?0xf3ce6b:0xe0e4df,0,v[1],z+(back?-.006:.006),.36,.079,.014);
    if(design){
      // The embossed marks only need their visible front faces.
      for(let i=-3;i<=3;i++){
        const x=i*.036, w=i===-1?.013:.007, y=v[1], d=z+(back?-.0135:.0135);
        quad(s,0x34414a,[x-w,y-.018,d],[x+w,y-.018,d],[x+w,y+.018,d],[x-w,y+.018,d]);
      }
    }else for(let i=0;i<7;i++)box(s,0x34414a,(i-3)*.036,v[1],z+(back?-.0135:.0135),i===2?.026:.014,.035,.005);
  }
  function grille(w,low,high,pattern){
    const shrink=x=>(Math.max(0,Math.abs(x)/w-.80)/.20)**2;
    band(dark,-w,w,x=>low+.048*shrink(x),x=>high-.044*shrink(x),.007);
    depth+=.023;
    if(pattern==="mesh"){
      const dx=.095,dy=.056;
      for(let j=0;j<Math.floor((high-low-.06)/dy);j++){
        const y=low+.035+dy*j;
        for(let i=0;i<Math.floor(2*w/dx)-1;i++){
          const x=-w+.065+i*dx+(j%2)*dx*.46;
          if(y<low+.035+.045*shrink(x)||y>high-.035-.045*shrink(x))continue;
          polygon(j%2?0x87919a:0x6b7680,[[x,y+dy*.44],[x+dx*.45,y],[x+dx*.87,y+dy*.44],[x+dx*.44,y+dy*.22]]);
        }
      }
    }else if(pattern==="vanes"&&!(design&&id.startsWith("sedan"))){
      for(let j=1;j<=3;j++)band(graphite,-w*.92,w*.92,low+(high-low)*j/4,low+(high-low)*j/4+.014);
    }
    depth-=.023;
  }
  if(id==="sedan_c"){
    // Upper brow and dark corner pods read independently of the trapezoid below.
    band(0x253044,-.79,.79,.845,.881,.013);
    grille(.77,.30,.752,"vanes");
    mirrored(k=>{
      flank(k,graphite,[[.58,.75],[.79,.88],[.87,.73],[.83,.43],[.69,.44],[.57,.62]],.038);
      flank(k,0x141c29,[[.61,.728],[.79,.832],[.82,.77],[.79,.53],[.67,.54]],.042);
      lamps(k,[[.43,.866],[.705,.868],[.863,.952]],.024);
      lamps(k,[[.67,.708],[.752,.729]],.023);
      flank(k,paint,[[.56,.30],[.83,.31],[.84,.49],[.69,.49]],.042);
    });
    plate(.55);
  }else if(id==="sedan_l"){
    // Wide oval diamond intake, low bright lip and uninterrupted horizon lamp.
    const limit=x=>Math.max(0,(Math.abs(x)-.69)/.15)**2;
    band(sil,-.85,.85,x=>.26+.115*limit(x),x=>.751-.122*limit(x),.008);
    depth+=.018;grille(.828,.284,.73,"mesh");depth-=.018;
    band(dark,-.86,.86,x=>.852+.035*limit(x),x=>.896+.035*limit(x),.017);
    trace(ice,[[-.86,.912],[-.61,.866],[0,.858],[.61,.866],[.86,.912]],.021,.038);
    plate(.51);
  }else if(id==="sedan_mid"){
    grille(.77,.29,.79,"vanes");
    mirrored(k=>{
      flank(k,0x293038,[[.55,.78],[.78,.841],[.88,.77],[.86,.52],[.74,.48]],.042);
      for(let n=0;n<3;n++)flank(k,smoke,[[.631+n*.047,.727],[.65+n*.046,.758],[.68+n*.046,.743],[.652+n*.046,.704]],.054);
      trace(sil,[[k*.57,.78],[k*.73,.45],[k*.835,.329]],.039,.063);
      flank(k,paint,[[.62,.314],[.85,.30],[.88,.35],[.72,.438]],.055);
    });plate(.57,true);
  }else if(id==="suv_c"){
    // Long body-colour plinth above the skid plate, DRLs turning vertically at the corners.
    band(0x453f38,-.85,.85,.844,.875,.015);
    band(0x605f58,-.81,.81,.740,.760,.017);
    grille(.84,.56,.698,"plain");
    grille(.69,.267,.449,"vanes");
    mirrored(k=>{
      flank(k,trim,[[.59,.695],[.77,.90],[.86,.944],[.88,.79],[.814,.48],[.726,.48]],.034);
      lamps(k,[[.12,.863],[.63,.866],[.806,.899],[.74,.672]],.025);
      flank(k,sil,[[.49,.56],[.77,.56],[.84,.337],[.69,.352],[.61,.462]],.048);
      flank(k,0x38434c,[[.72,.595],[.82,.642],[.806,.49],[.72,.484]],.058);
    });plate(.59);
  }else if(id==="suv_mid"){
    grille(.73,.59,.894,"mesh");
    grille(.63,.27,.47,"vanes");
    mirrored(k=>{
      flank(k,0x191f26,[[.604,.907],[.844,.931],[.856,.538],[.797,.456],[.64,.516]],.040);
      for(let j=0;j<3;j++)flank(k,smoke,[[.681,.827-j*.095],[.755,.844-j*.095],[.755,.775-j*.095],[.683,.764-j*.095]],.056);
      lamps(k,[[.43,.887],[.799,.898],[.793,.555],[.757,.494]],.030);
      flank(k,sil,[[.44,.28],[.78,.288],[.81,.416],[.70,.405],[.655,.344],[.47,.339]],.045);
    });plate(.52);
  }else if(id==="kcar_box"){
    // Rounded blank upper panel and two separate graphite, C-shaped lamp housings.
    const v=x=>Math.max(0,(Math.abs(x)-.46)/.18);
    band(0x373e40,-.67,.67,x=>.611+.038*v(x),x=>.898-.026*v(x),.015);
    band(paint,-.644,.644,x=>.631+.044*v(x),x=>.882-.039*v(x),.028);
    for(const y of [.686,.735,.782])band(0x7e8c87,-.48,.48,y,y+.011,.043);
    mirrored(k=>{
      flank(k,dark,[[.57,.895],[.759,.97],[.853,.912],[.855,.641],[.734,.571],[.572,.572],[.615,.712]],.038);
      flank(k,smoke,[[.642,.857],[.746,.914],[.795,.859],[.779,.727],[.654,.727]],.054);
      lamps(k,[[.605,.598],[.744,.622],[.808,.706],[.815,.849],[.763,.919]],.031);
      trace(chrome,[[k*.621,.665],[k*.749,.688]],.022,.061);
    });
    grille(.71,.28,.466,"mesh");plate(.535);
  }else{
    // The 1-ton truck's narrow cab face, tall wrapped lenses and full-width grey bumper.
    band(0x747a7c,-.88,.88,.29,.456,.02);
    grille(.49,.456,.61,"vanes");
    mirrored(k=>{
      flank(k,trim,[[.55,.91],[.72,.997],[.855,.908],[.826,.64],[.728,.55],[.587,.599]],.026);
      flank(k,chrome,[[.608,.883],[.728,.941],[.794,.864],[.762,.69],[.657,.636],[.59,.689]],.043);
      flank(k,ice,[[.618,.84],[.728,.915],[.76,.85],[.712,.723],[.627,.703]],.055);
      flank(k,0xe4a548,[[.603,.674],[.751,.73],[.73,.661],[.611,.633]],.059);
      lamps(k,[[.663,.371],[.788,.383]],.041);
    });plate(.47,true);
  }
  if(design)intake(id,{flank,trace,lamps});
  // No maker badges: real brand emblems are left off the stamped face.
  function badge(){}
  badge(id==="kcar_box"?.78:id==="truck_1t"?.80:.962);
  back=true;depth=.038;
  if(id==="truck_1t")return;
  if(id==="kcar_box"){
    mirrored(k=>{
      flank(k,0x292b31,[[.59,.99],[.81,.98],[.90,.90],[.89,.77],[.81,.60],[.60,.59]],.018);
      const hook=[[.61,.95],[.74,.95],[.781,.916],[.781,.669],[.744,.624],[.61,.624]];
      trace(red,hook.map(([x,y])=>[k*x,y]),.032,.047);
      for(const y of [.66,.826])flank(k,0xa82e35,[[.633,y],[.716,y],[.731,y+.081],[.638,y+.081]],.044);
      for(const y of [.757,.782])trace(sil,[[k*.603,y],[k*.81,y],[k*.856,y+.014]],.014,.052);
    });
  }else if(id==="suv_mid"){
    mirrored(k=>{
      flank(k,0x392c34,[[.56,.979],[.83,.968],[.858,.938],[.851,.61],[.76,.60],[.75,.872],[.686,.87],[.68,.591],[.59,.595]],.024);
      trace(red,[[k*.60,.945],[k*.676,.934],[k*.672,.619]],.032,.051);
      trace(red,[[k*.707,.944],[k*.81,.931],[k*.812,.626]],.034,.051);
    });
    band(0x3c4145,-.83,.83,.29,.37,.022);
    band(sil,-.72,.72,.295,.319,.035);
  }else if(id==="suv_c"||id==="sedan_c"){
    mirrored(k=>{
      const x=id==="sedan_c"?.70:.74;
      flank(k,0x452d33,[[x-.11,.94],[x+.10,.92],[x+.105,.66],[x+.015,.583],[x-.06,.65]],.012);
      trace(red,[[k*(x-.07),.92],[k*(x+.066),.904],[k*(x+.059),.641]],.037,.04);
    });
  }else{
    trace(0x482c32,[[-.84,.89],[-.72,.84],[0,.817],[.72,.84],[.84,.89]],.063,.018);
    trace(red,[[-.84,.89],[-.72,.84],[0,.817],[.72,.84],[.84,.89]],.026,.043);
    if(id==="sedan_mid")mirrored(k=>trace(red,[[k*.79,.868],[k*.79,.686]],.031,.04));
  }
  if(design)valance(id,{trace,flank});
  // The tailgate recess, low reflectors and badge should still read at a rear quarter angle.
  badge(id==="sedan_l"||id==="sedan_mid"?.739:.858);
  if(square)band(graphite,-.272,.272,.47,.641,.016);
  mirrored(k=>trace(0x9b3034,[[k*.66,.343],[k*.80,.350]],.020,.042));
  plate(.57,id==="sedan_mid");
}
function cargo(s,W,L,H){
  const front=.19*L,rear=-.985*L,low=.83,top=2.54,z=(front+rear)/2,d=front-rear;
  box(s,0xe2e4e2,0,(low+top)/2,z,W*1.99,top-low,d);
  for(const side of [-1,1]){
    for(let i=0;i<3;i++)box(s,0xc7ad68,side*(W+.012),low+.080,rear+(i+.55)*d/3,.018,.04,.19);
    for(const y of [low+.04,top-.04])box(s,chrome,side*W,y,z,.038,.065,d);
    for(const p of [front-.04,rear+.04])box(s,chrome,side*W,(low+top)/2,p,.04,top-low,.074);
    for(let j=0;j<4;j++)box(s,0xc4cccd,side*(W+.005),(low+top)/2,rear+d*(j+1)/5,.016,top-low-.13,.023);
    box(s,chrome,side*.35,(low+top)/2,rear-.025,.032,top-low-.125,.045);
    box(s,trim,side*.36,1.30,rear-.051,.18,.040,.038);
    box(s,red,side*.64,.65,rear-.015,.18,.105,.05);
  }
  box(s,trim,0,(low+top)/2,rear-.01,.015,top-low,.018);
}
// 1톤 화물차 낮은 적재함: 바닥판, 알루미늄 옆,뒷문(가로 골 2줄, 기둥 3개), 앞판과 운전석 뒤 보호대 틀
function openBed(s,W,L){
  const front=.19*L,rear=-.985*L,z=(front+rear)/2,d=front-rear,alu=0xc6cbcf,rib=0x8f969b,lo=.83,hi=1.27,m=(lo+hi)/2;
  box(s,0x55595c,0,lo+.03,z,W*1.99,.07,d);
  for(const side of [-1,1]){
    box(s,alu,side*(W-.02),m,z,.04,hi-lo,d);
    for(const y of [lo+.15,hi-.12])box(s,rib,side*(W+.004),y,z,.012,.028,d);
    for(let i=0;i<4;i++)box(s,rib,side*(W+.006),m,rear+.03+i*(d-.06)/3,.03,hi-lo+.02,.05);
    box(s,rib,side*W*.9,(hi+2.)/2,front-.05,.05,2.-hi,.05);
    box(s,red,side*.64,.65,rear-.015,.18,.105,.05);
  }
  box(s,alu,0,m,rear+.02,W*1.99,hi-lo,.04);
  for(const y of [lo+.15,hi-.12])box(s,rib,0,y,rear-.004,W*1.99,.028,.012);
  box(s,alu,0,(lo+1.62)/2,front-.03,W*1.99,1.62-lo,.05);
  box(s,rib,0,1.98,front-.05,W*1.84,.05,.05);
  for(let i=1;i<4;i++)box(s,rib,(i/2-1)*W*.9,(1.62+1.98)/2,front-.05,.03,.36,.03);
}
// 압축 수거차 적재함: 모서리를 깎은 단면을 앞뒤로 이은 몸통, 아래가 비스듬히 올라간 뒤 문짝, 어두운 투입구, 유압 실린더, 뒤 발판
function packer(s,W,L){
  const ring=(z,y0,y1,w=W*.99)=>[[-w,y0,z],[-w,y1-.22,z],[-w*.8,y1,z],[w*.8,y1,z],[w,y1-.22,z],[w,y0,z]].reverse();
  const f=.19*L,r=-.8*L,e=-1.05*L,body=0xf2f4f7,dk=0x1c1f22,mt=0x6c7378;
  loft(s,body,[ring(f,.83,2.18),ring(r,.83,2.24)]);
  loft(s,body,[ring(r,.83,2.3,W),ring(r-.25,.9,2.28,W),ring(e,1.25,2.12,W*.97)]);
  quad(s,dk,[-W*.7,1.0,e-.06],[W*.7,1.0,e-.06],[W*.72,1.5,e+.005],[-W*.72,1.5,e+.005]);
  box(s,mt,0,.86,r,W*2.02,.06,.06);
  for(const side of [-1,1]){
    box(s,mt,side*(W+.01),1.5,(f+r)/2,.02,.05,f-r);
    beam(s,0x9aa1a6,[side*(W+.04),1.0,r+.1],[side*(W+.04),2.05,r-.32],.07);
    box(s,red,side*.72,1.14,e+.02,.12,.18,.05);
  }
  box(s,mt,0,.6,e+.12,W*1.7,.05,.32);
}
// Smooth small changes of panel curvature while retaining the stamped creases. Shared
// vertices are grouped once per vehicle; frames and narrow lamp strips keep sharp normals.
function paintNormals(model){
  const threshold=Math.cos(Math.PI/(model.name==="scooter_125" ? 3.6 : 5.6));
  for(const part of model.children){
    const g=part.geometry;if(!g?.attributes.normal||!g.attributes.color)continue;
    const pos=g.attributes.position,norm=g.attributes.normal,rgb=g.attributes.color,pool=new Map();
    const next=new Int32Array(pos.count);
    // Three signed 17-bit quantized coordinates fit exactly in a JS number. Keep
    // the original keys for any future part exceeding this local coordinate range.
    for(let i=pos.count-1;i>=0;i--){
      const x=Math.round(pos.getX(i)*5000),y=Math.round(pos.getY(i)*5000),z=Math.round(pos.getZ(i)*5000);
      const key=x>=-65536&&x<65536&&y>=-65536&&y<65536&&z>=-65536&&z<65536
        ? ((x+65536)*131072+y+65536)*131072+z+65536 : x+","+y+","+z;
      next[i]=pool.get(key)??-1;pool.set(key,i);
    }
    const dst=new Float32Array(norm.count*3),paint=part.name==="body"||part.name.startsWith("door-");
    for(const first of pool.values()){
      for(let i=first;i>=0;i=next[i]){
        const ax=norm.getX(i),ay=norm.getY(i),az=norm.getZ(i);
        let x=ax,y=ay,z=az;
        for(let j=first;j>=0;j=next[j]){
          if(j===i)continue;
          const bx=norm.getX(j),by=norm.getY(j),bz=norm.getZ(j);
          if(ax*bx+ay*by+az*bz>threshold){x+=bx;y+=by;z+=bz;}
        }
        const inv=1/(Math.sqrt(x*x+y*y+z*z)||1);
        dst[3*i]=x*inv;dst[3*i+1]=y*inv;dst[3*i+2]=z*inv;
        // Soft sky and pavement reflection on broad painted panels, even for distant instancing.
        if(paint){
          const slope=Math.abs(y*inv),reflect=.80+.29*Math.min(1,slope*2.2)+.075*Math.exp(-((slope-.12)**2)/.002);
          rgb.setXYZ(i,rgb.getX(i)*reflect,rgb.getY(i)*reflect,rgb.getZ(i)*(reflect+.018));
        }
      }
    }
    g.setAttribute("normal",new T.BufferAttribute(dst,3));
  }
}
// 2026-12-10 구급차, 소방차 (public/carjack 출동 임무). 같은 절차 도구(box, beam, wheel)로 만든 일반형 차량이며 특정 제조사 모델을 본뜨지 않는다.
// 경광등은 em-red, em-blue 이름의 별도 부품이라 런타임이 번갈아 켜고 끈다.
const emRed=0xff2a2a,emBlue=0x2a6bff;
// 2026-12-12 지방 화물(교통 종류 container, mixer; truck_1t 키에 finish "container"/"mixer"): 일반 모양, 상표,글자 없음, 치수 추정.
// 정점색은 흰,회색,검정만 쓰고 차 색은 인스턴스 색이 칠한다(교통 셰이더의 버스 창,꼬리등 판정 색을 피함: 유리는 짙은 무채색).
const fGlass=0x2c3338;
// 운전석(+x) 옆면만 문 구멍을 남기고 판 3장(아래, 뒤, 앞)으로 막는다. 구멍 안은 짙은 실내 벽과 문턱.
const rectX=(s,col,x,y0,y1,za,zb)=>quad(s,col,[x,y0,za],[x,y1,za],[x,y1,zb],[x,y0,zb]);
// Keep the patrol, doors and beacons usable while the detailed exterior downloads.
const policeID="police_ev",pendingPolice=new Set(),fleetScript=globalThis.document?.currentScript?.src;
let loadingPolice=false,retryDelay=1000;
function template(id,finish){
  const spec=specs[id];if(!spec)throw new RangeError("Unknown campus vehicle "+id);
  const key=id+":"+(id===policeID?"default":finish??"default")+level;let root=cache.get(key);if(root)return root;
  root=new T.Group();root.name=id;root.userData.fleetId=id;
  let slots;
  const car=isCar(id,finish); // 승용차와 긴급차(cars.js)는 법선과 음영을 스스로 갖는다
  if(car)slots=buildCar(id,root,spec,finish,{shape,tri,quad,beam,box,part,seatList,specs,plain:level==='~plain'});
  else if(id==="shuttle"&&/^city/.test(finish))slots=Buses.shuttle(root,spec,finish,{part:solidPart,seatList,...FleetShuttle,city:true,fine:finish==="city-fine"});
  else if(id==="shuttle"&&finish==="coach")slots=Buses.coach(root,{part:solidPart});
  // 노선 종류별 버스(scripts/bake-bus-forms.mjs): 광역버스, 2층 광역버스, 짧은 마을버스
  else if(id==="shuttle"&&finish==="metro")slots=Buses.coach(root,{part:solidPart,route:true});
  else if(id==="shuttle"&&finish==="police")slots=Buses.coach(root,{part:solidPart,police:true}); // 경찰 기동대 버스
  else if(id==="shuttle"&&finish==="double")slots=doubleDeck(root,{part:solidPart});
  else if(id==="shuttle"&&finish==="village")slots=Buses.shuttle(root,spec,finish,{part:solidPart,seatList,...FleetShuttle,gates:Buses.SHORT.gates,city:true,fine:!level,Q:Buses.SHORT});
  else if(id==="shuttle")slots=Buses.shuttle(root,spec,finish,{part:solidPart,seatList,...FleetShuttle});
  else if(id==="scooter_125")slots=scooter(root,finish,{shape,part,tri,quad});
  else if(WORK[finish])slots=WORK[finish](root,{part:solidPart});
  else if(id==="firetruck")slots=Trucks.firetruck(root,spec,finish,{part:solidPart});
  else if(id==="swat")slots=swat(root,spec,finish,{part:solidPart});
  else if(id==="truck_1t"){const [q,w]=lightTruck(root,finish,seatList,spec,{part:solidPart,far:level==="~far"});w.material=laminatedGlass;slots=q;}
  root.userData.seats=slots;
  if(!car&&!solidRoots.has(root))paintNormals(root);
  if(root.userData.thin)thin(root);
  root.traverse(o=>{if(o.isMesh)o.userData.sharedGeo=true;});
  cache.set(key,root);return root;
}
let prepareDoorBatch;
const waitingDoors=[];
function enableDoorBatches(prepare){
  prepareDoorBatch=prepare;
  return waitingDoors.splice(0);
}
function batchDoorDamage(root,damaged){
  const r=localRigs.get(root);
  if(!r?.restModel||r.damaged===damaged)return;
  r.damaged=damaged;r.refreshDoors?.(r);
}
function create(id,finish,batchDoors=false){
  const source=template(id,finish),model=source.clone(true);
  // Police door decals move on their named parent and the patrol can upgrade in flight.
  if(batchDoors&&id!==policeID&&id!=="scooter_125"){
    const r=rig(model);r.restModel=source;
    if(prepareDoorBatch)prepareDoorBatch(r);
    else if(typeof WeakRef==="function")waitingDoors.push(new WeakRef(r));
  }
  return model;
}
// detail: 트럭, 버스, 작업차의 일반("~std"), 멀리("~far") 버전
// 부품을 나눈 채로 그린 일반("~std"), 멀리("~far") 형상. 직접 모는 트럭과 버스의 가벼운 파일(light-cars.js)에 쓴다
function createLevel(id,detail,finish){level=detail;try{return template(id,finish).clone(true);}finally{level="";}}
function parkedGeometry(id,finish,detail=""){
  if(detail){level=detail;try{return parkedLevel(id,finish);}finally{level="";}}
  return parkedLevel(id,finish);
}
function parkedLevel(id,finish){
  const key=id+":"+(id===policeID?"default":finish??"default")+level;if(parkedCache.has(key))return parkedCache.get(key);
  const model=template(id,finish),meshes=[],v=new T.Vector3(),rotation=new T.Matrix3();
  let count=0;
  model.updateMatrixWorld();
  model.traverseVisible(o=>{
    // 불투명 유리라 실내는 보이지 않는다. 길거리 버스에는 싣지 않는다
    if(!o.isMesh||!o.geometry.attributes.color||o.name==="shuttle-interior")return;
    meshes.push(o);count+=o.geometry.index?.count??o.geometry.attributes.position.count;
  });
  // The distant parking index addresses this exact expanded vertex order.
  const positions=new Float32Array(count*3),colors=new Float32Array(count*3),normals=new Float32Array(count*3);
  let offset=0;
  for(const mesh of meshes){
    const {index,attributes}=mesh.geometry,{position,color,normal}=attributes;
    rotation.getNormalMatrix(mesh.matrixWorld);
    const vertices=index?.count??position.count;
    for(let j=0;j<vertices;j++,offset+=3){
      const i=index?index.getX(j):j;
      v.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
      positions[offset]=v.x;positions[offset+1]=v.y;positions[offset+2]=v.z;
      colors[offset]=color.getX(i);colors[offset+1]=color.getY(i);colors[offset+2]=color.getZ(i);
      v.fromBufferAttribute(normal,i).applyNormalMatrix(rotation);
      normals[offset]=v.x;normals[offset+1]=v.y;normals[offset+2]=v.z;
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute("position",new T.BufferAttribute(positions,3));geo.setAttribute("color",new T.BufferAttribute(colors,3));
  geo.setAttribute("normal",new T.BufferAttribute(normals,3));geo.computeBoundingSphere();
  parkedCache.set(key,geo);return geo;
}
function parked(id,finish){
  const m=new T.Mesh(parkedGeometry(id,finish),surface);m.name=id;m.userData.fleetId=id;m.castShadow=true;m.receiveShadow=true;return m;
}
function rig(root){
  if(!root)return null;
  let record=localRigs.get(root);if(record)return record;
  const model=root.userData.fleetId?root:root.getObjectByProperty?.("name",root.userData.model);
  if(!model||!specs[model.userData.fleetId]||!model.userData.seats)return null;
  record=localRigs.get(model);
  if(!record){
    record={model,id:model.userData.fleetId,parts:new Map(model.children.map(o=>[o.name,o]))};
    localRigs.set(model,record);
  }
  if(root!==model)localRigs.set(root,record);
  return record;
}
function doorIndex(id,index){
  if(id==="truck_1t"&&index===2)return 1;
  if(id==="roadster_open"||id==="roadster"||id==="cab_2s")return index%2;
  if(id==="suv_mid"&&index>=4)return 2+index%2;
  return index>3?3:index;
}
// Different seats can share a physical door, particularly in the shuttle and the 1-ton truck.
function doorKey(root,index){
  const r=rig(root);if(!r||r.id==="scooter_125")return null;
  return r.id==="shuttle"?Number(index>=10):doorIndex(r.id,index);
}
// A dihedral hinge rotates about a fixed, tilted pin at the foot of the A-pillar.
const wingAxes={
  cab_2s:[1,-1].map(side=>new T.Vector3(.71,-side*.58,side*.13).normalize()),
  roadster:[1,-1].map(side=>new T.Vector3(.91,-side*.46,side*.15).normalize())
};
function door(root,index,fraction){
  const r=rig(root);if(!r)return;const f=clamp(fraction);
  const bus=r.id==="shuttle",key=bus?Number(index>=10):doorIndex(r.id,index);
  const p=bus?null:r.parts.get("door-"+key);
  if(!bus&&!p)return;
  if(r.restModel){
    const open=r.openDoors||0,bit=1<<key;
    r.openDoors=f?open|bit:open&~bit;
    if(r.openDoors!==open)r.refreshDoors?.(r);
  }
  if(bus){
    for(const side of [-1,1])r.parts.get("bus-door-"+key+"-"+side).rotation.y=-side*f*1.33;
    return;
  }
  const side=p.userData.side;
  if(p.userData.mode==="slide"){
    p.userData.rest??=p.position.toArray();p.position.x=p.userData.rest[0]+side*Math.min(1,f*5)*.077;
    p.position.z=p.userData.rest[2]-.83*f;
  }else if(p.userData.mode==="butterfly"){
    p.quaternion.setFromAxisAngle(wingAxes[r.id][side>0?0:1],f*(r.id==="cab_2s"?1.30:1.36));
  }else p.rotation.y=-side*f*1.12;
}
function seat(root,index=0){
  const r=rig(root),p=r?.model.userData.seats[index];return p?new T.Vector3(...p):null;
}
function entry(root,index=0){
  const r=rig(root);if(!r)return null;
  const spec=specs[r.id],w=spec.width/2;
  if(r.id==="shuttle"){const [a,b]=FleetShuttle.gates[index>=10?1:0];return new T.Vector3(-1.47,.29,(a+b)/2);}
  if(r.id==="scooter_125")return new T.Vector3(w+.21,0,index?-.30:.11);
  const p=r.parts.get("door-"+doorIndex(r.id,index));if(!p)return null;
  if(p.userData.mode==="butterfly")return new T.Vector3(p.userData.side*(w+.33),0,seat(root,index).z);
  const hinge=p.userData.rest||template(r.id).getObjectByName(p.name).position.toArray();
  return new T.Vector3(p.userData.side*(w+.24),0,hinge[2]-(r.id==="truck_1t"?.52:.61));
}
function roof(root,fraction){
  const r=rig(root),p=r?.parts.get("soft-top");if(!p)return;
  const f=clamp(fraction);p.userData.rest??=p.position.toArray();
  p.rotation.x=.42*Math.sin(f*Math.PI);p.scale.y=1-.97*f;p.scale.z=1-.90*f;
  p.position.z=p.userData.rest[2]-.16*f;p.position.y=p.userData.rest[1]-.12*f;p.visible=f<.996;
}
function thrust(root,liftPower,boost=false,dt){
  const r=rig(root),assembly=r?.parts.get("thrusters");if(!assembly)return;
  const now=performance.now(),elapsed=dt??Math.min(.10,(now-(r.thrusterTime??now-16))/1000);
  r.thrusterTime=now;
  FleetRoadster.fans(r.model,liftPower,elapsed);
  const target=liftPower>0?1:0;
  r.deploy=clamp((r.deploy||0)+Math.sign(target-(r.deploy||0))*Math.min(Math.abs(target-(r.deploy||0)),elapsed*3.4));
  assembly.visible=r.deploy>0;
  for(const bell of assembly.children){
    const side=bell.userData.side;
    bell.rotation.z=side*(-1.47+1.82*r.deploy);
    const jet=bell.children[0];jet.visible=liftPower>0&&r.deploy>.15;
    jet.scale.y=(.30+.85*liftPower)*r.deploy;
  }
  for(const bell of r.parts.get("boost-nozzles").children){
    const jet=bell.children[0];jet.visible=boost;jet.scale.y=1.75;
  }
}
const occupantModels=new Map();
function occupant(root,index,visible){
  const r=rig(root),p=seat(root,index);if(!r||!p)return;
  const key="occupant-"+index;let m=r.parts.get(key);
  if(!m&&visible){
    const typ=(r.id==="scooter_125"?"bike":"car")+":"+index%4;
    if(!occupantModels.has(typ)){
      const s=shape();human(s,0,0,0,index,r.id==="scooter_125");occupantModels.set(typ,geometry(s));
    }
    m=new T.Mesh(occupantModels.get(typ),surface);m.name=key;m.position.copy(p);m.castShadow=true;m.userData.pillion=true;
    r.model.add(m);r.parts.set(key,m);
  }
  if(m)m.visible=!!visible;
}
export { specs, create, createLevel, parked, parkedGeometry, enableDoorBatches, batchDoorDamage, door, doorKey, roof, thrust, occupant, seat, entry };
export default { specs, create, createLevel, parked, parkedGeometry, enableDoorBatches, batchDoorDamage, door, doorKey, roof, thrust, occupant, seat, entry };
