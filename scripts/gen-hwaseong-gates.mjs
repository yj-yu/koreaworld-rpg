// Original Suwon gatehouses. Dimensions and bearings fitted to the existing
// palace collision polygons. Local +Z points outside the fortress.
// Commons: Jangangmun_20240929_002.jpg, Paldalmun_20240929_001.jpg,
// Hwaseomun_20081005.JPG, Changryonggate01.JPG and 장안문_화성DSC_1393_copy_-_복사본.jpg.
import {readFileSync,writeFileSync} from 'node:fs';
import {PNG} from 'pngjs';
import {addBox,addQuad,addStrut,addEntasisPillar,addPolyFrustum,createHeritageBuilder} from './lib/heritage-park-kit.mjs';
import {templeRoof,writeTemple} from './lib/sansa-halls.mjs';

const gates=[
  ['janganmun','門安長',-2.569329,18.51,7.75,13.1,5.13,19.4],
  ['paldalmun','門達八',.015757,17.53,7.78,12.1,5.15,19.5],
  ['hwaseomun','門西華',-1.59939,11.75,6.13,6.82,4,14.1],
  ['changnyongmun','門龍蒼',1.565125,12.88,7.19,7.64,4.75,15.2]
];
const both=[-1,1],green=0x205748,red=0x813523,slate=0x44484e,gold=0xe1ab54;
const ash=0xc8bda7,shadow=0x81796b,brick=0x68645f,cream=0xe0d4bd;

// Repeat the baked stone courses across large wall faces in local metres.
function finish(doc,a,F,north){
  const [body,roof,sign]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
  const mat=body.getMaterial(),tex=mat.getBaseColorTexture();
  const old=PNG.sync.read(tex.getImage()),atlas=new PNG({width:256,height:256});
  for(let j=0;j<256;j++)for(let i=0;i<256;i++){
    const k=4*(j*256+i),src=4*((j%128)*128+i%128);
    const row=Math.floor(j/32),u=(i+(row%2)*32)%64,v=j%32;
    const varied=(((Math.floor((i+(row%2)*32)%256/64)*37+row*13)%17)-8)*2;
    const seam=u<2||v<2?-78:(u===2||v===2?20:0);
    const value=old.data[src]+varied+seam;
    atlas.data.set([value,value-2,value-5].map(q=>Math.max(0,Math.min(255,q))).concat(255),k);
  }
  tex.setImage(PNG.sync.write(atlas));
  const pos=body.getAttribute('POSITION'),norm=body.getAttribute('NORMAL'),uv=body.getAttribute('TEXCOORD_1');
  const wash=body.getAttribute('TEXCOORD_0');
  // The top two bands project courses onto granite and brick respectively.
  // Use a separate warm gradient for the painted timber and the tunnel doors.
  const ramp=new PNG({width:128,height:512});
  for(let j=0;j<512;j++)for(let i=0;i<128;i++){
    const band=j<224?0:j<448?1:2;
    const tone=atlas.data[4*((((j%224)-64)*(band?8:4)&255)*256+2*i)];
    const light=.73+.17*Math.cos(i*Math.PI/128)**4-.23*(j%224)/224;
    const v=band===2?255*(i/127)**.455:Math.round(tone/12)*12*light*(band?.74:1);
    const tint=band===2&&j>478?[1,.67,.36]:north?[.67,.87,1]:[1,.88,.68];
    ramp.data.set([...tint.map(c=>Math.round(c*v)),255],4*(128*j+i));
  }
  mat.getEmissiveTexture().setImage(PNG.sync.write(ramp));
  mat.setEmissiveFactor([.78,.78,.78]);
  const dayColor=body.getAttribute('COLOR_0');
  const coords=new Float32Array(pos.getCount()*2);
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]),[nx,ny,nz]=norm.getElement(i,[]);
    const [r,g]=dayColor.getElement(i,[]);
    const stone=(y<=F+.01||z>9)&&r>.1&&g>.08&&g<r&&r<1.6*g;
    if(!stone){
      uv.setElement(i,[.13,.069]);
      // Voussoirs have radial joints, independent of the horizontal courses.
      if(r===g&&r>.36)coords.set([r*.57,.90],2*i);
      else coords.set([Math.min(.99,wash.getElement(i,[])[0]*1.33),.97],2*i);
      continue;
    }
    const side=Math.abs(nx)>Math.abs(nz);
    const small=r<.17;
    const scale=small?2.52:4.34;
    const u=side?z:x;
    uv.setElement(i,[u/scale,(Math.abs(ny)>.85?z:y)/scale]);
    coords.set([u/scale,((small?288:64)+y*(small?32:64)/scale)/512],2*i);
  }
  wash.setArray(coords).setNormalized(false);
  // Keep the original world-aligned pivot for the city wall and collision data.
  const c=Math.cos(a),s=Math.sin(a);
  for(const mesh of [body,roof,sign])for(const attr of ['POSITION','NORMAL']){
    const arr=mesh.getAttribute(attr);
    for(let i=0;i<arr.getCount();i++){
      const [x,y,z]=arr.getElement(i,[]);
      arr.setElement(i,[x*c+z*s,y,z*c-x*s]);
    }
  }
}

async function build([key,name,a,W,D,X,Z,height]){
  const north=key==='janganmun',south=key==='paldalmun',east=key==='changnyongmun';
  const double=north||south,F=double?6.64:6.1;
  const b=createHeritageBuilder({waterOpts:{rough:.86,metal:.01}});
  const uv=[],id='palace-kr-gate-'+key;
  const box=(x,y,z,w,h,d,col)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,col,0,{bottom:y>2});
  const bar=(p,q,r,col)=>addStrut(b,p,q,r,col);
  const quad=(p,q,r,t,col)=>addQuad(b,p,q,r,t,col);
  const tile=(p,q,r,t,side)=>{
    if(addQuad(b,p,q,r,t,0xffffff,1)){
      for(const [x,,z] of [p,q,r,t])uv.push(...(side?[z/2.24,x/2.24]:[x/2.24,z/2.24]));
    }
  };
  function flag(x,y,z,k){
    bar([x,y,z],[x,y+3.13,z],.047,0x493424);
    const edge=(i,t)=>[x+i*.336,y+3.06-.071*i-t*(1.31-.13*i),z+.125*Math.sin(i*1.72+k)];
    for(let i=0;i<4;i++)quad(edge(i,0),edge(i+1,0),edge(i+1,1),edge(i,1),i===0?gold:[red,0x385574,0xc49747][k%3]);
  }
  function arch(z,depth,width,top,r,base,outer){
    const spring=top-r-1.18;
    const color=outer&&!north?brick:ash;
    for(const s of both){
      const l=s*(width+r)/2;
      box(l,base,z,width-r,top-base,depth*2,color);
      for(let j=0;j<6;j++)box(s*(r+.28),spring*j/6,z,.59,spring/6-.011,depth*2+.28,j%2?cream:ash);
      if(!outer){
        const leaf=s*(r-.084);
        box(leaf,-.4,z-1.08,.13,spring+1.48,2.22,red);
        for(let j=0;j<5;j++)box(leaf-s*.078,.32+j*.63,z-1.08,.06,.086,2.16,0x39271d);
      }
    }
    for(let i=0;i<23;i++){
      const at=(angle,radius,t)=>[Math.sin(angle)*radius,spring+Math.cos(angle)*radius,z+t];
      const aa=Math.PI*(i/23-.5),bb=Math.PI*((i+1)/23-.5);
      const roof=p=>[p[0],top,p[2]];
      for(const s of both){
        const p=at(aa,r,s*depth),q=at(bb,r,s*depth);
        quad(p,q,roof(q),roof(p),color);
        const ring=(a,h)=>at(a,h,s*(depth+.164));
        quad(ring(aa+.007,r),ring(bb-.007,r),ring(bb-.007,r+.56),ring(aa+.007,r+.56),[0xdeded1,0xadad9f,0xc5c5b6][i%3]);
        quad(ring(aa,r+.56),ring(bb,r+.56),at(bb,r+.56,s*depth),at(aa,r+.56,s*depth),shadow);
      }
      quad(at(aa,r,depth+.166),at(bb,r,depth+.166),at(bb,r,-depth-.166),at(aa,r,-depth-.166),i%2?shadow:0xa69c8b);
    }
    box(0,top-.11,z,2*width,.11,2*depth,ash);
  }
  arch(0,D,W,F,2.34,-3,false);
  for(const s of both){
    for(const t of both){
      // Projecting drainage stones in the granite spandrels.
      for(const f of [.34,.72])box(s*f*W,F-.67,t*(D+.27),.46,.33,.73,greyStone(f));
    }
    const n=Math.round(W);
    for(let i=-n;i<=n;i++){
      const x=i*(W-.55)/n;
      box(x,F,s*(D-.33),.96,.68,.62,brick);
      box(x,F+.68,s*(D-.33),.99,.092,.78,slate);
      quad([x-.09,F+.2,s*(D+.001)],[x+.09,F+.2,s*(D+.001)],[x+.09,F+.48,s*(D+.001)],[x-.09,F+.48,s*(D+.001)],0x282524);
    }
  }
  function greyStone(f){return f<.5?0xa39d8a:0xaaa694;}

  // Existing wall segments flank Janganmun and form the Hwaseomun crescent.
  if(north){
    arch(28.41,1.63,6.51,6.88,2.62,-2,true);
    for(const s of both)box(s*20.23,-1,6.26,3.65,7.52,3.08,ash);
  }
  if(south)arch(22.53,1.59,5.34,6.37,2.54,-2.6,true);
  if(double){
    const z=north?28.41:22.53,h=north?6.88:6.37;
    box(0,h,z,10.62,.82,2.88,brick);
    box(0,h+.82,z,10.86,.18,3.02,slate);
    for(let i=-2;i<=2;i++)box(i*1.74,h+.23,z+1.46,.56,.34,.065,0x2e2925);
    for(const s of both)flag(4.57*s,h+.98,z,s+1);
  }
  if(south||east){
    const r=south?15.46:11.42,cz=D-.12,y=south?5.28:3.65;
    const point=(t,r,h)=>[r*Math.sin(t),h,cz+r*Math.cos(t)];
    for(const k of both){
      const start=south?.302:0,end=east&&k<0?.96:Math.PI/2;
      for(let i=0;i<16;i++){
        const t=k*(start+(end-start)*i/16),u=k*(start+(end-start)*(i+1)/16);
        const p=(v,h,dr)=>point(v,r+dr,h);
        for(const d of [-1.52,1.52]){
          quad(p(t,-2.56,d),p(u,-2.56,d),p(u,y,d),p(t,y,d),brick);
          quad(p(t,-2.56,d*1.009),p(u,-2.56,d*1.009),p(u,.36,d*1.009),p(t,.36,d*1.009),ash);
        }
        quad(p(t,y,-1.52),p(t,y,1.52),p(u,y,1.52),p(u,y,-1.52),shadow);
        if(i===15)quad(p(u,-2.56,-1.52),p(u,y,-1.52),p(u,y,1.52),p(u,-2.56,1.52),brick);
        const mid=(t+u)/2;
        bar(p(t,y+.22,1.17),p(u,y+.22,1.17),.31,brick);
        bar(p(t,y+.55,1.17),p(u,y+.55,1.17),.09,slate);
        const [x,,z]=p(mid,y,1.539);
        if(i%3===1)box(x,1.22,z,.144,y-2,.15,0x302d2a);
        if(i%5===2)flag(...p(mid,y,.36),i%3);
      }
    }
  }
  function pavilion(x,z,f,h,e,bays,upper){
    const enclosed=double||east;
    box(0,f,0,x*2+.24,.174,z*2+.24,0x6f4128);
    box(0,h,0,x*2,.15,z*2,0x46281a);
    for(const side of [false,true])for(const s of both){
      const U=side?z:x,V=side?x:z,n=side?2:bays;
      const p=(u,y,d)=>side?[s*(V+d),y,-s*u]:[s*u,y,s*(V+d)];
      const block=(u,y,d,w,l,t,col)=>box(...p(u,y,d),side?t:w,l,side?w:t,col);
      const pitch=U*2/n;
      for(let i=0;i<=n;i++){
        const u=i*pitch-U;
        if(!side||i>0&&i<n){
          const [cx,,cz]=p(u,0,0);
          block(u,f+.154,0,.64,.153,.64,ash);
          addEntasisPillar(b,cx,cz,f+.3,h,.231,.247,.19,red,8);
        }
        if(i===n||!enclosed)continue;
        const a=u+pitch/2;
        if(!side&&!upper&&i===Math.floor(n/2))continue;
        block(a,f+.168,-.11,pitch,h-f-.168,.14,0x692e22);
        for(let j=1;j<6;j++)block(u+pitch*j/6,f+.18,-.021,.061,h-f-.2,.056,0x452920);
        for(const y of [f+.43,h-.33])block(a,y,.022,pitch,.116,.08,green);
        if(upper)for(const k of [-1,0,1]){
          const center=a+k*pitch*.276,cy=(f+h)/2;
          // Two curved halves share a sinuous boundary.
          for(let j=0;j<6;j++){
            const pt=(t,s)=>p(center+.35*Math.cos(t*Math.PI/6),
              cy+(s?.35*s*Math.sin(t*Math.PI/6):.143*Math.sin(t*Math.PI/3)),.086);
            for(const k of both)quad(pt(j,0),pt(j,k),pt(j+1,k),pt(j+1,0),k>0?0x213453:cream);
          }
        }
      }
      if(!enclosed){
        for(const y of [f+.31,f+1.01])block(0,y,.11,U*2,.132,.14,green);
        for(let j=0;j<=n*8;j++)block(j*pitch/8-U,f+.42,.11,.08,.61,.08,red);
      }
      block(0,h,-.16,U*2+.18,e-h,.36,red);
      for(const [i,col] of [green,0x347679,gold,green].entries()){
        block(0,h-.24+i*.323,.165+i*.13,U*2+.57,i===2?.063:.16,.198,col);
      }
      const count=n*3;
      for(let j=0;j<=count;j++){
        const u=j*2*U/count-U;
        for(let i=0;i<3;i++){
          const y=h-.23+i*.39,d=.22+i*.298;
          block(u,y,d,.18,.22,.6,green);
          block(u,y+.141,d,.47+.19*i,.105,.238,i===1?red:0x326969);
          const tip=(q,r)=>p(u+q,y+r,d+.306);
          quad(tip(-.07,.03),tip(.07,.03),tip(.07,.153),tip(-.07,.153),gold);
        }
        bar(p(u,h+.22,.06),p(u,e-.15,1.31),.09,green);
      }
    }
    if(!double||upper){
      const y=h-.77,d=z+.458,w=double?1.72:1.38;
      box(0,y,d,2*w+.12,.99,.24,0x2b211b);
      addQuad(b,[-w,y+.046,d+.13],[w,y+.046,d+.13],[w,y+.946,d+.13],[-w,y+.946,d+.13],0xffffff,2);
    }
  }
  const ux=double?X-1.63:X,uz=double?Z-1.06:Z;
  const E=height-(double?3.94:3.17),H=E-1.22;
  if(double){
    const e=F+4.1;
    pavilion(X,Z,F,e-1.24,e,5,false);
    // Narrow skirt under the upper storey with upturned hip ridges.
    for(const side of [false,true])for(const s of both){
      const p=(u,t)=>{
        const w=ux+(X+2.59-ux)*t,d=uz+(Z+2.46-uz)*t;
        const y=e+1.57*(1-t)**1.6+.72*Math.abs(u)**5*t;
        return side?[s*w,y,u*d]:[u*w,y,s*d];
      };
      for(let i=0;i<24;i++){
        const u=i/12-1;
        for(let j=0;j<5;j++){
          const t=j/5;
          tile(p(u,t),p(u+1/12,t),p(u+1/12,t+.2),p(u,t+.2),side);
          if(!side&&i===0)for(const k of both)bar(p(k,t),p(k,t+.2),.13,slate);
        }
        const drop=([x,y,z])=>[x,y-.237,z];
        const a=p(u,1),d=p(u+1/12,1);
        quad(a,d,drop(d),drop(a),slate);
        bar(drop(a),drop(p(u,.381)),.083,green);
      }
    }
    pavilion(ux,uz,e+.41,H,E,5,true);
  }else pavilion(ux,uz,F,H,E,3,false);
  templeRoof({b,bar,tile,small:false,X:ux,Z:uz,H,E,green,oak:red,rafters:double?36:30},false,ux+2.46,uz+2.32,height-.4);
  // Small roof ornaments follow the four descending hips.
  for(const s of both)for(const k of both)for(let i=0;i<5;i++){
    const t=i*.136,x=s*(ux+2.46-2.91*t),z=k*(uz+2.32)*(1-.5*t);
    const lift=(Math.abs(x)/(ux+2.46))**5;
    const y=E+.76*lift+(height-.4-E-.47*lift)*(.5*t)**1.53;
    addPolyFrustum(b,{cx:x,cz:z,y0:y,y1:y+.23+.038*i,r0:.135,r1:.074,sides:6,hex:slate});
  }
  const stats=await writeTemple({b,id,uv,labels:[name],F,baseLight:()=>1,finishGeometry:doc=>finish(doc,a,F,north)});
  console.log(id,stats.triangles,stats.maxY,stats.bytes);
}
for(const gate of gates)await build(gate);

// Retain the compressed mesh and existing UV transform on all 29 linked walls.
// Run this after the citywall pipeline when replacing those segments.
for(let i=1;i<=29;i++){
  const path='public/models/heroes/kr-hwaseong-wall-'+i+'.glb';
  const glb=readFileSync(path),end=20+glb.readUInt32LE(12);
  const data=JSON.parse(glb.toString('utf8',20,end));
  const [m]=data.materials;
  m.emissiveTexture=m.pbrMetallicRoughness.baseColorTexture;
  m.emissiveFactor=i===1?[.28,.31,.35]:i===6?[.19,.31,.47]:[.34,.26,.15];
  m.extras={...m.extras,receiveShadow:true};
  const json=Buffer.from(JSON.stringify(data));
  const pad=Buffer.alloc((4-json.length%4)%4,32);
  const result=Buffer.concat([glb.subarray(0,20),json,pad,glb.subarray(end)]);
  result.writeUInt32LE(result.length,8);
  result.writeUInt32LE(json.length+pad.length,12);
  writeFileSync(path,result);
}
