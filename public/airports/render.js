import {batch} from './geometry.js';
import {cityPoster} from './lounge.js';
import {gateDisplays} from './displays.js';
import {boarding,jetX,hallHalf,elbow,sill} from './boarding.js';
import {terminalInterior} from './terminal.js';
import {cabinMesh} from './cabin.js';
import {gimpoIntl} from './gimpo-intl.js';
import { point, distance, local } from './layout.js';
import { hubPlan } from './hubs.js';
import { clock } from './service.js';
import { hubStand, hubScene } from './hub-scene.js';

function aggregate(T) {
  const size=256, data=new Uint8Array(size*size*4);
  let seed=17;
  for(let i=0;i<data.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const k=183+(seed>>>26);
    data[i]=data[i+1]=data[i+2]=k;
    data[i+3]=255;
  }
  const tex=new T.DataTexture(data,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipmapLinearFilter;
  tex.generateMipmaps=true;
  tex.needsUpdate=true;
  return tex;
}

export function buildAirport(T,scene,collider,field,time) {
  const root=new T.Group(), standsAt=[], boxes=[], lights=[], colours=[];
  root.name='airport-'+field.code;
  root.position.set(field.strips[0].x,field.y,field.strips[0].z);
  const mat=options=>new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.84,...options});
  // The pavement lies 5 cm above graded ground. From the air the depth buffer
  // cannot tell them apart, so the pavement and then its paint are pulled forward.
  // Pavement writes no depth: later layers (taxiway, runway) cover earlier ones.
  const lift=k=>({polygonOffset:true,polygonOffsetFactor:-k,polygonOffsetUnits:-8*k});
  const paving=batch(T,root,mat({map:aggregate(T),depthWrite:false,...lift(1)}));
  const paintMat=mat(lift(2)), glassMat=mat({metalness:.32,roughness:.19,emissive:0x102437});
  const paint=batch(T,root,paintMat);
  let trim=paint, glass;
  const shine=glass=batch(T,root,glassMat);
  const panes=batch(T,root,mat({transparent:true,opacity:.26,depthWrite:false}));
  const light=batch(T,root,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  const white=0xf3f2e7, yellow=0xfac343;
  const pt=(s,d,k,y)=>[s.x-root.position.x+d*s.u-k*s.v,y,s.z-root.position.z+d*s.v+k*s.u];
  const corners=(s,d,k,len,w,y)=>[
    pt(s,d-len/2,k-w/2,y), pt(s,d-len/2,k+w/2,y),
    pt(s,d+len/2,k+w/2,y), pt(s,d+len/2,k-w/2,y)];
  function flat(s,d,k,len,w,y,c,b=paint) {
    b.quad(...corners(s,d,k,len,w,y),c,len/7,w/7);
  }
  function box(t,d,k,len,w,base,h,c,b=trim,solid=false) {
    const bottom=corners(t,d,k,len,w,base),top=corners(t,d,k,len,w,base+h);
    b.quad(...top,c);
    if(base>0)b.quad(bottom[3],bottom[2],bottom[1],bottom[0],c);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      b.quad(bottom[i],bottom[j],top[j],top[i],c);
    }
    if(!solid) return;
    const xs=bottom.map(p=>p[0]+root.position.x),zs=bottom.map(p=>p[2]+root.position.z);
    boxes.push({x0:Math.min(...xs),x1:Math.max(...xs),z0:Math.min(...zs),z1:Math.max(...zs),
      pts:new Float32Array(xs.flatMap((x,i)=>[x,zs[i]])),top:field.y+base+h});
  }
  function lamp(r,d,k,h,c) {
    lights.push(...pt(r,d,k,h));
    const col=new T.Color(c);
    colours.push(col.r,col.g,col.b);
  }
  // A single atlas for reciprocal identifiers and the bilingual gate boards.
  const canvas=document.createElement('canvas');
  // Up to four cells per runway (two numbers and two suffixes),
  // plus eighteen per terminal, including signs facing arriving passengers. A big terminal
  // needs only its name here: the signs inside are drawn by hub-build.js.
  canvas.width=1024;
  canvas.height=128*(2*field.strips.length+field.terminals.reduce((n,t)=>n+(t.big?2:t.plan?10:9),0));
  const ctx=canvas.getContext('2d');
  const atlas=new T.CanvasTexture(canvas);
  atlas.colorSpace=T.SRGBColorSpace;
  atlas.anisotropy=4;
  const lp=[],luv=[],li=[];
  let n=0;
  function label(text,points,board=false) {
    const row=n++,x=(row%2)*512,y=Math.floor(row/2)*128;
    if(board) {ctx.fillStyle='#123553';ctx.fillRect(x,y,512,128);}
    ctx.fillStyle='#f8f7ed';ctx.font=board?'bold 51px sans-serif':'bold 118px monospace';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(text,x+256,y+65,500);
    const width=board?508:Math.ceil(ctx.measureText(text).width)+6;
    mapCell(points,row,width);
  }
  function mapCell(points,row,width) {
    const x=(row%2)*512,y=Math.floor(row/2)*128;
    const u=(x+256-width/2)/1024,v=(y+2)/canvas.height,du=width/1024,dv=124/canvas.height;
    const i=lp.length/3;
    for(const p of points)lp.push(...p);
    luv.push(u,1-v-dv,u+du,1-v-dv,u+du,1-v,u,1-v);
    li.push(i,i+1,i+2,i,i+2,i+3);
  }

  let poster;
  function lightbox(points){
    if(poster===undefined){
      poster=n++;
      cityPoster(ctx,(poster%2)*512,Math.floor(poster/2)*128,field);
    }
    mapCell(points,poster,508);
  }
  /** The road entrance of a big terminal: a glazed porch with the name over three doors. */
  function hubPorch(t,plan) {
    const f=plan.door, turn=Math.atan2(f.to(1,0)[1]-f.to(0,0)[1],f.to(1,0)[0]-f.to(0,0)[0]);
    const s={x:point(t,...f.to(0,0))[0],z:point(t,...f.to(0,0))[1],u:Math.cos(turn)*t.u-Math.sin(turn)*t.v,v:Math.cos(turn)*t.v+Math.sin(turn)*t.u};
    const out=Math.sign(local(s,...point(t,...f.to(0,-5)))[1]), k=v=>out*v;
    for(const d of [-10.2,-3.5,3.5,10.2])box(s,d,k(1.1),.5,2.4,0,4.4,0xd6dadb);
    box(s,0,k(1.6),21.6,4.4,4.4,.42,0xb9c1c5);
    flat(s,0,k(6),plan.kerb||30,12,.07,0xa9a9a2,paving);
    if(plan.kerb) { // the pick-up road in front of the arrivals doors: two lanes, its edge and a pavement beyond it
      flat(s,0,k(16.2),plan.kerb,8.2,.066,0x505257,paving);flat(s,0,k(22.3),plan.kerb,4,.07,0xa9a9a2,paving);
      flat(s,0,k(12.35),plan.kerb,.16,.078,0xe5b33a);
      for(let d=-plan.kerb/2+3;d<plan.kerb/2;d+=8)if(Math.abs(d)>4)flat(s,d,k(16.2),3,.14,.078,white);
      for(let i=0;i<6;i++)flat(s,-2.6+i*1.04,k(16.2),.5,7.6,.08,white);
    }
    for(const d of [-7,0,7]) {
      for(const e of [-1,1])box(s,d+e*1.6,k(.1),3,.1,.1,3,0x37627a,glass);
      box(s,d,k(.1),6.4,.16,3.1,.3,0x9aa6ad);
      flat(s,d,k(3.4),4.6,2,.085,0x575c60);
      for(let i=0;i<6;i++)flat(s,d,k(4.9+i*.94),1,.87,.088,0xe5b33a);
      lamp(s,d,k(2.6),4.2,0xffe9b8);
    }
    const sgn=out>0?1:-1;
    if(plan.eaves) { // the road to the departures floor passes in front: the name goes on the edge of the canopy
      const z=k(4.1);box(s,0,k(3.9),20.6,.24,3.6,.84,0x123553);
      for(const [i,text] of [plan.name,plan.en].entries()){const d=(i?5:-5)*sgn;label(text,[pt(s,d-4.3*sgn,z,3.62),pt(s,d+4.3*sgn,z,3.62),pt(s,d+4.3*sgn,z,4.42),pt(s,d-4.3*sgn,z,4.42)],true);}
      return;
    }
    const w=11.6,h=1.38,z=k(3.86);
    box(s,0,k(3.6),w*2+.6,.4,4.9,h*2+.3,0x123553);
    for(let j=0;j<2;j++) {
      const y=5.05+(1-j)*h;
      label(j?plan.en:plan.name,[pt(s,-w*sgn*.5,z,y),pt(s,w*sgn*.5,z,y),pt(s,w*sgn*.5,z,y+h),pt(s,-w*sgn*.5,z,y+h)],true);
    }
  }
  for(const p of field.aprons) {
    flat(p,p.length/2,0,p.length,p.width,.055,0xb3b3ab,paving);
    for(let i=8;i<p.length;i+=8)flat(p,i,0,.045,p.width,.066,0x858883);
    for(let i=8;i<p.width;i+=8)flat(p,p.length/2,i-p.width/2,p.length,.045,.066,0x858883);
  }
  for(const s of field.taxis) {
    const mid=s.length/2;
    flat(s,mid,0,s.length+16,s.width,.079,0x77797b,paving);
    flat(s,mid,0,s.length,.32,.096,yellow);
    for(const k of [-1,1]) {
      flat(s,mid,k*10.6,s.length,.16,.092,yellow);
      for(let d=12;d<s.length;d+=45) {
        if(distance(field.strips,...point(s,d,k*11.7))>4)lamp(s,d,k*11.7,.32,0x479aff);
      }
    }
  }
  for(const [index,r] of field.strips.entries()) {
    const L=r.length, w=r.width, h=.11+index*.016;
    flat(r,L/2,0,L+12,w+9,h-.009,0x777879,paving);
    flat(r,L/2,0,L,w,h,0x484b50,paving);
    for(let d=15;d<L-15;d+=30)flat(r,d,0,29.98,w-.8,h+.003,d%60<30?0x52555a:0x505358,paving);
    for(const k of [-1,1]) {
      flat(r,L/2,k*(w/2-.65),L,.85,h+.01,white);
      for(let d=30;d<L;d+=56)lamp(r,d,k*(w/2+1),.46,d<420||d>L-420?0xffca53:0xfff4d2);
      for(let d=0;d<370;d+=10)for(const dir of [-1,1]) {
        const a=dir===1?d+150:L-d-150;
        flat(r,a,k*4.2,10,1.5+Math.sin(d*.1)*.32,h+.005,0x434548,paving);
      }
    }
    for(let d=L/2%60+120;d<L-120;d+=60)flat(r,d,0,30,1.2,h+.011,white);
    for(const dir of [1,-1]) {
      const s=dir===1?r:{...r,x:point(r,L)[0],z:point(r,L)[1],u:-r.u,v:-r.v};
      const id=dir===1?r.low:r.high;
      flat(s,3,0,2,w,h+.012,white);
      const count=w===60?8:6;
      for(const k of [-1,1]) {
        for(let i=0;i<count;i++)flat(s,25,k*(2.55+i*3.5),36,1.8,h+.012,white);
        flat(s,330,k*10.6,45,6,h+.014,white);
        for(const d of [150,465,615])for(let j=0;j<(d===150?3:d===465?2:1);j++)
          flat(s,d,k*(9+j*2.4),22,1.45,h+.013,white);
      }
      for(let k=-w/2;k<=w/2;k+=3)lamp(s,1,k,.5,0x53ff90);
      label(id.slice(0,2),corners(s,70,0,24,17,h+.025));
      if(id[2])label(id[2],corners(s,100,0,18,7,h+.025));
    }
  }

  const shells=new Map();
  for(const t of field.terminals) {
    // The outside of a big terminal is drawn apart, so that it can step aside while somebody walks through the inside.
    const big=t.big&&hubPlan(field.code,t.label);
    if(big) {
      trim=batch(T,root,paintMat);
      glass=batch(T,root,glassMat);
      shells.set(t,[trim,glass]);
    } else {trim=paint;glass=shine;}
    const half=t.w/2, high=t.bent?11:t.w>=300?16:t.w>=150?11:8;
    // A bent landmark brings its own wings on the +x side of the axis.
    const right=t.bent?-t.core:t.end, left=t.whole?t.core:-half, front=(right+left)/2, wide=right-left;
    const core=t.core;
    // Approximate roof bays on the new wings. Keep the older landmark
    // skyline visible and continue Jeju's undulating roof to either side.
    const bay={ICN:58,CJU:42,PUS:36,MWX:45,YNY:50,RSU:35,KPO:28}[field.code];
    const fins=['GMP','CJJ','USN','KWJ','TAE'].includes(field.code);
    // Retain the original landmark in the middle. Build only the side
    // concourses around it and fill the full frontage at new terminals.
    if(t.plan)gimpoIntl(t,{box,pt,flat:(...a)=>flat(...a.slice(0,7),a[7]||trim),trim,glass,light,label});
    else if(!t.shell)for(const dir of t.bent?[-1]:t.whole?[1]:[-1,1]) {
      const len=t.end-core, mid=dir*(core+len/2);
      const lo=mid-len/2, hi=mid+len/2;
      const outside=x=>big||Math.abs(x-t.door)>hallHalf;
      // Cut through the actual envelope and its collision footprint.
      for(const [l,r] of big?[[lo,hi]]:[[lo,Math.min(hi,t.door-hallHalf)],[Math.max(lo,t.door+hallHalf),hi]]) {
        if(l>=r)continue;
        box(t,(l+r)/2,0,r-l,37,-.2,high+.2,0x37627a,glass,true);
        for(let h=0;h<high;h+=4.2)box(t,(l+r)/2,0,r-l,37.35,h,.52,0xd1d4d0);
      }
      const l=Math.max(lo,t.door-hallHalf), r=Math.min(hi,t.door+hallHalf);
      if(r>l&&!big)box(t,(l+r)/2,0,r-l,37,7.78,high-7.78,0x37627a,glass);
      const bays=Math.ceil(len/5);
      for(let i=0;i<bays;i++)if(outside(dir*(core+i*len/bays)))box(t,dir*(core+i*len/bays),0,.3,37.55,0,high,0xa5b4be);
      box(t,mid,0,len+1,42,high,bay ? .4 : 1.05,0xe1e4e3);
      if(t.bent) {
        // One long ribbed vault, as on the real west concourse.
        const n=Math.round(len/6), crown=k=>high+.5+3.2*Math.cos(k/22*Math.PI/2);
        for(let i=0;i<n;i++) for(let k=-22;k<22;k+=7.333) {
          const a=dir*(core+i*len/n), b=a+dir*len/n, e=k+7.333;
          trim.quad(pt(t,a,k,crown(k)),pt(t,a,e,crown(e)),pt(t,b,e,crown(e)),pt(t,b,k,crown(k)),i%2?0x9b9d9a:0xa5a7a3);
        }
        for(const d of [dir*core,dir*half]) for(let k=-22;k<22;k+=7.333)
          trim.quad(pt(t,d,k,high),pt(t,d,k+7.333,high),pt(t,d,k+7.333,crown(k+7.333)),pt(t,d,k,crown(k)),0xb4bbbc);
      } else if(bay) {
        const count=Math.max(1,Math.round(len/bay)), span=len/count;
        const edge=(i,k,offset=0)=>pt(t,dir*(core+i*span/10),k,
          high+1+offset+span*.07*Math.sin(Math.PI*(i%10)/10));
        for(let i=0;i<count*10;i++) {
          const a=dir>0?i:i+1, b=dir>0?i+1:i;
          trim.quad(edge(a,-22),edge(a,22),edge(b,22),edge(b,-22),0xe5e8e8);
          for(const k of [-22,22]) {
            trim.quad(edge(a,k,-.45),edge(b,k,-.45),edge(b,k),edge(a,k),0xbccad1);
            const z=Math.sign(k)*18.5;
            glass.quad(pt(t,dir*(core+a*span/10),z,high),pt(t,dir*(core+b*span/10),z,high),
              edge(b,z),edge(a,z),0x344f5d);
          }
        }
      } else {
        for(let i=1;i<bays;i+=2)box(t,dir*(core+i*len/bays),0,2,30,high+1,.32,0x7295a1,glass);
      }
      if(fins)for(let i=1;i<bays;i++)
        box(t,dir*(core+i*len/bays),19.34,.21,1.6,5.2,high-5.2,0xdddcd5);
      box(t,mid,23,len,10,4.65,.55,0xc3cace);
      for(let i=4;i<len;i+=12)if(Math.abs(dir*(core+i)-t.door)>3)box(t,dir*(core+i),26,.5,.5,0,4.7,0xc5c8c6);
    }
    // Sidewalk, curb and striped crossing in the passenger forecourt.
    // The Gimpo landmark has its own projecting tower and approach.
    if(big) {
      if(!t.plan)hubPorch(t,big);
      const stand=hubStand(T,root,field,t,cabinMesh);
      stand.extend(0);
      standsAt.push(stand);
      continue;
    }
    const doors=[t.door];
    const street=!t.shell && !t.plan && t.id!=='gimpo-airport';
    if(street) {
      flat(t,front,35.8,wide,11,.081,0x505257,paving);
      for(const k of [30.8,40.8])flat(t,front,k,wide,.22,.093,white);
      for(let d=left+4;d<right-2;d+=10)
        if(doors.every(p=>Math.abs(p-d)>6))flat(t,d,35.8,4,.2,.093,white);
    }
    for(const d of doors) {
      if(street)for(let k=-3;k<=3;k++)
        flat(t,d+k,35.8,.53,9.8,.098,white);
      flat(t,d,20.2,7,1.9,.08,0x575c60);
      for(let i=0;i<9;i++)flat(t,d,21.6+i*.94,1,.87,.083,0xe5b33a);
      for(const k of [-4,0,4])lamp(t,d+k,25,4.49,0xffe9b8);
    }
    // Keep the concourse connected while a streamed landmark is still
    // loading. The recessed wall sits inside the central model.
    if(core && !t.shell && !t.plan && !t.bent && !t.whole)box(t,0,0,core*2,10,0,high*.74,0x426077,glass);
    const d=t.door, z=28.12, h=1.92, w=2.1*h;
    const base=5.18;
    box(t,d,27.92,w*2,.32,base,h*2,0x123553);
    for(let k=0;k<2;k++) {
      const y=base+(1-k)*h;
      label(k?field.en.toUpperCase()+'  '+t.label:field.name,
        [pt(t,d-w,z,y),pt(t,d+w,z,y),pt(t,d+w,z,y+h),pt(t,d-w,z,y+h)],true);
    }
    const stand={t,d:t.door+jetX};
    const sleeve=batch(T,root,mat({}));
    const security=batch(T,root,mat({})),barrier=batch(T,root,mat({}));
    terminalInterior(stand,{box,pt,label,lightbox,trim,panes,light,sleeve,security,barrier});
    stand.barrier=barrier.finish();
    gateDisplays(T,root,stand,pt,field);
    // The cabin is built once in its own frame and shared by every gate.
    stand.cabin=cabinMesh(T);
    stand.cabin.matrixAutoUpdate=false;
    const [cx,cy,cz]=pt(t,stand.d,elbow,sill);
    stand.cabin.matrix.set(t.u,0,t.v,cx, 0,1,0,cy, t.v,0,-t.u,cz, 0,0,0,1);
    root.add(stand.cabin);
    stand.sleeve=sleeve.finish();
    const [x,,originZ]=pt(t,t.door,0,0);
    // The sleeve is stationary while passengers walk through it. Only
    // rebuild its local transform during docking and pushback.
    let extension;
    stand.extend=f=>{
      if(f===extension)return;
      extension=f;
      const scale=1-f, a=scale*t.u, b=scale*t.v;
      stand.sleeve.matrixAutoUpdate=false;
      stand.sleeve.matrix.set(
        1-a*t.u,0,-a*t.v,a*(x*t.u+originZ*t.v),
        0,1,0,0,
        -b*t.u,0,1-b*t.v,b*(x*t.u+originZ*t.v),
        0,0,0,1);
      stand.sleeve.matrixWorldNeedsUpdate=true;
    };
    stand.cabin.visible=stand.sleeve.visible=false;
    standsAt.push(stand);
    for(let i=-Math.ceil(t.w/60);i<=Math.ceil(t.w/60);i++) {
      const d=stand.d+i*55;
      if(Math.abs(d)>(t.shell?120:half-17) || t.bent && d>228)continue;
      flat(t,d,-108,.37,104,.087,yellow);
      for(let j=0;j<3;j++)flat(t,d,-60-j*4,6,.32,.088,white);
      for(const side of [-1,1])flat(t,d+side*22,-89,.32,80,.085,white);
    }
    flat(t,t.bent?(240-half)/2:0,-159,t.shell?230:t.bent?half+240:t.w,.36,.09,yellow);
    // A glazed lookout with a cantilevered head where the landmark has no tower.
    if(!t.shell && !t.plan && (!t.id || (t.w>=300 && field.code!=='GMP' && !t.bent))) {
      const d=-half+13, h=t.w>300?42:24;
      box(t,d,0,8,8,high,h-high,0xc3cbd0);
      box(t,d,0,13,13,h,1.6,0xaebac0);
      box(t,d,0,12,12,h+1.6,4,0x2e495a,glass);
      box(t,d,0,14,14,h+5.6,.7,0xe9e6d8);
      box(t,d,0,.42,.42,h+6,5,0xe9e6d8);
      lamp(t,d,0,h+11,0xff503a);
    }
  }
  for(const [t,parts] of shells)shells.set(t,parts.filter(b=>b.count).map(b=>b.finish()));
  paving.finish().renderOrder=1; paint.finish().renderOrder=2; shine.finish(); panes.finish(); light.finish();
  const labels=new T.BufferGeometry();
  labels.setAttribute('position',new T.Float32BufferAttribute(lp,3));
  labels.setAttribute('uv',new T.Float32BufferAttribute(luv,2));
  labels.setIndex(li);
  root.add(new T.Mesh(labels,new T.MeshBasicMaterial({map:atlas,alphaTest:.32,side:T.DoubleSide})));
  const bulbs=new T.BufferGeometry();
  bulbs.setAttribute('position',new T.Float32BufferAttribute(lights,3));
  bulbs.setAttribute('color',new T.Float32BufferAttribute(colours,3));
  root.add(new T.Points(bulbs,new T.PointsMaterial({vertexColors:true,size:.62})));
  collider.addExtra(boxes);
  scene.add(root);
  let parked=[], big;
  function detach(stand,away) {
    stand.away=away;
    stand.cabin.visible=!away;
    if(!away)stand.extend(1);
    stand.show(!away);
    if(away)collider.removeExtra([stand.hull]);
    else collider.addExtra([stand.hull]);
  }
  const gate=collider.airport=boarding(field,standsAt,()=>parked.length>0,detach,time);
  if(standsAt.some(s=>s.hub)) {
    // Big terminals: hub-walk.js leads through the building and hands over to the gate at the door of the bridge.
    const parts={};
    for(const k of ['walk','update','visitors','inside','clear'])parts[k]=Object.getOwnPropertyDescriptor(gate,k);
    const inner=Object.create(null,Object.getOwnPropertyDescriptors(gate));
    big=hubScene(T,root,scene,field,standsAt,inner,collider,time||clock,shells);
    Object.defineProperties(gate,{
      walk:{value:(...a)=>big.walk(...a)??(inner.inside||big.walker.on?undefined:inner.walk(...a))},
      update:{value:p=>{inner.update(p);big.update(p);}},
      visitors:{get:()=>inner.visitors??big.visitors()},
      inside:{get:()=>inner.inside||!!big.walker.on},
      hub:{get:()=>big.walker.on&&big},
      indoor:{value:()=>big.indoor()??inner.indoor()},
      clear:{value:()=>{inner.clear();big.walker.leave();}},
    });
  }
  return {root,boxes,standsAt,boarding:gate,get hubs(){return big;},
    fill(T,craft,place){
      parked=place(T,craft,root,standsAt);
      collider.addExtra(parked);
      for(const stand of standsAt)stand.cabin.visible=stand.sleeve.visible=true;
    },
    dispose(){
      gate.clear();
      big?.dispose();
      if(collider.airport===gate)delete collider.airport;
      root.removeFromParent();
      collider.removeExtra(boxes);
      if(parked.length)collider.removeExtra(parked);
      for(const o of root.children) {
        if(o.isInstancedMesh)o.dispose();
        o.geometry.dispose();
        o.material.map?.dispose();
        o.material.dispose();
      }
    }
  };
}
