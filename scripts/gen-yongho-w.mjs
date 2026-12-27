// Yongho-dong, Busan. Footprints from OpenStreetMap contributors (ODbL).
import fs from 'node:fs';
import {PNG} from 'pngjs';
import {createHeritageBuilder,addQuad,addBox,addStrut,mulberry32,BUCKET} from './lib/heritage-park-kit.mjs';
import {edges,roof,shadow,silver} from './lib/residential-shell.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=188350,z=269928,deck=12.6,top=246.8;
const towers=[
  // A, way 783628296
  [-124,-58,[[-3.9,-19.3],[6.5,-31.4],[27.1,-12.7],[17.1,-1.2],[17.9,1.4],[20.2,8.5],[12.3,10.9],[11.3,8.1],[5.6,12.1],[6.9,22.6],[-2.0,23.9],[-4.4,7.5],[-2.5,5.1],[-4.8,2.9],[-7.0,5.4],[-23.4,7.2],[-24.3,-1.4],[-13.2,-3.2],[-12.2,-10.4],[-15.1,-10.7],[-13.8,-20.2]]],
  // B, way 783628293
  [-44,-58,[[0.8,-19.8],[13.2,-29.9],[30.3,-7.8],[18.5,1.8],[19.9,11.8],[11.6,12.8],[11.2,9.9],[4.9,12.7],[4.8,22.7],[-4.2,21.5],[-4.2,6.5],[-1.9,4.4],[-3.8,1.8],[-6.4,3.9],[-22.8,2.7],[-22.2,-5.8],[-11.1,-5.6],[-8.8,-12.6],[-11.7,-13.4],[-8.8,-22.5]]],
  // C, way 783628294
  [92,39,[[0.9,-19.7],[13.5,-29.6],[30.2,-7.2],[18.2,2.2],[19.5,12.3],[11.2,13.1],[10.8,10.2],[4.4,12.9],[3.8,23.5],[-5.2,23.1],[-4.5,6.5],[-2.2,4.5],[-4.0,1.9],[-6.7,3.9],[-23.1,2.4],[-22.4,-6.1],[-11.2,-5.7],[-8.8,-12.6],[-11.7,-13.5],[-8.6,-22.6]]],
  // D, way 783628295
  [63,112,[[7.5,-18.6],[22.6,-23.4],[30.8,3.5],[16.5,8.1],[14.3,18.0],[6.2,15.9],[6.8,13.0],[-0.1,13.3],[-4.2,23.1],[-12.5,19.5],[-6.3,4.1],[-3.5,3.1],[-4.3,0.0],[-7.5,0.9],[-22.4,-6.3],[-18.9,-14.0],[-8.5,-9.7],[-4.0,-15.3],[-6.4,-17.2],[-0.5,-24.6]]],
];
// W Square, way 1239088448
const plan=[[89.2,149.5],[155.4,49.4],[157.4,45.5],[-56.5,-107.5],[-60.6,-103.8],[-88.1,-83.4],[-109.6,-98.2],[-139.2,-79.1],[-155.7,-56.3],[-117.8,-27.5],[-109.3,-21.5],[-96.3,-40.5],[-103.0,-59.5],[-92.5,-68.3],[91.9,66.2],[81.0,80.3],[59.9,84.3],[39.6,91.7],[23.7,114.2],[58.4,138.3],[63.8,130.6]];
const b=createHeritageBuilder({emissive:[1,1,1],waterOpts:{rough:.28,metal:.27}});
const random=mulberry32(783628296),ice=0xdce3e6,blue=0x435876;
const uv=[],day=new PNG({width:256,height:256}),night=new PNG({width:256,height:256});
const pixel=(u,v,rgb,light)=>{
  const at=(v*256+u)*4;
  day.data.set([...rgb,255],at);
  night.data.set([...light,255],at);
};
// 66 residential levels above the three retail floors. Warm rooms in clusters.
for(let j=0;j<66;j++)for(let k=0;k<64;k+=4){
  const occupied=random()<.29;
  const hue=random()<.78?[255,225,141]:[196,222,233];
  for(let i=k;i<k+4;i++){
    const lit=occupied&&random()<.68,vary=Math.floor(random()*17+j*.26);
    for(let u=0;u<4;u++)for(let v=0;v<3;v++){
      const frame=!u||!v;
      pixel(i*4+u,255-j*3-v,frame?[60,88,116]:[64+vary,98+vary,126+vary],
        lit&&!frame?hue.map(c=>c*(v===1?.46:.93)):[3,6,10]);
    }
  }
}
const lamps=[[[212,219,229],[255,243,202]],[[209,215,229],[245,185,213]],
  [[89,105,116],[175,135,84]],[[202,211,215],[239,58,32]]];
for(let u=0;u<256;u++)for(let v=0;v<56;v++)pixel(u,v,...lamps[u>>6]);
function light(band,l,r,y,h,d,id){
  band(l,r,y,h,d,0xffffff,BUCKET.WATER);
  for(let i=0;i<4;i++)uv.push((id+.5)/4,.1);
}
const far=[],walls=[],coll=[{pts:plan,h:deck}];
edges(b,plan,(i,len,p,band)=>{
  band(0,1,-7,deck,0,shadow);
  const bays=Math.ceil(len/4);
  for(let j=0;j<bays;j++){
    const l=j/bays,r=(j+1)/bays;
    for(let k=0;k<3;k++){
      const y=k*4.2;
      if(random()<.37)light(band,l,r,y+.25,y+3.36,.08,2);
      else band(l,r,y+.25,y+3.36,.08,blue);
    }
    band(l,l+.16/len,0,deck,.12,silver);
  }
  for(const y of [3.35,7.55,11.75]){
    band(0,1,y,y+.83,.16,ice);
    band(0,1,y+.04,y+.21,.22,blue);
  }
  if(len<27)return;
  const doors=len>180?[.2,.5,.8]:[.5];
  for(const mid of doors){
    const left=mid-7/len,right=mid+7/len;
    const at=t=>mid+t/len;
    band(left,right,.02,7.5,.34,blue);
    for(let j=-3;j<3;j++){
      const a=at(j*2),c=at(j*2+2);
      light(band,a,c,.14,3.68,.42,2);
      band(a,c,4.38,7.32,.43,shadow);
      addStrut(b,p(a,0,.51),p(a,7.4,.51),.13,silver);
    }
    for(const d of [-6,6]){
      addStrut(b,p(at(d),0,.52),p(at(d),7.5,.52),.22,ice);
      addStrut(b,p(at(d),7.5,.4),p(at(d),4.2,3.7),.11,silver);
    }
    for(const d of [-.2,.2])addStrut(b,p(at(d),1,.6),p(at(d),2.1,.6),.055,shadow);
    addQuad(b,p(left,4.1),p(right,4.1),p(right,4.1,4),p(left,4.1,4),silver);
    addQuad(b,p(left,3.8),p(left,3.8,4),p(right,3.8,4),p(right,3.8),shadow);
    band(left,right,3.74,4.22,4,ice);
    light(band,left,right,3.79,3.91,4.02,0);
    for(let j=0;j<5;j++)band(left,right,4.6+j*.54,4.78+j*.54,.59,silver);
  }
});
roof(b,plan,deck);

const peak=232.8,rise=(peak-deck)/66;
for(const [a,c,local] of towers){
  const pts=local.map(([u,v])=>[u+a,v+c]);
  coll.push({pts,h:peak});
  const cap=pts.slice(0,4);
  edges(b,pts,(i,len,p,band)=>{
    const bays=Math.max(1,Math.round(len/1.9)),offset=Math.floor(random()*(64-bays));
    const l=offset/64,r=(offset+bays)/64;
    band(0,1,-7,deck,0,blue);
    band(0,1,deck,peak,0,0xffffff,BUCKET.WATER);
    uv.push(l,255.5/256,l,58.5/256,r,58.5/256,r,255.5/256);
    if(len<4)return;
    for(const j of [27,54]){
      const y=deck+j*rise;
      band(0,1,y,y+2.55,.26,ice);
      band(0,1,y-.48,y,.21,silver);
    }
    if(i===1){
      for(let j=1;j<12;j++){
        const u=j/12;
        band(u-.003,u+.003,deck,peak,.23,silver);
      }
      for(let j=0;j<66;j++){
        const y=deck+j*rise;
        band(0,1,y+.62,y+.76,.13,blue);
      }
      band(.302,.36,deck,peak,.38,silver);
      light(band,.311,.351,deck+1,peak-.3,.42,0);
      for(const u of [.04,.64,.96])band(u,u+.012,deck,peak,.2,blue);
    }else if(len>8){
      for(let j=0;j<66;j++){
        const y=deck+j*rise;
        band(0,1,y,y+.49,.15,ice);
      }
    }
  });
  roof(b,pts,peak);
  edges(b,cap,(i,len,p,band)=>{
    band(0,1,peak,top,0,ice);
    band(0,1,peak,peak+.82,.14,silver);
    if(i===1){
      for(let j=0;j<14;j++){
        const u=j/14;
        light(band,u,u+.066,peak+1,top-.67,.18,1);
        band(u,u+.005,peak+.65,top,.24,silver);
      }
    }else{
      for(let j=0;j<11;j++)band(.06,.94,peak+2+j*.89,peak+2.34+j*.89,.16,silver);
    }
    band(0,1,top-.6,top,.14,ice);
    light(band,0,.042,top-.65,top,.16,3);
  });
  roof(b,cap,top-1.05);
  const [cx,cz]=[0,1].map(i=>cap.reduce((s,v)=>s+v[i]/4,0));
  // Recess the plant deck below the parapet.
  for(let k=-2;k<=2;k++){
    const u=cx+k*2.1;
    addBox(b,u-.88,u+.88,top-1.05,top-.04,cz-2.3,cz+2.3,silver);
    for(let j=-3;j<=3;j++){
      const v=cz+j*.57;
      addQuad(b,[u-.71,top,v-.19],[u-.71,top,v+.19],
        [u+.71,top,v+.19],[u+.71,top,v-.19],shadow);
    }
  }
  coll.push({pts:cap,h:top,low:peak});
  far.push(['f',a,-7,c,26,25,26,25,peak+7,8,.4,0x58728e],
    ['f',cx,peak,cz,16,11,16,11,top-peak,4,.2,ice]);
  walls.push(2,10);
}
await writeOffice({id:'yongho-w',name:'용호동 W와 W스퀘어',title:'Yongho The W and W Square',gu:'부산 남구',
  x,z,top,deck,dem:2.44,treeRadius:21,plan,coll,far,walls,radius:177,b,uv,day,night,glassShadow:true,
  notes:'Original geometry by scripts/gen-yongho-w.mjs. Footprints from OpenStreetMap contributors (ODbL). Exterior and lighting estimated. See audit/regional-landmarks/yongho-w.md.'});
// Keep the compact world index used by the client.
const world='public/data/world-static.json';
fs.writeFileSync(world,JSON.stringify(JSON.parse(fs.readFileSync(world)))+'\n');
