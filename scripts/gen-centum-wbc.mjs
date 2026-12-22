// Suyeong Bay, Centum City. OpenStreetMap contributors (ODbL).
// WBC 101, 102 and Centum Leaders Mark, ways 421026803, 421026802 and 421026805.
import {ShapeUtils,Vector2} from 'three';
import {PNG} from 'pngjs';
import {createHeritageBuilder,addBox,addQuad,addStrut,mulberry32,BUCKET} from './lib/heritage-park-kit.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const sites=[
  {id:'busan-wbc-101',name:'부산 WBC 더 팰리스 101동',title:'Busan WBC The Palace 101',x:189973,z:266365,dem:2.6,top:186.8,
    plan:[[-11.3,-14.8],[-19.8,-10.8],[-18.9,-2.1],[-11.5,1.3],[-7.2,9.1],[-7.0,18.4],[1.1,22.7],[8.9,17.6],[8.7,9.5],[12.2,1.5],[19.2,-4.0],[18.8,-11.8],[12.2,-16.3],[5.0,-10.4],[-5.5,-9.7]]},
  {id:'busan-wbc-102',name:'부산 WBC 더 팰리스 102동',title:'Busan WBC The Palace 102',x:190041,z:266400,dem:2.6,top:186.8,
    plan:[[-13.5,-17.5],[-1.3,-10.9],[0.7,-11.0],[12.3,-18.2],[20.3,-13.8],[20.7,-4.5],[12.8,0.7],[8.3,9.4],[8.7,19.1],[1.1,24.0],[-6.9,19.8],[-7.3,10.1],[-12.4,1.8],[-20.7,-2.8],[-21.0,-12.7]]},
  {id:'centum-leaders-mark',name:'센텀리더스마크',title:'Centum Leaders Mark',x:190106,z:266350,dem:3.32,top:179,
    plan:[[31.9,-2.3],[-14.7,28.8],[-32.7,1.7],[13.9,-29.4]]},
];
function edges(b,shape,visit){
  const path=ShapeUtils.isClockWise(shape.map(v=>new Vector2(...v)))?[...shape].reverse():shape;
  for(let i=0;i<path.length;i++){
    const [a,c]=path[i],[e,f]=path[(i+1)%path.length],len=Math.hypot(e-a,f-c);
    const p=(s,h,dist=0)=>[a+s*(e-a)+dist*(f-c)/len,h,c+s*(f-c)-dist*(e-a)/len];
    const band=(l,r,y,h,dist,color,m=0)=>addQuad(b,p(l,y,dist),p(l,h,dist),p(r,h,dist),p(r,y,dist),color,m);
    visit(i,len,p,band);
  }
}
function roof(b,shape,h){
  for(const tri of ShapeUtils.triangulateShape(shape.map(v=>new Vector2(...v)),[])){
    b.pushTri(0,...tri.reverse().map(i=>[shape[i][0],h,shape[i][1]]),shadow);
  }
}

const shadow=0x212e40,stone=0xd9d8d1,glass=0x324862,silver=0x94a5ac;
for(const {id,name,title,x,z,dem,top,plan} of sites){
  const office=id==='centum-leaders-mark',rows=office?41:49,deck=8;
  const peak=top-(office?13:11);
  const b=createHeritageBuilder({emissive:[1,1,1],waterOpts:{rough:.29,metal:.24}});
  const beam=(a,c,r=.16,color=silver)=>addStrut(b,a,c,r,color);
  const box=(...args)=>addBox(b,...args);
  const uv=[],day=new PNG({width:512,height:512}),night=new PNG({width:512,height:512});
  const random=mulberry32(x);
  // The upper atlas margin holds beacons, lobby glazing and indirect light.
  for(let i=0;i<512*70;i++)night.data.set(i%512<256?[255,18,5,255]:[243,173,88,255],i*4);
  for(let v=54;v<69;v++)for(let u=0;u<512;u++){
    const i=(v*512+u)*4;
    day.data.set([170,169,160,255],i);
    night.data.set(u<256?[253,192,84,255]:[156,176,180,255],i);
  }
  function trim(band,l,r,y,h,d,gold=false){
    band(l,r,y,h,d,0xffffff,BUCKET.WATER);
    for(let j=0;j<4;j++)uv.push(gold?.25:.75,61/512);
  }
  for(let j=0;j<rows;j++)for(let k=0;k<128;k+=4){
    const active=random()<(office?.19:.14),warm=random()<(office?.29:.68);
    const light=warm?[244,203,144]:[178,218,241];
    for(let col=k;col<k+4;col++){
      const lit=active&&random()<(office?.84:.55),tint=random()*19+j*.45;
      for(let u=0;u<4;u++)for(let v=0;v<9;v++){
        const i=((511-j*9-v)*512+col*4+u)*4;
        const frame=!u||v<2;
        day.data.set(frame?[42,57,72,255]:[27+tint,54+tint,77+tint,255],i);
        night.data.set(lit&&!frame?[...light.map(a=>a*(v>6?.97:.48)),255]:[3,7,11,255],i);
      }
    }
  }
  let column=0;
  const rise=(peak-deck)/rows;
  edges(b,plan,(i,len,p,band)=>{
    const bays=Math.max(2,Math.round(len/2));
    band(0,1,-7,deck,0,shadow);
    for(let k=0;k<bays;k++){
      const l=k/bays,r=(k+1)/bays,lit=random()<.48;
      band(l,r,.4,6.9,.06,lit?0xbba78a:glass,lit?BUCKET.GLOW:0);
      band(l,r,3.45,3.62,.11,shadow);
      beam(p(l,0,.16),p(l,deck,.16),.13);
    }
    band(0,1,7,deck,.15,stone);
    const entrance=office?len>45:i===(id.endsWith('101')?4:5);
    if(entrance){
      const a=.5-Math.min(.45,8/len),c=1-a;
      const at=t=>a+(c-a)*t;
      band(a,c,0,6.9,.32,shadow);
      for(let k=0;k<6;k++){
        const l=at(k/6),r=at((k+1)/6);
        band(l,r,.22,5.2,.38,0xa09373,BUCKET.GLOW);
        beam(p(l,0,.52),p(l,5.6,.52),.1);
        band(l,r,3.45,3.66,.55,shadow);
      }
      addQuad(b,p(a,5.6),p(c,5.6),p(c,5.6,3.8),p(a,5.6,3.8),silver);
      addQuad(b,p(a,5.45),p(a,5.45,3.8),p(c,5.45,3.8),p(c,5.45),shadow);
      band(a,c,5.42,5.83,3.8,silver);
      band(a,c,5.46,5.59,3.83,0xedc189,BUCKET.GLOW);
      for(let j=0;j<=6;j++){
        const s=at(j/6);
        beam(p(s,5.68),p(s,5.68,3.8),.12);
        if(j%2===0)beam(p(s,7.83,.19),p(s,5.7,3.55),.06);
      }
    }
    const l=column/128,r=(column+bays)/128,t=1-(rows*9-.5)/512;
    band(0,1,deck,peak,0,0xffffff,BUCKET.WATER);
    uv.push(l,1-.5/512,l,t,r,t,r,1-.5/512);
    column+=bays;
    beam(p(0,deck,.15),p(0,peak,.15),office?.28:.54,office?glass:stone);
    if(office){
      for(let k=0;k<bays;k+=3)beam(p(k/bays,deck,.08),p(k/bays,peak,.08),.09,shadow);
      if(len>45){
        for(let j=0;j<rows;j++){
          const y=deck+j*rise;
          band(.13,.87,y,y+.64,.18,silver);
          trim(band,.13,.87,y+.21,y+.54,.21);
        }
      }
    }else{
      for(const s of [.09,.78])band(s,s+.13,deck,peak,.19,stone);
      for(const j of [6,22,39,47]){
        const y=deck+j*rise;
        band(.18,.83,y,y+.89,.22,stone);
      }
      for(const j of [15,32]){
        const y=deck+j*rise;
        band(0,1,y,y+2.4,.21,stone);
        band(.34,.62,y-.85,y+3.2,.31,stone);
        band(.43,.53,y-.54,y+2.86,.34,glass);
      }
    }
  });
  if(column>128)throw Error('Window atlas overflow');
  roof(b,plan,peak);
  const far=[];
  if(office){
    edges(b,plan,(i,len,p,band)=>{
      band(0,1,peak,peak+6,.05,stone);
      const n=Math.ceil(len/4);
      for(let j=0;j<n;j++){
        const s=j/n;
        beam(p(s,peak+6,-2),p(s,top-1,-2),.38,shadow);
        beam(p(s,top-1,-2),p(s,top-1),.19);
      }
      band(0,1,top-1.4,top,0,shadow);
      trim(band,0,1,top-1.38,top-1.14,.07);
    });
    roof(b,plan,peak+6);
    roof(b,plan,top);
    const core=plan.map(([a,c])=>[a*.66,c*.66]);
    edges(b,core,(i,len,p,band)=>{
      band(0,1,peak+6,top-.6,0,glass);
      for(let j=1;j<7;j++)band(0,1,peak+6+j*.75,peak+6.18+j*.75,.08,silver);
    });
    far.push(['b',-.4,-7,-.3,56,peak+7,32.5,.589,glass],
      ['b',-.4,peak,-.3,56,top-peak,32.5,.589,stone]);
  }else{
    const upper=plan.map(([a,c])=>[a*.64,c*.64]);
    edges(b,plan,(i,len,p,band)=>{
      band(0,1,peak,peak+2,0,stone);
      trim(band,0,1,peak+1.2,peak+2,.12,true);
      const high=s=>p(s,top-.8).map((v,k)=>k===1?v:v*.64);
      addQuad(b,p(0,peak+2),high(0),high(1),p(1,peak+2),shadow);
      for(const t of [0,.33,.67])beam(p(t,peak+2),high(t),t?.1:.24);
      for(let j=1;j<=4;j++){
        const at=s=>p(s,peak+2).map((v,k)=>v+(high(s)[k]-v)*j/5);
        beam(at(0),at(1),.12,glass);
      }
      if(i%5===0){
        const [a,,c]=p(0,peak+2);
        box(a-.32,a+.32,peak+2,peak+2.56,c-.32,c+.32,0xed3221,BUCKET.GLOW);
      }
    });
    edges(b,upper,(i,len,p,band)=>trim(band,0,1,top-.8,top,0,true));
    roof(b,upper,top-.04);
    for(const c of [-3,0,3]){
      box(-4,4,top-.04,top-.02,c-1.18,c+1.18,silver);
      for(let j=-4;j<=4;j++)box(j*.81-.27,j*.81+.27,top-.02,top,c-1,c+1,shadow);
    }
    far.push(['f',0,-7,0,20,21,20,21,peak+7,9,.21,0x929aa2],
      ['f',0,peak,0,20,21,20,21,2,9,.21,stone],
      ['f',0,peak+2,0,20,21,12,13,top-peak-2,9,.21,shadow]);
  }
  await writeOffice({id,name,title,x,z,top,deck,gu:'부산 해운대구',dem,treeRadius:18,plan,
    coll:[{pts:plan,h:office?top:peak+2}],far,walls:office?[2,10]:[2,10,0],radius:office?36:27,b,uv,day,night,glassShadow:true,
    notes:'Original geometry by scripts/gen-centum-wbc.mjs. Outline and height from OpenStreetMap contributors (ODbL). Upper screens, entrances, facade and lighting estimated. References in audit/regional-landmarks/centum-wbc.md.'});
}
