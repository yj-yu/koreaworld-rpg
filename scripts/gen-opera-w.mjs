// Daegu Station Opera W. OpenStreetMap contributors (ODbL).
import {addQuad,BUCKET} from './lib/heritage-park-kit.mjs';
import {residentialShell,edges,roof,shadow,silver} from './lib/residential-shell.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const sites=[
  // OpenStreetMap way 1415182312
  {id:'opera-w-101',name:'대구역 오페라W 101동',title:'Daegu Station Opera W 101',x:141788,z:187277,dem:39.3,top:134.7,floors:44,entry:9,
    plan:[[-16.9,1.1],[-8.2,4.3],[-16.5,-14.1],[-9.3,-17.7],[-0.5,-2.3],[16.3,-11.1],[20.9,-3.6],[4.7,7.5],[14.2,10.7],[11.8,17.6],[-18.5,9.7]]},
  // OpenStreetMap way 1415182311
  {id:'opera-w-102',name:'대구역 오페라W 102동',title:'Daegu Station Opera W 102',x:141847,z:187292,dem:39.32,top:138.1,floors:44,entry:9,
    plan:[[-17,0.7],[-8.3,3.9],[-16.6,-14.4],[-9.4,-18],[-0.6,-2.6],[16.2,-11.5],[20.8,-3.9],[4.6,7.1],[14.2,10.3],[11.8,17.3],[-18.6,9.4]]},
  // OpenStreetMap way 1415182313
  {id:'opera-w-103',name:'대구역 오페라W 103동',title:'Daegu Station Opera W 103',x:141907,z:187308,dem:39.38,top:137.8,floors:45,entry:9,
    plan:[[-16.9,1.1],[-8.3,4.3],[-16.5,-14.1],[-9.4,-17.7],[-0.5,-2.3],[16.2,-11.1],[20.8,-3.6],[4.6,7.5],[14.2,10.6],[11.8,17.6],[-18.6,9.7]]},
  // OpenStreetMap way 1415182314
  {id:'opera-w-104',name:'대구역 오페라W 104동',title:'Daegu Station Opera W 104',x:141924,z:187225,dem:38.85,top:137.8,floors:45,entry:5,
    plan:[[5.2,19],[-0.3,11.5],[2.7,9.2],[-3.6,0.6],[-34.1,-4.3],[-32.5,-15.1],[1.2,-9.7],[8.1,-0.3],[20.1,-9.4],[28.2,1.5]]},
  // OpenStreetMap way 1415182315
  {id:'opera-w-105',name:'대구역 오페라W 105동',title:'Daegu Station Opera W 105',x:141851,z:187215,dem:38.85,top:134.7,floors:44,entry:5,
    plan:[[5.9,19],[0.4,11.5],[3.4,9.3],[-3,0.6],[-33.5,-4.3],[-31.9,-15],[1.8,-9.6],[8.7,-0.2],[20.7,-9.4],[28.8,1.6]]},
];
const white=0xe8edf2,slate=0x465870;
for(const {id,name,title,x,z,dem,top,plan,entry,floors} of sites){
  const mirror=id.endsWith('103')||id.endsWith('104');
  const north=plan.length===10,deck=8,peak=top-6,rows=floors-2;
  const {b,box,beam,trim,uv,day,night}=residentialShell({
    x,plan,deck,peak,rows,entries:[entry],dimLobby:true,trimRGB:[151,192,241]
  },({b,i,bays,len,beam,p,band,rise})=>{
    beam(p(0,deck,.12),p(0,peak,.12),.25,white);
    if(len<5){
      band(0,1,deck,peak,.19,slate);
      return;
    }
    for(let k=0;k<rows;k++){
      const y=deck+rise*k;
      band(0,1,y,y+.65,.16,slate);
      if((rows-k)%4===0){
        band(0,1,y-.14,y+.57,.39,white);
        if(len>12)addQuad(b,p(0,y+.57),p(1,y+.57),p(1,y+.57,.39),p(0,y+.57,.39),silver);
      }
    }
    if(i===entry){
      // Three south towers face the park. The eastern end mirrors the other two.
      const stripe=(l,r,y,h,d,color)=>band(mirror?1-r:l,mirror?1-l:r,y,h,d,color);
      stripe(.68,.725,deck,peak,.53,white);
      stripe(.73,.78,deck,peak,.25,slate);
      stripe(.84,.864,deck,peak,.51,white);
      for(let k=0;k<rows;k++){
        const y=deck+rise*k;
        stripe(.49,.7,y,y+.75,.45,white);
        stripe(.72,1,y,y+.75,.45,white);
        if(k%4!==0)stripe(.06,.36,y+.24,y+.47,.32,silver);
      }
      for(const s of [.04,.96]){
        beam(p(s,0,.43),p(s,deck,.43),.61,white);
        beam(p(s,deck,.31),p(s,peak,.31),.29,silver);
      }
      band(0,1,deck-.52,deck+.38,.58,white);
      for(const s of [.18,.82]){
        band(s-.05,s+.05,.1,deck-.48,.34,slate);
        for(let j=0;j<6;j++)band(s-.044,s+.044,.8+j,.99+j,.42,silver);
      }
    }else if(len>16){
      band(.09,.13,deck,peak,.38,white);
      band(.81,.86,deck,peak,.38,white);
      band(.86,.95,deck,peak,.27,slate);
    }
    for(let k=1;k<bays;k+=3)beam(p(k/bays,deck,.1),p(k/bays,peak,.1),.12,silver);
  });
  // Blue curtain glass and pale transoms share the apartment window atlas.
  for(let v=512-rows*9;v<512;v++)for(let u=0;u<512;u++){
    const i=(v*512+u)*4;
    if(u%4===0||(511-v)%9<2)day.data.set([151,172,195,255],i);
    else{
      day.data[i]-=45;
      day.data[i+1]-=30;
      day.data[i+2]-=10;
    }
  }
  edges(b,plan,(i,len,p,band)=>{
    band(0,1,peak,peak+2,0,white);
    if(len>12)trim(band,0,1,peak+.94,peak+1.6,.15);
    if(i!==entry)return;
    const start=mirror ? .04 : .56;
    const cap=[[start,-.1],[start+.4,-.1],[start+.4,-5.5],[start,-5.5]].map(([s,d])=>{
      const [a,,c]=p(s,peak,d);
      return [a,c];
    });
    edges(b,cap,(j,w,q,panel)=>{
      panel(0,1,peak+2,top-.5,0,silver);
      for(let k=0;k<Math.ceil(w);k++)beam(q(k/Math.ceil(w),peak+2,.06),q(k/Math.ceil(w),top-.55,.06),.12,white);
      trim(panel,0,1,top-1.05,top-.62,.16);
    });
    roof(b,cap,top-.5);
  });
  roof(b,plan,peak+2);
  box(-4,4,peak+2,top-.04,-2,4,silver);
  const core=[[-4,-2],[4,-2],[4,4],[-4,4]];
  edges(b,core,(i,len,p,band)=>{
    for(let j=0;j<4;j++)band(0,1,peak+2.4+j*.64,peak+2.85+j*.64,.14,shadow);
    trim(band,0,1,top-.75,top-.2,.12,true);
    const [a,,c]=p(0,top,.18);
    box(a-.2,a+.2,top-.5,top,c-.2,c+.2,0xeb3020,BUCKET.GLOW);
  });
  for(let j=-2;j<=2;j++){
    box(j*1.21-.46,j*1.21+.46,top-.04,top,-1.6,3.45,shadow);
  }
  const rx=north?30:20,rz=north?14:18;
  const far=[['f',0,-7,0,rx,rz,rx,rz,peak+7,8,.16,0x8093aa],
    ['f',0,peak,0,rx,rz,rx,rz,2,8,.16,white],
    ['f',0,peak+2,0,5,5,5,5,4,4,0,silver]];
  await writeOffice({id,name,title,x,z,top,deck,gu:'대구 북구',dem,treeRadius:north?15:18,plan,
    coll:[{pts:plan,h:peak}],far,walls:[2,10,10],radius:north?37:26,b,uv,day,night,glassShadow:true,
    notes:'Original geometry by scripts/gen-opera-w.mjs. Footprints from OpenStreetMap contributors (ODbL). Facade, crown and night lighting estimated. See audit/regional-landmarks/opera-w.md.'});
}
