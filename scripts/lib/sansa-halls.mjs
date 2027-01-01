// Geungnakjeon: Commons Korea-Andong-Bongjeongsa 3040-06 Geungnakjeon.JPG
// and 안동봉정사극락전.jpg. Tongdosa: Korea-Tongdosa-09.jpg, Korea-Tongdosa-02.jpg
// and 통도사 금계단.jpg. Estimated geometry, generated surfaces and lettering.
import {execFileSync} from "node:child_process";
import {PNG} from 'pngjs';
import {statSync} from 'node:fs';
import sharp from 'sharp';
import {NodeIO} from '@gltf-transform/core';
import {weld} from '@gltf-transform/functions';
import {addBlob,addBox,addQuad,addStrut,addEntasisPillar,addPolyFrustum,createHeritageBuilder,exportHeritageGlb} from './heritage-park-kit.mjs';
import {stoneWash} from './stone-wash.mjs';
import {finishStone} from './stone-grain.mjs';
import {tileCourses} from './tile-courses.mjs';

const both=[-1,1], ash=0xb6ae9d, light=0xd4ccba, dark=0x837d74, slate=0x414650;
const ochre=0xe49c55, red=0x863428, teal=0x276657, gold=0xd99639, ink=0x30221c;

export async function buildSansaHall(id){
  if(!['andong-bongjeongsa-geungnakjeon','yangsan-tongdosa-daeungjeon'].includes(id))throw Error(id);
  const small=id==='andong-bongjeongsa-geungnakjeon';
  const b=createHeritageBuilder({waterOpts:{rough:.88,metal:.02}});
  const uv=[],labels=[];
  const oak=small?red:0x795036, green=small?teal:0x685839;
  const X=small?4.75:6.47,Z=small?3.12:9.36,F=small?1.02:1.4;
  const H=F+(small?3.18:4.27),E=small?5.07:7.34;
  const box=(x,y,z,w,h,d,c)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,c,0,{bottom:y>=H});
  const bar=(a,d,r,c)=>addStrut(b,a,d,r,c);
  const disc=(x,y,z,h,r,t,c,n=12)=>addPolyFrustum(b,{cx:x,cz:z,y0:y,y1:y+h,r0:r,r1:t,sides:n,hex:c});
  const oval=(x,y,z,rx,ry,rz,hex)=>addBlob(b,{x,y,z,rx,ry,rz,hex,jit:0,sub:1});
  const tile=(a,d,e,f,side=false)=>{
    addQuad(b,a,d,e,f,0xffffff,1);
    for(const [x,,z] of [a,d,e,f])uv.push(...(side?[z/2.25,x/2.25]:[x/2.25,z/2.25]));
  };
  const plaque=(map,y,w,h,text)=>{
    const p=(u,v)=>map(u*w,y+h*v,.47);
    addQuad(b,p(-.5,0),p(.5,0),p(.5,1),p(-.5,1),0xffffff,2);
    labels.push(text);
  };
  const A=small?6.1:8.25,B=small?4.03:10.76;
  box(0,-2,0,A*2-.16,F+1.78,B*2-.16,dark);
  box(0,F-.22,0,2*A,.22,2*B,light);
  for(const s of both){
    for(let i=0;i<10;i++)for(let j=0;j<2;j++){
      const h=(F-.22)/2;
      box((i-4.5)*A/5,h*j,s*(B-.064),A/5-.016,h-.014,.12,[light,ash,0xbab5aa][(i+j)%3]);
      box(s*(A-.064),h*j,(i-4.5)*B/5,.12,h-.014,B/5-.016,[ash,0xbab5aa,light][(i+j)%3]);
    }
  }
  function stair(side,n,w){
    const edge=side?A:B;
    const at=(u,y,v)=>side?[v,y,-u]:[u,y,v];
    for(let i=0;i<n;i++){
      const top=F*(1-(i+1)/(n+1));
      box(...at(0,-.48,edge+(i+.5)*.32),side?.32:w,top+.48,side?w:.32,i%2?ash:light);
    }
    for(const s of both){
      const u=s*(w/2+.108);
      bar(at(u,F+.04,edge),at(u,.14,edge+n*.32),.13,ash);
      if(!small){
        for(let j=0;j<8;j++){
          const t=j*Math.PI/4;
          oval(...at(u+.108*Math.cos(t),.215+.108*Math.sin(t),edge+n*.32+.1),.057,.061,.059,light);
        }
      }
    }
  }
  stair(false,small?5:7,small?1.8:3.14);
  if(!small)stair(true,7,3.14);
  box(0,F,0,2*X,.065,2*Z,0x67452e);
  box(0,H,0,2*X,.15,2*Z,ink);
  for(const side of [false,true])for(const s of both){
    const U=side?Z:X,V=side?X:Z;
    const count=side?(small?4:5):3;
    const pitch=2*U/count;
    const p=(x,y,d)=>side?[s*(V+d),y,-s*x]:[s*x,y,s*(V+d)];
    const block=(u,y,d,w,h,t,c)=>box(...p(u,y,d),side?t:w,h,side?w:t,c);
    const face=(x,y,d,w,h,c)=>addQuad(b,p(x,y,d),p(x+w,y,d),p(x+w,y+h,d),p(x,y+h,d),c);
    for(let i=0;i<count;i++){
      const x=(i+.5)*pitch-U;
      const open=(s>0||(!side&&!small)) && i===Math.floor(count/2) && (!side||!small);
      const opening=open?(small?1.58:1.74):0;
      const color=small?ochre:0x775039;
      block(x,H-.68,0,pitch,.71,.16,color);
      if(open){
        for(const k of both)block(x+k*(pitch+opening)/4,F,-.04,(pitch-opening)/2,H-F-.68,.18,color);
        for(const k of both)block(x+k*(opening/2+.086),F,.08,.172,H-F-.66,.22,oak);
        block(x,F,.04,opening,.17,.32,oak);
      }else block(x,F,-.04,pitch,H-F-.68,.18,color);
      if(small){
        if(!side&&!open){
          block(x,F+.81,.085,1.73,1.31,.105,red);
          block(x,F+.89,.15,1.58,1.15,.06,ink);
          for(let j=-9;j<=9;j++)block(x+j*.08,F+.89,.195,.047,1.15,.05,0x7b302d);
          for(const h of [1.01,1.88])block(x,F+h,.226,1.61,.054,.04,red);
        }
        // Painted brackets sit above the posts only. The central floral panel
        // between them lies flush against the beam.
        for(const k of both)bar(p(x,H-.43,.135),p(x+k*.49,H-.65,.135),.05,green);
        block(x,H-.47,.13,.16,.19,.12,gold);
        for(const d of [-1,1])block(x+d*(pitch/2-.26),F+.24,.072,.038,H-F-.97,.025,0xf6d47d);
      }else{
        const leaves=4,w=(pitch-.39)/leaves;
        for(let j=0;j<leaves;j++){
          if(open&&(j===1||j===2))continue;
          const a=x+(j-leaves/2)*w;
          block(a+w/2,F+.33,.086,w-.018,3.22,.099,oak);
          face(a+.072,F+.87,.15,w-.144,2.54,0x493128);
          for(let k=0;k<5;k++)face(a+.078+(w-.18)*k/4,F+.87,.161,.029,2.54,0xaa8158);
          for(let k=1;k<14;k++)face(a+.069,F+.87+2.54*k/14,.174,w-.14,.03,0x996c47);
          for(const y of [.78,2.84,3.36])block(a+w/2,F+y,.17,w,.065,.07,0x976640);
          block(a+w*.75,F+1.17,.19,.069,.13,.06,ink);
        }
      }
    }
    for(const [y,h,d,c] of [[F+.125,.12,.19,oak],[H-.72,.135,.25,green],[H-.57,.044,.27,small?gold:oak],[H-.16,.22,.35,oak],[H+.37,.14,.57,green],[E-.28,.16,1.24,oak]]){
      if(y===F+.125 && (side ? !small&&s>0 : !small||s>0))continue;
      block(0,y,d/2,U*2+.35,h,.19,c);
    }
    for(let i=0;i<=count;i++){
      if(side&&(i===0||i===count))continue;
      const u=i*pitch-U,[x,,z]=p(u,F,0);
      box(x,F,z,.69,.16,.69,ash);
      addEntasisPillar(b,x,z,F+.15,H,.215,small?.241:.252,.189,oak,12);
    }
    block(0,H,-.09,U*2,E-H+.04,.2,small?red:0x503622);
    if(!small)for(let i=0;i<3;i++)block(0,H+.23+i*.47,.17+i*.18,U*2+.26,.11,.24,i===1?green:oak);
    const n=small?count:count*3;
    for(let i=0;i<=n;i++){
      const u=i*2*U/n-U;
      for(let k=0;k<(small?3:4);k++){
        const y=H-.18+k*(small?.26:.38),d=.18+k*(small?.24:.305);
        block(u,y,d,.21,.18,.42+d*.55,green);
        block(u,y+.128,d,.43+k*.157,.094,.256,k%2?oak:green);
        block(u,y+.021,d*1.275+.224,.137,.108,.037,small?0xd8b058:0x946943);
      }
      bar(p(u,H+.08,.1),p(u,E-.14,.97),.082,green);
    }
    if(!side||!small){
      const names=side?(s>0?'壇戒剛金':'會勝悲大'):(s>0?'殿雄大':'宮寶滅寂');
      const w=small?1.47:2.22,h=small?.48:.66;
      block(0,H-.43,.32,w+.1,h+.08,.25,ink);
      plaque(p,H-.39,w,h,small?'殿樂極':names);
    }
  }
  // A plain gable at Bongjeongsa. At Tongdosa a north-south ridge
  // meets the projecting east half roof above the altar entrance.
  const roof=(...args)=>templeRoof({b,bar,tile,small,X,Z,H,E,green,oak},...args);
  if(small){
    roof(false,6.55,4.72,7.57);
    seatedAltar({box,disc,oval,bar,F,H,green});
    // Three-storey stone pagoda on the approach, west of the central flight.
    const x=-1.86,z=8.35;
    const block=(y,h,w,c)=>box(x,y,z,w,h,w,c);
    block(-1,1.22,2.09,ash);
    for(let j=0;j<2;j++){
      block(.22+.38*j,.28,1.65-.39*j,dark);
      block(.5+.38*j,.1,1.81-.33*j,ash);
    }
    let y=.98;
    for(let i=0;i<3;i++){
      const h=i===0?.83:.27,w=.72-i*.094;
      block(y,h,w,0x958e82);
      for(const s of both)for(const t of both)box(x+s*(w-.075)/2,y,z+t*(w-.075)/2,.09,h,.09,ash);
      y+=h;
      for(let j=0;j<4;j++)block(y+j*.045,.045,w+.16+j*.108,dark);
      block(y+.18,.08,w+.79,ash);
      for(let j=0;j<5;j++)block(y+.26+j*.045,.045,w+.66-j*.158,ash);
      y+=.485;
    }
    // Low protective fence around the stone base.
    for(const s of both)for(const side of [false,true]){
      const p=(u,y)=>side?[x+s*1.33,y,z+u]:[x+u,y,z+s*1.33];
      for(const h of [.18,.58])bar(p(-1.33,h),p(1.33,h),.022,ink);
      for(let i=-5;i<(side?5:6);i++){
        if(side&&i===-5)continue;
        const u=i*.266;
        bar(p(u,0),p(u,.63),.021,ink);
      }
    }
    disc(x,y,z,.24,.24,.115,dark);
    oval(x,y+.27,z,.14,.18,.14,ash);
  }else{
    roof(true,11.71,8.74,11.44);
    roof(false,8.74,7.23,11.38,true);
    // No Buddha in the hall. The rear opening looks onto the relic altar.
    box(0,F+.11,-5.7,9.25,1.15,1.27,oak);
    box(0,F+1.26,-5.7,9.45,.12,1.42,gold);
    const z=-28.8;
    box(0,-2,z,30,3.84,29.4,ash);
    box(0,1.84,z,30.4,.2,29.8,light);
    // The lower landing meets the raised hall floor.
    for(let i=0;i<4;i++)box(0,-2,-13.5075+i*.785,6,3.88-i*.16,.785,ash);
    for(const s of both)for(const side of [false,true]){
      const p=(u,y,v)=>side?[s*v,y,z+u]:[u,y,z+s*v];
      for(let i=-6;i<=6;i++){
        const a=2.12*i;
        if(!side||Math.abs(i)<6){
          box(...p(a,2.04,12.72),.36,1.13,.36,ash);
          box(...p(a,3.17,12.72),.44,.14,.44,light);
          disc(...p(a,3.31,12.72),.2,.218,.064,ash,8);
        }
        if(i<6){
          for(const h of [2.35,2.95])bar(p(a,h,12.72),p(a+2.12,h,12.72),.081,light);
          bar(p(a+1.06,2.36,12.72),p(a+1.06,2.95,12.72),.091,ash);
        }
      }
    }
    for(let j=0;j<2;j++){
      const w=17.4-j*5.6,y=2.04+j*1.24;
      box(0,y,z,w,1.01,w,dark);
      box(0,y+1.01,z,w+.57,.23,w+.57,light);
      for(const s of both)for(let i=-4;i<=4;i++){
        const x=i*w/9;
        box(x,y+.11,z+s*w/2,w/9-.06,.82,.12,ash);
        box(s*w/2,y+.11,z+x,.12,.82,w/9-.06,ash);
      }
    }
    for(const [y,h,r,t,c] of [[4.52,.25,2.18,2,ash],[4.77,.22,1.86,1.47,light],[4.99,.29,1.32,1.02,dark],[5.28,.14,1.49,1.42,ash],[5.42,.25,1.35,1.2,light],[5.67,.83,1.19,1.09,ash],[6.5,.48,1.09,.91,ash],[6.98,.32,.91,.56,ash],[7.3,.12,.61,.54,light],[7.42,.3,.37,.15,dark]])disc(0,y,z,h,r,t,c,24);
    for(let i=0;i<14;i++){
      const a=i*Math.PI/7;
      oval(1.17*Math.sin(a),5.69,z+1.17*Math.cos(a),.195,.24,.195,light);
    }
    for(const s of both){
      const x=s*4.38;
      disc(x,0,13, .45,.73,.47,ash,8);
      disc(x,.45,13,1.27,.22,.2,light,8);
      disc(x,1.72,13,.18,.54,.57,ash,8);
      disc(x,1.9,13,.56,.36,.36,dark,8);
      disc(x,2.46,13,.31,.72,.15,light,8);
      disc(x,2.77,13,.31,.13,.035,ash,8);
    }
  }
  return writeTemple({b,id,uv,labels,F,small});
}

export async function writeTemple({b,id,uv,labels,F,small=false,flowerUV=[],baseLight=()=>.29,finishGeometry}){
  const outPath='public/models/heroes/'+id+'.glb';
  const stats=await exportHeritageGlb(b,{prefix:id,outPath});
  const io=new NodeIO(),doc=await io.read(outPath);
  stoneWash(doc,14,48,[.48,.29,.125]);
  finishStone(doc);
  const [body,roofMesh,sign]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
  const pos=body.getAttribute('POSITION'),wash=body.getAttribute('TEXCOORD_0');
  // A second ramp preserves the reds and golds under the warm night lights.
  const ramp=body.getMaterial().getEmissiveTexture(),png=PNG.sync.read(ramp.getImage());
  for(let i=128;i<256;i++){
    png.data[i*4+1]*=.67;
    png.data[i*4+2]*=.41;
  }
  ramp.setImage(PNG.sync.write(png));
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]);
    const [r,g]=body.getAttribute('COLOR_0').getElement(i,[]);
    const altar=small ? z<0&&Math.abs(x)<1 : flowerUV.length>0&&x<-5&&x>-7.9&&Math.abs(z)<2.2;
    let gain=.34+.56*Math.exp(-Math.abs(x)/3);
    if(y<F) gain=baseLight(x,y,z);
    else if(z<-14) gain=.56;
    else if(altar) gain=small ? .99 : 1.17;
    wash.setElement(i,[Math.min(.99,Math.max(.006,gain*wash.getElement(i,[])[0])),r>g*2&&!altar?.75:.25]);
  }
  tileCourses(doc,roofMesh,uv);
  const n=labels.length+(flowerUV.length?2:0);
  const flowers=flowerUV.length ? '<defs><pattern id="petals" patternTransform="scale(.333333)" width="64" height="64" patternUnits="userSpaceOnUse">'+
    '<rect width="64" height="64" fill="#dbcdb1"/><path d="M0 0L64 64M0 64L64 0M32 0V64M0 32H64" stroke="#6d4933" stroke-width="5"/>'+
    Array.from({length:8},(_,i)=>'<ellipse cx="32" cy="20" rx="5" ry="10" fill="'+(i%2?'#995644':'#476956')+'" transform="rotate('+45*i+' 32 32)"/>').join('')+
    '<circle cx="32" cy="32" r="6" fill="#e6b464"/></pattern></defs><rect y="'+128*labels.length+'" width="512" height="256" fill="url(#petals)"/>' : '';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="'+128*n+'"><rect width="512" height="'+128*n+'" fill="#241b13"/>'+
    labels.map((name,i)=>'<text x="256" y="'+(101+i*128)+'" text-anchor="middle" font-family="Noto Serif CJK KR" font-weight="bold" font-size="100" fill="#ecc47a">'+name+'</text>').join('')+flowers+'</svg>';
  const tex=doc.createTexture('Temple plaques').setImage(await sharp(Buffer.from(svg)).png().toBuffer()).setMimeType('image/png');
  sign.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setBuffer(doc.getRoot().listBuffers()[0])
    .setArray(new Float32Array(labels.flatMap((_,i)=>[0,(i+1)/n,1,(i+1)/n,1,i/n,0,i/n]).concat(flowerUV))));
  sign.getMaterial().setBaseColorTexture(tex).setEmissiveTexture(tex).setEmissiveFactor([.26,.195,.11]);
  for(const p of [body,roofMesh]){
    const c=p.getAttribute('COLOR_0');
    c.setArray(Uint8Array.from(c.getArray(),v=>Math.round(255*v))).setNormalized(true);
  }
  wash.setArray(Uint16Array.from(wash.getArray(),v=>Math.round(v*65535))).setNormalized(true);
  finishGeometry?.(doc);
  await doc.transform(weld());
  await io.write(outPath,doc);
  execFileSync('node_modules/.bin/gltfpack',['-i',outPath,'-o',outPath,'-kn','-km','-ke','-vp','16','-vt','16','-vn','8']);
  return {...stats,bytes:statSync(outPath).size};
}

export function seatedAltar({box,disc,oval,bar,F,H,green}){
    // The altar and canopy are visible through the open doors.
    box(0,F+.07,-1.7,3.24,.63,1.83,red);
    for(let j=0;j<3;j++)disc(0,F+.7+.11*j,-1.45,.12,.71-j*.064,.68-j*.05,gold);
    oval(0,2.14,-1.45,.53,.19,.35,gold);
    oval(0,2.54,-1.45,.38,.51,.29,gold);
    oval(0,3.12,-1.45,.23,.28,.22,gold);
    oval(0,3.31,-1.45,.22,.146,.22,ink);
    // Downcast eyes, urna, elongated ears and a folded robe.
    oval(0,3.427,-1.45,.099,.059,.1,ink);
    oval(0,3.094,-1.245,.033,.067,.029,0xf9bb57);
    oval(0,3.205,-1.25,.017,.017,.016,light);
    bar([-.047,3.012,-1.255],[.047,3.012,-1.255],.009,0x9c4124);
    for(const k of both){
      oval(k*.217,3.071,-1.45,.045,.119,.059,gold);
      bar([k*.038,3.128,-1.231],[k*.123,3.143,-1.269],.009,ink);
      bar([k*.042,3.171,-1.243],[k*.135,3.18,-1.294],.012,0x753914);
      oval(k*.081,2.276,-1.087,.108,.042,.078,0xf6b95a);
      oval(k*.306,2.195,-1.315,.262,.134,.236,0xe29b41);
      for(let j=0;j<3;j++){
        const y=2.529+j*.068;
        bar([0,y,-1.154],[k*.169,y+.06,-1.184],.014,0xffc367);
        bar([k*.169,y+.06,-1.184],[k*.274,y+.189,-1.281],.014,0xffc367);
      }
      bar([k*.32,2.77,-1.46],[k*.42,2.32,-1.23],.105,gold);
      bar([k*.42,2.32,-1.23],[k*.064,2.26,-1.11],.083,gold);
    }
    for(let i=0;i<4;i++)box(0,H-.49+i*.123,-1.35,2.1+i*.34,.12,1.59+i*.23,[gold,red,green,gold][i]);
}

export function templeRoof({b,bar,tile,small,X,Z,H,E,green,oak,rafters,hipWidth=2.91},axisZ,half,depth,peak,branch=false,cz=0){
    const map=(u,y,v)=>axisZ?[v,y,u+cz]:[u,y,v+(branch?-2.82:0)+cz];
    const start=branch?0:-half,hip=small?0:hipWidth;
    const lift=(u,t)=>E+.76*(Math.abs(u)/half)**5+(peak-E-.47*(Math.abs(u)/half)**5)*(1-t)**1.53;
    const eave=(u,v)=>map(u,lift(u,Math.abs(v)/depth),v);
    const drop=([x,y,z],h)=>[x,y-h,z];
    for(const s of both){
      const point=(u,t)=>{
        const trim=hip*Math.min(1,2*(1-t));
        const a=start+(branch?0:trim),d=half-trim;
        return eave(a+(d-a)*u,s*depth*t);
      };
      for(let j=0;j<8;j++)for(let i=0;i<16;i++){
        const a=j/8,d=a+.125,u=i/16,v=u+.0625;
        tile(point(u,a),point(v,a),point(v,d),point(u,d),axisZ);
      }
      for(let i=0;i<16;i++){
        const a=point(i/16,1),d=point((i+1)/16,1);
        addQuad(b,a,d,drop(d,.22),drop(a,.22),slate);
        const inside=u=>map(u*(axisZ?Z:X),E-.17,s*(axisZ?X:Z));
        if(!branch)addQuad(b,drop(a,.22),drop(d,.22),inside((i+1)/8-1),inside(i/8-1),small?0x9a5936:0x74472e);
      }
      if(!branch){
        const n=rafters??(small?40:56);
        for(let i=0;n&&i<=n;i++){
          const u=i*2/n-1,edge=point(i/n,1);
          const inner=map(u*(axisZ?Z:X),E-.24,s*(axisZ?X:Z));
          bar(inner,drop(edge,.28),.073,green);
          const tip=map(u*half,edge[1]-.28,s*(depth+.085));
          bar(drop(edge,.28),tip,.066,small?light:0x976b42);
        }
      }
      if(branch&&s<0)continue;
      const end=(v,t)=>map(s*(half-hip*(1-t)),lift(s*(half-hip*(1-t)),.5+.5*t),v*depth*(.5+.5*t));
      if(hip){
        for(let j=0;j<5;j++){
          const a=j/5,d=(j+1)/5;
          tile(end(-1,a),end(1,a),end(1,d),end(-1,d),!axisZ);
        }
        addQuad(b,end(-1,1),end(1,1),drop(end(1,1),.26),drop(end(-1,1),.26),slate);
        const inner=u=>map(s*(half-1.96),E-.21,u*depth*.78);
        addQuad(b,drop(end(-1,1),.26),drop(end(1,1),.26),inner(1),inner(-1),oak);
        if(rafters!==0)for(let j=-15;j<=15;j++)bar(drop(end(j/15,1),.3),inner(j/15),.076,oak);
      }
      const x=s*(half-hip);
      for(let i=-12;i<12;i++){
        const v=i*depth*(small?1:.5)/12,d=(i+1)*depth*(small?1:.5)/12;
        const y=small?H+.02:lift(x,.5)-.04;
        const a=eave(x,v),c=eave(x,d);
        addQuad(b,map(x,y,v),map(x,y,d),c,a,i%2?ink:0x59402f);
        bar(a,c,.127,slate);
      }
      if(hip)for(const t of both)for(let j=0;j<5;j++)bar(end(t,j/5),end(t,(j+1)/5),.127,slate);
      if(small)for(const t of both){
        bar(map(s*X,H,t*Z),map(s*X,peak-.12,0),.108,green);
        bar(map(x,H,t*depth),map(x,H,0),.1,oak);
      }
    }
    const ridge=i=>{
      const u=start+(branch?0:hip)+(half-start-hip*(branch?1:2))*i/18;
      return map(u,lift(u,0)+.09,0);
    };
    for(let i=0;i<18;i++)bar(ridge(i),ridge(i+1),.18,slate);
  }
