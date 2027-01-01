// OSM contributors, KR stock footprints. Commons photos First thing we did in Korea,
// Suwon World Cup Stadium from outside, 20121003 Suwon vs Seoul,
// Gwangju World Cup Stadium.jpg and 광주월드컵경기장 E석.jpg.
// Estimated exterior profiles, structure and match lighting. Local Z runs along the pitch.
import { NodeIO } from '@gltf-transform/core';
import { PNG } from 'pngjs';
import { createHeritageBuilder, exportHeritageGlb, addBox, addStrut, addQuad } from './lib/heritage-park-kit.mjs';

const white=0xf4f4ee,steel=0x778391,concrete=0xb8b5ac,black=0x182630;
const signs=[-1,1];
// Paint markings into one surface. At spectator distance separate paint
// polygons fight the grass for depth. Metres here match the mesh footprint.
function playingSurface(track) {
  const image=new PNG({width:1024,height:1024});
  const halfX=track?58:44,halfZ=track?93:63;
  for(let j=0;j<1024;j++) for(let i=0;i<1024;i++){
    const x=Math.abs((i-511.5)*halfX/512),z=Math.abs((j-511.5)*halfZ/512);
    const d=Math.hypot(x,Math.max(0,z-42.195));
    let c=track?0x508272:0x204f67;
    if(track && d>=36.48 && d<=46.36){
      const lane=(d-36.54)/1.22;
      c=Math.abs(lane-Math.round(lane))<.054?0xf1d2bf:0xae5945;
    }else if(track?d<36.48:x<38 && z<56){
      c=Math.floor((j-512)*halfZ/3584)%2?0x438736:0x559843;
      const box=(w,l)=>Math.abs(x-w)<.1 && z>52.5-l || x<w && Math.abs(z-52.5+l)<.1;
      if(x<=34.1 && z<=52.6 && (x>=33.9 || z>=52.4 || z<.1 ||
        box(20.16,16.5) || box(9.16,5.5) || Math.abs(Math.hypot(x,z)-9.15)<.105 ||
        (z<36 && Math.abs(Math.hypot(x,z-41.5)-9.15)<.1) ||
        Math.hypot(x,z-41.5)<.24 || Math.abs(Math.hypot(x-34,z-52.5)-1)<.1)) c=white;
    }
    image.data.set([c>>16,(c>>8)&255,c&255,255],4*(j*1024+i));
  }
  return PNG.sync.write(image);
}

for(const track of [false,true]){
  const id=(track?'gwangju':'suwon')+'-worldcup-stadium';
  const b=createHeritageBuilder({emissive:[1,.93,.78]});
  const field=track?12:7;
  const p=(x,y,z)=>[x,field+y,z];
  const box=(x,y,z,w,h,d,c,k=0)=>addBox(b,x-w/2,x+w/2,field+y,field+y+h,z-d/2,z+d/2,c,k,{bottom:true});
  const beam=(a,d,r,c,k=0)=>addStrut(b,a,d,r,c,k);
  // Goals recessed beyond the painted goal line.
  for(const s of signs){
    for(const t of signs){
      box(t*3.66,0,s*52.5,.14,2.52,.14,white);
      beam(p(t*3.66,2.52,s*52.5),p(t*3.66,.1,s*54.6),.055,white);
    }
    box(0,2.5,s*52.5,7.45,.14,.14,white);
    for(let i=-9;i<=9;i++) beam(p(i*.4,2.49,s*52.5),p(i*.4,.1,s*54.6),.017,white);
  }

  // Rounded rectangular seating in Suwon, continuous oval and red track in Gwangju.
  const n=64,angle=i=>Math.PI*2*i/n;
  const pow=v=>Math.sign(v)*Math.abs(v)**(track?.83:.49);
  const bowl=(i,t,y)=>p((track?57+t*48:43+t*47)*pow(Math.cos(angle(i))),y,
    (track?92+t*39:62+t*43)*pow(Math.sin(angle(i))));
  const top=i=>track?21+5*Math.cos(angle(i))**2:19+10*Math.cos(angle(i))**2;
  for(let i=0;i<n;i++){
    const j=i+1;
    b.pushTri(1,p(0,.06,0),bowl(j,0,.06),bowl(i,0,.06),white);
    addQuad(b,bowl(i,0,.06),bowl(j,0,.06),bowl(j,0,1),bowl(i,0,1),steel);
    for(let row=0;row<20;row++){
      const t=row/20,u=(row+1)/20;
      const shade=track?(row<9?[0xb0352c,0xcd4e30,0x923128]:[0x315c85,0x427395,0x375e81]):[0x2261a3,0x336eab,0x367ac0];
      const color=row===10||row===19?concrete:row===9?black:
        (row===4||row===15)&&i%5!==2?white:shade[(i+row)%3];
      const y=k=>1+top(k)*t;
      addQuad(b,bowl(i,t,y(i)),bowl(j,t,y(j)),bowl(j,u,y(j)),bowl(i,u,y(i)),color);
      addQuad(b,bowl(i,u,y(i)),bowl(j,u,y(j)),bowl(j,u,1+top(j)*u),bowl(i,u,1+top(i)*u),row===9?black:steel);
    }
    for(const [lo,hi,c] of [[-field-9,0,0x807e78],[0,4,black],[4,5,concrete],[5,10,0x345164],[10,11,white],[11,15,black]]){
      addQuad(b,bowl(i,1,lo),bowl(i,1,hi),bowl(j,1,hi),bowl(j,1,lo),c);
    }
    addQuad(b,bowl(i,1,15),bowl(i,1,1+top(i)),bowl(j,1,1+top(j)),bowl(j,1,15),concrete);
    beam(bowl(i,1.007,-1),bowl(i,1.007,top(i)+1.5),.59,0xd3d3ca);
    for(const y of [3.6,10.9]) beam(bowl(i,1.016,y),bowl(j,1.016,y),.19,0xffdfa8,2);
    // Recessed concourse windows between concrete fins.
    if(!track && Math.abs(Math.cos(angle(i)))>.7){
      const q=(u,y)=>bowl(i+u,1.003,y);
      for(const y of [6,8.2,12.1]){
        addQuad(b,q(.08,y),q(.08,y+1.45),q(.92,y+1.45),q(.92,y),0xd68838,2);
      }
    }
    if(i%2===0){
      beam(bowl(i,.02,2.1),bowl(i,1,top(i)+2.2),.47,0xc8c8bf);
      beam(bowl(i,.52,1+top(i)*.52),bowl(i,.52,4+top(i)*.52),1.27,black);
    }
  }
  for(const s of signs){
    // Twin vaulted grandstands. Suwon has a longer western flying truss.
    const span=track?101:s<0?137:96, segments=32;
    function wing(t,u,dy=0){
      const crown=1-t*t;
      const x=track?54+58*u:40+(s<0?67:59)*u;
      const arch=track?22*crown:12*crown+3*Math.abs(t);
      return p(s*(x-(track?13:8)*t*t+4*Math.sin(u*Math.PI)),
        (track?24:29)+arch+dy+4*Math.sin(u*Math.PI)-u*2,t*span);
    }
    for(let k=0;k<segments;k++){
      const a=k/16-1,d=(k+1)/16-1;
      for(let j=0;j<6;j++){
        const v=j/6,w=(j+1)/6;
        addQuad(b,wing(a,v),wing(a,w),wing(d,w),wing(d,v),k%2?0xcfd5d8:0xdfe2df);
        if(j===0||j===5){
          const u=j===0?0:1;
          addQuad(b,wing(a,u),wing(a,u,-3.2),wing(d,u,-3.2),wing(d,u),track?0xc3a577:0x728392);
        }
        if(k%2===0){
          beam(wing(a,v,-.6),wing(a,w,-.6),.26,steel);
          beam(wing(a,v,-.6),wing(a,w,-3),.19,white);
          beam(wing(a,v,-3),wing(a,w,-3),.22,steel);
          if(!track && j>=3) beam(wing(a,v,-2.52),wing(a,w,-2.52),.31,0x3263b1,2);
        }
      }
      if(k%2===0){
        const pt=wing(a,.88,-2.9),foot=p(s*(track?94:89),-field-2,a*span*.87);
        beam(foot,pt,1.03,concrete);
        beam([foot[0],foot[1]+8,foot[2]],wing(a,.56,-3),.44,white);
      }
      if(k%2===0){
        beam(wing(a,.98,-2.6),wing(d,.98,-.18),.26,white);
        beam(wing(d,.98,-.18),wing(d+1/16,.98,-2.6),.26,white);
      }
      if(k%4!==3) beam(wing(a,0,-1.4),wing(d,0,-1.4),.54,white,2);
      if(!track) beam(wing(a,1,-2.6),wing(d,1,-2.6),.56,0x3a84ff,2);
    }
    // Double-sided scoreboards and steel support frames.
    const z=s*(track?128:102);
    box(0,22,z,26,10,1.2,black);
    for(const t of signs) box(t*10,11,z,1,11,1,steel);
    for(const t of signs) box(t*5.2,25,z-s*.67,3.2,4,.15,0xeca954,2);
    box(0,26.7,z-s*.67,1.2,.62,.15,white,2);
  }
  const outPath='public/models/heroes/'+id+'.glb';
  const stats=await exportHeritageGlb(b,{prefix:id,outPath});
  const io=new NodeIO(),doc=await io.read(outPath);
  // Vertex light ramp on the field, seating and aisle walls, with dark roof panels.
  const ramp=new PNG({width:64,height:2});
  for(let i=0;i<128;i++){
    const v=Math.round(255*((i%64)/63)**.45);
    ramp.data.set([v,v,v,255],4*i);
  }
  const tex=doc.createTexture('Floodlight wash').setImage(PNG.sync.write(ramp)).setMimeType('image/png');
  for(const mesh of doc.getRoot().listMeshes()){
    const prim=mesh.listPrimitives()[0],mat=prim.getMaterial(),rgb=prim.getAttribute('COLOR_0');
    if(mat.getName().endsWith('_water')){
      const pos=prim.getAttribute('POSITION'),uv=new Uint16Array(pos.getCount()*2);
      for(let i=0;i<pos.getCount();i++){
        const [x,,z]=pos.getElement(i,[]);
        uv.set([Math.round(32767*(1+x/(track?58:44))),Math.round(32767*(1+z/(track?93:63)))],2*i);
      }
      prim.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setBuffer(doc.getRoot().listBuffers()[0]).setArray(uv).setNormalized(true));
      const paint=doc.createTexture('Pitch').setImage(playingSurface(track)).setMimeType('image/png');
      mat.setName('Match pitch').setMetallicFactor(0).setRoughnessFactor(.94).setBaseColorTexture(paint)
        .setEmissiveFactor([.74,.91,.73]).setEmissiveTexture(paint).setExtras({receiveShadow:true});
    }
    if(mat.getName().endsWith('_glow')){
      // Repeat the authored lamp colours in the emissive channel.
      const data=new PNG({width:4,height:2});
      for(let k=0;k<8;k++) data.data.set(k%4===0?[43,116,255,255]:k%4===1?[255,174,83,255]:k%4===3?[185,94,27,255]:[255,250,244,255],4*k);
      const palette=doc.createTexture('Lights').setImage(PNG.sync.write(data)).setMimeType('image/png');
      const uv=new Uint16Array(rgb.getCount()*2);
      for(let i=0;i<rgb.getCount();i++){
        const [red,,blue]=rgb.getElement(i,[]);
        uv.set([red<.5?8192:blue<.8?(red<.8?57344:24576):40960,32768],2*i);
      }
      prim.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setBuffer(doc.getRoot().listBuffers()[0]).setArray(uv).setNormalized(true));
      mat.setEmissiveFactor([1,1,1]).setEmissiveTexture(palette);
    }
    if(mat.getName().endsWith('_panel')){
      const pos=prim.getAttribute('POSITION'),uv=new Uint16Array(pos.getCount()*2);
      for(let i=0;i<pos.getCount();i++){
        const [x,y,z]=pos.getElement(i,[]),c=rgb.getElement(i,[]);
        const fieldLight=Math.abs(x)<=39 && Math.abs(z)<=57 && y>=field-.01;
        const gain=fieldLight?.72:y<field?.027:y>field+31?.065:.21;
        uv[i*2]=Math.round(65535*Math.max(.008,gain*(c[1]*.72+c[0]*.28)));
        uv[i*2+1]=32768;
      }
      prim.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setBuffer(doc.getRoot().listBuffers()[0]).setArray(uv).setNormalized(true));
      mat.setEmissiveFactor([.64,.93,.77]).setEmissiveTexture(tex).setExtras({receiveShadow:true});
    }
    rgb.setArray(Uint8Array.from(rgb.getArray(),v=>Math.round(v*255))).setNormalized(true);
  }
  await io.write(outPath,doc);
  console.log(id,stats);
}
