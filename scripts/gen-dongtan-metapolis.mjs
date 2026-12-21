// Dongtan Metapolis. OpenStreetMap contributors (ODbL).
// Ways 464949011..14, 1159860283..84 and 1097964411..12.
import {ShapeUtils,Vector2} from 'three';
import {PNG} from 'pngjs';
import {createHeritageBuilder,addBox,addQuad,addStrut,mulberry32,BUCKET} from './lib/heritage-park-kit.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const blocks=[
  {key:'ab',x:8010,z:40112,dem:52.52,
    plan:[[-26,-85],[0,-78],[34.9,-63.3],[39.4,-62.2],[80.4,-52.4],[92.7,-49.5],[97.9,-48.3],[66.4,97.6],[17.1,87.9],[4.2,85.2],[-63.7,74.8]],
    towers:[
      {floors:66,top:249,shape:[[-28.8,-64.9],[-0.2,-75.4],[2.1,-68.1],[6.3,-67.9],[12.1,-64.6],[11.4,-61.0],[7.1,-56.2],[6.3,-51.9],[10.9,-37.8],[-13.4,-28.8],[-18.8,-42.6],[-22.2,-45.4],[-28.5,-46.4],[-31.4,-48.8],[-29.0,-54.9],[-25.9,-57.8]]},
      {floors:60,top:224,shape:[[-44.1,29.0],[-15.5,18.5],[-13.2,25.8],[-9.0,26.0],[-3.3,29.3],[-3.9,32.9],[-8.3,37.7],[-9.0,42.0],[-4.5,56.1],[-28.7,65.1],[-34.2,51.3],[-37.5,48.5],[-43.9,47.5],[-46.7,45.2],[-44.3,39.0],[-41.3,36.2]]},
    ]},
  {key:'cd',x:7981,z:40335,dem:53.31,
    plan:[[-44,-62.2],[6.3,-57.0],[33.8,-53.3],[45.3,-51.7],[46.2,-48.0],[47.8,-37.6],[57.5,-29.8],[70.6,-27.9],[64.7,92.8],[10.6,87.5],[-6.7,86.8],[-55.5,86.3]],
    towers:[
      {floors:55,top:203,shape:[[-41.3,-45.1],[-13.4,-57.2],[-10.6,-50.1],[-6.4,-50.1],[-0.5,-47.2],[-1.0,-43.5],[-5.0,-38.5],[-5.5,-34.1],[-0.1,-20.4],[-8.1,-17.1],[-23.9,-10.0],[-30.1,-23.4],[-33.6,-26.1],[-40.0,-26.6],[-43.0,-28.8],[-41.0,-35.1],[-38.1,-38.1]]},
      {floors:66,top:247,shape:[[-46.7,45.3],[-18.8,33.1],[-16.0,40.3],[-11.9,40.3],[-5.9,43.2],[-6.4,46.9],[-10.4,51.9],[-10.9,56.2],[-5.6,70.0],[-13.6,73.3],[-29.3,80.4],[-35.5,67.0],[-39.0,64.3],[-45.4,63.8],[-48.4,61.6],[-46.4,55.3],[-43.5,52.3]]},
    ]},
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

const shadow=0x253341,stone=0xd5d2c6,silver=0x96a7ae;
for(const {key,x,z,dem,plan,towers} of blocks){
  const b=createHeritageBuilder({emissive:[1,1,1],waterOpts:{rough:.35,metal:.15}});
  const beam=(a,c,r=.18,color=stone)=>addStrut(b,a,c,r,color);
  const deck=20,top=Math.max(...towers.map(t=>t.top));
  const uv=[],coll=[{pts:plan,h:deck}],far=[];
  const random=mulberry32(z);
  const day=new PNG({width:512,height:512}),night=new PNG({width:512,height:512});
  for(let k=0;k<512*80;k++)night.data.set(k%512<256?[255,20,9,255]:[249,176,81,255],k*4);
  // A narrow shaded swatch for the metal at the crown, between the
  // trim samples and the first occupied row in the apartment atlas.
  for(let v=55;v<82;v++)for(let u=0;u<512;u++){
    const k=(512*v+u)*4;
    day.data.set([182,195,198,255],k);
    night.data.set([38,43,48,255],k);
  }
  function rim(band,l,r,y,h,d){
    band(l,r,y,h,d,0xffffff,BUCKET.WATER);
    for(let j=0;j<4;j++)uv.push(.5,68/512);
  }
  roof(b,plan,deck);
  edges(b,plan,(i,len,p,band)=>{
    band(0,1,-8,deck,0,shadow);
    const n=Math.ceil(len/6);
    for(let j=0;j<n;j++){
      const l=j/n,r=(j+1)/n;
      beam(p(l,-1,.25),p(l,deck,.25),.31);
      for(let k=0;k<5;k++){
        const y=k*4,lit=random()<(k?.18:.68);
        band(l,r,y+.54,y+3.44,.08,lit?0xb39b75:0x456077,lit?BUCKET.GLOW:0);
      }
    }
    for(let k=1;k<=5;k++)band(0,1,k*4-1,k*4,.29,k===2?shadow:stone);
    if(len<40)return;
    const m=Math.floor(n/2);
    for(let j=0;j<n;j++){
      const l=j/n,r=(j+1)/n;
      if(j%4===0)band(l,r,8,deck,.45,0xb8a184);
      else beam(p((l+r)/2,0,.18),p((l+r)/2,deck,.18),.1,shadow);
      if(Math.abs(j-m)>1)continue;
      beam(p(l,0,2.9),p(l,4.7,2.9),.21,silver);
      band(l,r,4.16,4.75,3.15,silver);
      band(l,r,4.28,4.42,3.2,0xd2b77b,BUCKET.GLOW);
      addQuad(b,p(l,4.6),p(l,4.6,3.15),p(r,4.6,3.15),p(r,4.6),shadow);
      band(l,r,0,4,.36,shadow);
      for(let k=0;k<4;k++){
        const a=l+(k+.08)/(4*n);
        band(a,a+.21/n,.2,3.65,.42,0x97856f,BUCKET.GLOW);
        band(a,a+.21/n,2.6,2.78,.49,shadow);
      }
    }
    beam(p((m+2)/n,0,2.9),p((m+2)/n,4.7,2.9),.21,silver);
  });
  for(const [index,{floors,top:h,shape}] of towers.entries()){
    const rows=floors-5,peak=h-17;
    const [cx,cz]=[0,1].map(k=>shape.reduce((s,v)=>s+v[k],0)/shape.length);
    coll.push({pts:shape,h});
    far.push(['f',cx,-8,cz,21,27,21,27,peak+8,4,.41,0x748790],
      ['f',cx,peak,cz,11,11,11,11,h-peak,8,0,silver]);
    let col=index*64;
    edges(b,shape,(i,len,p,band)=>{
      const n=Math.max(1,Math.round(len/2.9));
      band(0,1,deck,peak,0,0xffffff,BUCKET.WATER);
      const l=col/128,r=(col+n)/128,t=1-(rows*7-.5)/512;
      uv.push(l,1-.5/512,l,t,r,t,r,1-.5/512);
      beam(p(0,deck,.19),p(0,peak,.19),.33);
      if(len>12){
        for(const a of [.1,.85]){
          band(a,a+.053,deck,peak,.22,stone);
          beam(p(a,deck,.35),p(a,peak,.35),.18,silver);
        }
        for(const j of [rows-3,rows-13,Math.floor(rows/2)]){
          const y=deck+j*(peak-deck)/rows;
          band(0,1,y,y+1.65,.32,stone);
        }
      }
      for(let j=0;j<rows;j++){
        const y=deck+j*(peak-deck)/rows;
        band(0,1,y,y+.84,.13,stone);
        let active,light;
        for(let k=0;k<n;k++){
          if(k%3===0){
            active=random()<.105;
            light=random()<.36?[228,182,121]:[175,199,210];
          }
          const lit=active&&random()<.65;
          const c=random()*26+j*.48;
          for(let u=0;u<4;u++)for(let v=0;v<7;v++){
            const offset=((511-j*7-v)*512+(col+k)*4+u)*4,edge=!u||v<2;
            day.data.set(edge?[149,159,159,255]:[33+c,61+c,79+c,255],offset);
            night.data.set(lit&&!edge?[...light.map(a=>a*(v>4?.96:.56)),255]:[3,6,10,255],offset);
          }
        }
      }
      col+=n;
      band(0,1,peak-1.6,peak,.18,stone);
    });
    if(col>(index+1)*64)throw Error('Window atlas overflow');
    roof(b,shape,peak);
    const ring=(w,d)=>Array.from({length:24},(_,i)=>{
      const a=i*Math.PI/12;
      return [cx+w*Math.cos(a),cz+d*Math.sin(a)];
    });
    edges(b,ring(9,9),(i,len,p,band)=>{
      band(0,1,peak,h-1,0,shadow);
      beam(p(0,peak),p(0,h-1),.42);
      rim(band,.05,.29,peak+1,h-1,.24);
      if(i%2===0)beam(p(0,peak),p(1,h-1),.15,silver);
    });
    edges(b,ring(15,13),(i,len,p,band)=>{
      rim(band,0,1,h-1,h,0);
      const inner=v=>[cx+(v[0]-cx)*.5,v[1],cz+(v[2]-cz)*.5];
      const a=p(0,h-1),c=p(1,h-1);
      addQuad(b,a,c,inner(c),inner(a),shadow);
      beam(a,inner(a),.19,silver);
      if(i%8===0){
        addBox(b,a[0]-.4,a[0]+.4,h-1,h,a[2]-.4,a[2]+.4,0xf52a19,BUCKET.GLOW);
      }
    });
    for(const a of [-1,1]){
      addBox(b,cx-5,cx+5,peak,peak+2,cz+a*15-1.3,cz+a*15+1.3,silver);
      for(let j=-4;j<=4;j++)addBox(b,cx+j-.28,cx+j+.28,peak+2,peak+2.1,cz+a*15-1,cz+a*15+1,shadow);
    }
    roof(b,ring(15,13),h);
    for(const i of [0,4,8,13]){
      const [a,c]=shape[i];
      for(let y=peak-1;y>deck;y-=54)addBox(b,a-.48,a+.48,y,y+1,c-.48,c+.48,0xf42516,BUCKET.GLOW);
    }
  }
  const id='dongtan-metapolis-'+key,label=key.toUpperCase();
  await writeOffice({id,name:'동탄 메타폴리스 '+label+'동',title:'Dongtan Metapolis '+label,
    gu:'경기 화성시',dem,treeRadius:64,x,z,top,deck,plan,coll,far,walls:[2,10,2,10],radius:124,b,uv,day,night,
    notes:'Original geometry by scripts/gen-dongtan-metapolis.mjs. Plans from OpenStreetMap contributors (ODbL). Heights and floors from https://ko.wikipedia.org/wiki/메타폴리스. Podiums, facades, crowns and lights estimated.'});
}
