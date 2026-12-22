import {cityPoster} from './lounge.js';
import {gateDisplays} from './displays.js';
import {boarding,jetX,hallHalf} from './boarding.js';
import {terminalInterior} from './terminal.js';
import { point, distance } from './layout.js';

// Geometry is local to the airfield. This keeps sub-metre paint and window
// frames stable even at Jeju, over 450 km from the map's origin.
function batch(T,root,material) {
  const positions=[],colours=[],uv=[],indices=[],colour=new T.Color();
  function quad(p,q,r,s,c,u=1,v=1) {
    const i=positions.length/3;
    positions.push(...p,...q,...r,...s);
    colour.set(c);
    for(let j=0;j<4;j++) colours.push(colour.r,colour.g,colour.b);
    uv.push(0,0,u,0,u,v,0,v);
    indices.push(i,i+1,i+2,i,i+2,i+3);
  }
  function finish() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colours,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);
    g.computeVertexNormals();
    const m=new T.Mesh(g,material);
    m.receiveShadow=true;
    root.add(m);
    return m;
  }
  return {quad,finish,get count(){return positions.length/3;}};
}

function aggregate(T) {
  const size=256, data=new Uint8Array(size*size*4);
  let seed=17;
  for(let i=0;i<data.length;i+=4) {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const k=183+(seed>>>26);
    data.set([k,k,k,255],i);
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
  const paving=batch(T,root,mat({map:aggregate(T)}));
  const trim=batch(T,root,mat({}));
  const glass=batch(T,root,mat({metalness:.32,roughness:.19,emissive:0x102437}));
  const panes=batch(T,root,mat({transparent:true,opacity:.26,depthWrite:false}));
  const light=batch(T,root,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  const white=0xf3f2e7, yellow=0xfac343;
  const pt=(s,d,k,y)=>[s.x-root.position.x+d*s.u-k*s.v,y,s.z-root.position.z+d*s.v+k*s.u];
  const corners=(s,d,k,len,w,y)=>[
    pt(s,d-len/2,k-w/2,y), pt(s,d-len/2,k+w/2,y),
    pt(s,d+len/2,k+w/2,y), pt(s,d+len/2,k-w/2,y)];
  function flat(s,d,k,len,w,y,c,b=trim) {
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
  // plus eighteen per terminal, including signs facing arriving passengers.
  canvas.width=1024;
  canvas.height=128*(2*field.strips.length+9*field.terminals.length);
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

  for(const t of field.terminals) {
    const half=t.w/2, high=t.w>=300?16:t.w>=150?11:8;
    const core=t.core;
    // Approximate roof bays on the new wings. Keep the older landmark
    // skyline visible and continue Jeju's undulating roof to either side.
    const bay={ICN:58,CJU:42,PUS:36,MWX:45,YNY:50,RSU:35,KPO:28}[field.code];
    const fins=['GMP','CJJ','USN','KWJ','TAE'].includes(field.code);
    // Retain the original landmark in the middle. Build only the side
    // concourses around it and fill the full frontage at new terminals.
    for(const dir of [-1,1]) {
      const len=half-core, mid=dir*(core+len/2);
      const lo=mid-len/2, hi=mid+len/2;
      const outside=x=>Math.abs(x-t.door)>hallHalf;
      // Cut through the actual envelope and its collision footprint.
      for(const [l,r] of [[lo,Math.min(hi,t.door-hallHalf)],[Math.max(lo,t.door+hallHalf),hi]]) {
        if(l>=r)continue;
        box(t,(l+r)/2,0,r-l,37,-.2,high+.2,0x37627a,glass,true);
        for(let h=0;h<high;h+=4.2)box(t,(l+r)/2,0,r-l,37.35,h,.52,0xd1d4d0);
      }
      const l=Math.max(lo,t.door-hallHalf), r=Math.min(hi,t.door+hallHalf);
      if(r>l)box(t,(l+r)/2,0,r-l,37,7.78,high-7.78,0x37627a,glass);
      const bays=Math.ceil(len/5);
      for(let i=0;i<bays;i++)if(outside(dir*(core+i*len/bays)))box(t,dir*(core+i*len/bays),0,.3,37.55,0,high,0xa5b4be);
      box(t,mid,0,len+1,42,high,bay ? .4 : 1.05,0xe1e4e3);
      if(bay) {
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
    const doors=[t.door];
    if(t.id!=='gimpo-airport') {
      flat(t,0,35.8,t.w,11,.081,0x505257,paving);
      for(const k of [30.8,40.8])flat(t,0,k,t.w,.22,.093,white);
      for(let d=-half+4;d<half-2;d+=10)
        if(doors.every(p=>Math.abs(p-d)>6))flat(t,d,35.8,4,.2,.093,white);
    }
    for(const d of doors) {
      if(t.id!=='gimpo-airport')for(let k=-3;k<=3;k++)
        flat(t,d+k,35.8,.53,9.8,.098,white);
      flat(t,d,20.2,7,1.9,.08,0x575c60);
      for(let i=0;i<9;i++)flat(t,d,21.6+i*.94,1,.87,.083,0xe5b33a);
      for(const k of [-4,0,4])lamp(t,d+k,25,4.49,0xffe9b8);
    }
    // Keep the concourse connected while a streamed landmark is still
    // loading. The recessed wall sits inside the central model.
    if(core)box(t,0,0,core*2,10,0,high*.74,0x426077,glass);
    // Hang the sign beneath the canopy where an elevated road
    // passes immediately in front of the building.
    const low=t.label==='T2';
    const d=t.door, z=28.12, h=low ? .92 : 1.92, w=2.1*h;
    const base=low?2.8:5.18;
    box(t,d,27.92,w*2,.32,base,h*2,0x123553);
    for(let k=0;k<2;k++) {
      const y=base+(1-k)*h;
      label(k?field.en.toUpperCase()+'  '+t.label:field.name,
        [pt(t,d-w,z,y),pt(t,d+w,z,y),pt(t,d+w,z,y+h),pt(t,d-w,z,y+h)],true);
    }
    const stand={t,d:t.door+jetX};
    const cabin=batch(T,root,mat({})),sleeve=batch(T,root,mat({}));
    const security=batch(T,root,mat({})),barrier=batch(T,root,mat({}));
    terminalInterior(stand,{box,pt,label,lightbox,trim,panes,light,cabin,sleeve,security,barrier});
    stand.barrier=barrier.finish();
    gateDisplays(T,root,stand,pt,field);
    stand.cabin=cabin.finish();
    stand.sleeve=sleeve.finish();
    const [x,,originZ]=pt(t,t.door,0,0);
    stand.extend=f=>{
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
      if(Math.abs(d)>half-17)continue;
      flat(t,d,-108,.37,104,.087,yellow);
      for(let j=0;j<3;j++)flat(t,d,-60-j*4,6,.32,.088,white);
      for(const side of [-1,1])flat(t,d+side*22,-89,.32,80,.085,white);
    }
    flat(t,0,-159,t.w,.36,.09,yellow);
    // A glazed lookout with a cantilevered head where the landmark has no tower.
    if(!t.id || (t.w>=300 && field.code!=='GMP')) {
      const d=-half+13, h=t.w>300?42:24;
      box(t,d,0,8,8,high,h-high,0xc3cbd0);
      box(t,d,0,13,13,h,1.6,0xaebac0);
      box(t,d,0,12,12,h+1.6,4,0x2e495a,glass);
      box(t,d,0,14,14,h+5.6,.7,0xe9e6d8);
      box(t,d,0,.42,.42,h+6,5,0xe9e6d8);
      lamp(t,d,0,h+11,0xff503a);
    }
  }
  paving.finish(); trim.finish(); glass.finish(); panes.finish(); light.finish();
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
  let parked=[];
  function detach(stand,away) {
    stand.away=away;
    stand.cabin.visible=!away;
    if(!away)stand.extend(1);
    stand.show(!away);
    if(away)collider.removeExtra([stand.hull]);
    else collider.addExtra([stand.hull]);
  }
  const gate=collider.airport=boarding(field,standsAt,()=>parked.length>0,detach,time);
  return {root,boxes,standsAt,boarding:gate,
    fill(T,craft,place){
      parked=place(T,craft,root,standsAt);
      collider.addExtra(parked);
      for(const stand of standsAt)stand.cabin.visible=stand.sleeve.visible=true;
    },
    dispose(){
      gate.clear();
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
