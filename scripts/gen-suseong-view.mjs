// Suseong SK Leaders View. OpenStreetMap contributors (ODbL).
import {BUCKET,addQuad} from './lib/heritage-park-kit.mjs';
import {residentialShell,edges,roof,shadow,silver} from './lib/residential-shell.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const sites=[
  // OpenStreetMap way 1158752286
  {id:'suseong-view-101',name:'수성 SK리더스뷰 101동',title:'Suseong SK Leaders View 101',x:145178,z:191792,dem:86.08,top:143,floors:43,entry:2,
    plan:[[17.1,-1.6],[16.1,-0.7],[17.2,0.6],[-2.3,18],[-4.8,15],[-5.2,15.4],[-7.4,12.9],[-8,12.1],[-6.8,11],[-13.1,3.6],[-8.5,-0.5],[-6.5,-2.2],[-14.9,-12.1],[-6.8,-19.3],[1.6,-9.4],[3.2,-10.9],[5.9,-7.7],[9.3,-10.7],[9.7,-10.3]]},
  // OpenStreetMap way 1158752290
  {id:'suseong-view-102',name:'수성 SK리더스뷰 102동',title:'Suseong SK Leaders View 102',x:145127,z:191789,dem:85.16,top:143,floors:43,entry:15,
    plan:[[-14,-6.6],[-8.3,-11.8],[-5.3,-8.4],[-2.2,-11.2],[-0.7,-9.6],[8.9,-18.2],[16,-10],[6.4,-1.4],[8.1,0.6],[12.2,5.3],[5,11.8],[6.1,13],[4.8,14.2],[2.9,15.9],[2.5,15.5],[-0.3,18.1],[-17.5,-1.7],[-16.2,-2.8],[-17.1,-3.8]]},
  // OpenStreetMap way 1158752292
  {id:'suseong-view-103',name:'수성 SK리더스뷰 103동',title:'Suseong SK Leaders View 103',x:145155,z:191742,dem:85.12,top:186,floors:56,entry:23,
    plan:[[-12,0],[-14.2,-2.1],[-13.6,-2.9],[-18.1,-7.4],[-9.6,-15.1],[-6.4,-11.7],[-5.5,-12.5],[-3.2,-10],[2.4,-9.8],[5.2,-12.5],[5.9,-11.8],[9.3,-14.8],[17.3,-6.2],[13,-2.5],[13.8,-1.7],[11.2,0.8],[11.2,1.6],[10.4,1.6],[9.6,21.2],[2.6,20.9],[2.6,21.9],[-5.4,21.6],[-5.3,20.5],[-12.6,20.2]]},
  // OpenStreetMap way 1158752288
  {id:'suseong-view-104',name:'수성 SK리더스뷰 104동',title:'Suseong SK Leaders View 104',x:145135,z:191685,dem:84.15,top:143,floors:43,entry:13,
    plan:[[-8.2,-12.3],[-5.2,-8.9],[-2.1,-11.7],[-0.7,-10],[8.9,-18.7],[16,-10.5],[6.4,-1.8],[8.1,0.1],[12.2,4.8],[5,11.3],[6.1,12.5],[2.9,15.5],[2.6,15.1],[-0.3,17.6],[-9.2,7.4],[-17.5,-2.1],[-16.2,-3.3],[-17.1,-4.3]]},
  // OpenStreetMap way 1158752293
  {id:'suseong-view-105',name:'수성 SK리더스뷰 105동',title:'Suseong SK Leaders View 105',x:145165,z:191643,dem:84.23,top:186,floors:56,entry:23,
    plan:[[-12.1,-0.4],[-14.4,-2.5],[-13.7,-3.3],[-18.2,-7.8],[-9.7,-15.6],[-6.5,-12.1],[-5.6,-12.9],[-3.3,-10.4],[2.3,-10.2],[5.1,-12.9],[5.8,-12.2],[9.2,-15.2],[17.2,-6.7],[12.9,-2.9],[13.7,-2.1],[11.1,0.4],[11.1,1.2],[10.3,1.2],[9.5,20.8],[2.5,20.5],[2.4,21.5],[-5.5,21.2],[-5.4,20.1],[-12.7,19.8]]},
  // OpenStreetMap way 1158752294
  {id:'suseong-view-106',name:'수성 SK리더스뷰 106동',title:'Suseong SK Leaders View 106',x:145139,z:191608,dem:83.46,top:133,floors:40,entry:8,
    plan:[[19.3,7.7],[9.7,14.8],[4.1,6.8],[3,7.6],[-9.5,16.8],[-12.7,12.2],[-13.4,12.8],[-15,10.4],[-17.4,7.1],[-4.2,-2.6],[-3.4,-3.2],[-6,-6.8],[-5,-7.6],[-8.3,-12.3],[0.8,-18.9],[3.8,-14.7],[3.1,-14.2],[4.2,-12.7],[6,-10.1],[13.2,0.1],[16,4.1],[16.5,3.7]]},
  // OpenStreetMap way 1158752296
  {id:'suseong-view-107',name:'수성 SK리더스뷰 107동',title:'Suseong SK Leaders View 107',x:145191,z:191613,dem:84.35,top:120,floors:36,entry:11,
    plan:[[-16.8,-1.3],[-16.4,-0.8],[-12.7,-3.9],[-3.3,-12],[0.6,-15.3],[0,-16],[3.9,-19.3],[11.1,-10.5],[6.8,-6.8],[7.6,-5.9],[4.2,-3],[4.8,-2.2],[15.3,10.5],[10,15],[9.5,14.3],[8.1,15.4],[5.3,17.9],[-4.6,5.9],[-5.4,4.9],[-12.8,11.2],[-20.5,1.9]]},
];
const ivory=0xe6d9c6,clay=0xc49a7e;
for(const {id,name,title,x,z,dem,top,plan,entry,floors} of sites){
  const high=top===186,deck=8,peak=top-10,rows=floors-2;
  const {b,box,beam,trim,uv,day,night}=residentialShell({
    x,plan,deck,peak,rows,rowPixels:8,entries:[entry],dimLobby:true,
    trimRGB:high?[140,196,255]:[255,185,109]
  },({i,len,p,band,bays,beam,rise})=>{
    if(len<2.5){
      band(0,1,deck,peak,.09,clay);
      return;
    }
    beam(p(0,deck,.14),p(0,peak,.14),.35,ivory);
    for(let k=0;k<bays;k+=2){
      const u=k/bays;
      band(u,u+.49/len,deck,peak,.23,ivory);
    }
    if(len>9){
      for(let k=0;k<rows;k++){
        const y=deck+k*rise;
        band(0,1,y,y+.8,.15,ivory);
      }
      band(.04,.12,deck,peak,.31,clay);
      band(.12,.15,deck,peak,.34,ivory);
    }
    if(len>6){
      for(let k=1;k<bays;k+=2){
        const u=k/bays;
        beam(p(u,deck,.14),p(u,peak,.14),.105,silver);
      }
      band(.74,.78,deck,peak,.32,clay);
      band(.78,.8,deck,peak,.37,ivory);
      band(.06,.15,peak-3*rise,peak-.52,.28,clay);
      for(let k=0;k<3;k++){
        const y=peak-rise*(k+1);
        band(.15,.73,y,y+.8,.32,clay);
        for(const u of [.34,.53])band(u,u+.02,y+.72,y+rise,.35,ivory);
      }
    }
    if(i===entry){
      for(const t of [.04,.96]){
        beam(p(t,0,.47),p(t,deck,.47),.54,clay);
        for(let k=0;k<6;k++)band(t-.026,t+.026,k+.4,k+.47,1.02,silver);
      }
      band(.08,.92,5.9,6.86,.61,shadow);
      for(let j=0;j<16;j++)band(.1+j*.05,.12+j*.05,6.07,6.64,.66,silver);
      for(const t of [.352,.648])beam(p(t,.12,.63),p(t,5.47,.63),.17,shadow);
      band(.34,.66,3.36,3.58,.63,shadow);
    }
  });
  edges(b,plan,(i,len,p,band)=>{
    band(0,1,peak,peak+2,0,ivory);
    band(0,1,peak+1.74,peak+2,.09,silver);
    if(len>6){
      beam(p(0,peak+2.58),p(1,peak+2.58),.07,silver);
      for(let j=0;j<=4;j++)beam(p(j/4,peak+2),p(j/4,peak+2.58),.055,silver);
    }
  });
  roof(b,plan,peak+2);
  const dz=high?8:0;
  const square=r=>[[-r,dz-r],[r,dz-r],[r,dz+r],[-r,dz+r]];
  edges(b,square(4.4),(i,len,p,band)=>{
    band(0,1,peak+2,top-.5,0,shadow);
    for(let k=0;k<6;k++){
      const u=(k+.5)/6;
      beam(p(u,peak+2,1.1),p(u,top-4,.22),.32,silver);
      beam(p(u,top-4,.22),p(u,top-.5,.22),.32,silver);
      trim(band,k/6,k/6+.094,peak+2.25,top-.6,.12);
    }
    trim(band,0,1,top-1.14,top-.55,.12);
  });
  box(-6,6,top-.5,top-.03,dz-6,dz+6,silver);
  edges(b,square(6),(i,len,p,band)=>{
    trim(band,0,1,top-.79,top-.18,.04);
    for(let k=0;k<7;k++)beam(p(k/7,top-.65),p(k/7,top-1,-1.5),.12,ivory);
    const [a,,c]=p(0,top);
    box(a-.18,a+.18,top-.46,top,c-.18,c+.18,0xff4136,BUCKET.GLOW);
  });
  // Inset landing pad, aiming circle and H.
  box(-5.84,5.84,top-.06,top-.01,dz-5.84,dz+5.84,0x426b66);
  const point=(j,r)=>[Math.sin(j*Math.PI/16)*r,top,dz+Math.cos(j*Math.PI/16)*r];
  for(let j=0;j<32;j++)addQuad(b,point(j,4.4),point(j,4.7),point(j+1,4.7),point(j+1,4.4),0xffdf7d);
  for(const a of [-1.55,1.55])box(a-.38,a+.38,top-.01,top,dz-2.45,dz+2.45,ivory);
  box(-1.17,1.17,top-.01,top,dz-.34,dz+.34,ivory);
  const far=[['f',0,-7,0,17,18,17,18,peak+7,8,.38,0xb7afa8],
    ['f',0,peak,0,17,18,17,18,2,8,.38,ivory],
    ['f',0,peak+2,dz,7,7,7,7,8,4,.785,silver]];
  await writeOffice({id,name,title,x,z,top,deck,gu:'대구 수성구',dem,treeRadius:14,plan,
    coll:[{pts:plan,h:peak}],far,walls:[2,10,10],radius:26,b,uv,day,night,glassShadow:true,
    notes:'Original geometry by scripts/gen-suseong-view.mjs. Footprints from OpenStreetMap contributors (ODbL). Facade, crown and night lighting estimated. See audit/regional-landmarks/suseong-view.md.'});
}
