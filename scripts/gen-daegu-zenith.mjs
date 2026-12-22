// Daegu, Beomeo. OpenStreetMap contributors (ODbL).
import {addQuad,BUCKET} from './lib/heritage-park-kit.mjs';
import {writeOffice} from './lib/songdo-office.mjs';
import {residentialShell,edges,roof,shadow,silver,stone} from './lib/residential-shell.mjs';

const sites=[
  // OpenStreetMap way 1159129177
  {id:'daegu-zenith-101',name:'수성 두산위브더제니스 101동',title:"Suseong Doosan We've the Zenith 101",x:145713,z:189273,dem:71.46,top:159,floors:47,entry:6,
    plan:[[-13.1,3.2],[-16.8,0.1],[-7,-12.4],[-3.7,-9.6],[-2,-11.8],[-1.6,-11.4],[-1.1,-12],[12.2,-1.2],[11.2,0.2],[12.1,1],[10.5,3.1],[12.7,4.9],[3.8,16.3],[-2.1,11.5],[-4.1,14.1],[-14.8,5.4]]},
  // OpenStreetMap way 1159129189
  {id:'daegu-zenith-102',name:'수성 두산위브더제니스 102동',title:"Suseong Doosan We've the Zenith 102",x:145738,z:189309,dem:72.07,top:159,floors:47,entry:6,
    plan:[[-13.3,3.3],[-17.1,0.3],[-7.3,-12.2],[-3.9,-9.5],[-2.3,-11.6],[-1.8,-11.3],[-1.4,-11.9],[12,-1],[10.9,0.3],[11.9,1.1],[10.2,3.2],[12.5,5.1],[3.5,16.5],[-2.4,11.7],[-4.3,14.2],[-15.1,5.5]]},
  // OpenStreetMap way 1159129182
  {id:'daegu-zenith-103',name:'수성 두산위브더제니스 103동',title:"Suseong Doosan We've the Zenith 103",x:145765,z:189389,dem:73.05,top:166,floors:49,entry:5,
    plan:[[13.5,-3.5],[11,-0.2],[13,1.4],[8,8],[10,9.5],[-2.3,25.6],[-25,7.5],[-12.9,-8.3],[-9.5,-5.6],[-3.4,-13.6],[-0.4,-11.2],[1.2,-13.3]]},
  // OpenStreetMap way 1159129190
  {id:'daegu-zenith-104',name:'수성 두산위브더제니스 104동',title:"Suseong Doosan We've the Zenith 104",x:145719,z:189402,dem:72.6,top:179,floors:53,entry:5,
    plan:[[12.8,-2.9],[10.3,0.4],[12.4,2.1],[7.3,8.6],[9.3,10.2],[-3,26.2],[-25.7,8.1],[-13.6,-7.7],[-10.2,-5],[-4,-13],[-1.1,-10.6],[0.5,-12.6]]},
  // OpenStreetMap way 1159129180
  {id:'daegu-zenith-105',name:'수성 두산위브더제니스 105동',title:"Suseong Doosan We've the Zenith 105",x:145655,z:189400,dem:71.75,top:179,floors:53,entry:5,
    plan:[[-4.2,-12.6],[-2.2,-11],[0.2,-14],[7.9,-7.6],[10.6,-11],[25.9,1.7],[7.6,24.5],[-7.8,11.6],[-6.2,9.6],[-12.5,4.4],[-10.9,2.3],[-14.1,-0.4]]},
  // OpenStreetMap way 1159129184
  {id:'daegu-zenith-106',name:'수성 두산위브더제니스 106동',title:"Suseong Doosan We've the Zenith 106",x:145627,z:189336,dem:70.93,top:182,floors:54,entry:8,
    plan:[[-10,-4.8],[-6.4,-1.8],[-2.8,-6.3],[1.2,-3.1],[3.1,-5.4],[4.6,-4.2],[6,-6.1],[19.2,4.8],[4,24],[-18.3,5.5]]},
  // OpenStreetMap way 1159129186
  {id:'daegu-zenith-107',name:'수성 두산위브더제니스 107동',title:"Suseong Doosan We've the Zenith 107",x:145611,z:189292,dem:70.34,top:182,floors:54,entry:8,
    plan:[[-9.9,-5],[-6.2,-1.9],[-2.6,-6.5],[1.3,-3.2],[3.2,-5.6],[4.7,-4.4],[6.2,-6.2],[19.4,4.7],[4.1,23.8],[-18.1,5.4]]},
  // OpenStreetMap way 1159129174
  {id:'daegu-zenith-east',name:'수성 두산위브더제니스 북측 동관',title:"Suseong Doosan We've the Zenith North East",x:145674,z:189209,dem:70.47,top:172,floors:51,entry:22,
    plan:[[15.6,2.8],[34.1,14.9],[24.7,30.1],[5.8,15.3],[7.2,12.9],[4,10.7],[0.1,10.6],[-0.1,13.8],[-23.5,13.9],[-24.3,-1.2],[-21.8,-1.4],[-22,-3],[-15.9,-2.8],[-15.9,-4.6],[-2.8,-4.4],[-2.8,0.3],[-0.7,-0.1],[1.4,-4.3],[-0.8,-5.3],[6.3,-24.5],[7.6,-24],[8.4,-26.6],[23.5,-21.6]]},
  // OpenStreetMap way 1159129176
  {id:'daegu-zenith-west',name:'수성 두산위브더제니스 북측 서관',title:"Suseong Doosan We've the Zenith North West",x:145620,z:189215,dem:69.85,top:172,floors:51,entry:22,
    plan:[[-27.8,-15.7],[-14.2,-24.3],[-12.9,-21.9],[-11.7,-22.7],[-0.3,-5.8],[-2.2,-4.3],[0.7,-0.7],[2.9,-0.8],[1.8,-5.3],[14.4,-8.7],[14.9,-7],[20.7,-8.6],[21,-7],[23.5,-7.4],[26.2,7.4],[3.3,13],[2.5,9.9],[-1.3,10.9],[-3.9,13.9],[-2,15.8],[-17,34.8],[-29.6,22.2],[-14.4,6.1]]},
];
for(const {id,name,title,x,z,dem,top,floors,entry,plan} of sites){
  const deck=9,rows=floors-3,peak=top-10;
  const wide=plan.length===23;
  const {b,beam,box,trim,uv,day,night}=residentialShell({
    x,plan,rows,peak,deck,entries:[entry],bayWidth:wide?2.5:2.1,dimLobby:true,trimRGB:[186,201,220]
  },({b,i,len,p,band,bays,beam,rise})=>{
    beam(p(0,deck,.09),p(0,peak,.09),.21,stone);
    if(len<3.6){
      band(0,1,deck,peak,.18,stone);
      return;
    }
    for(let j=0;j<=bays;j+=2){
      const a=j/bays;
      band(Math.max(0,a-.53/len),Math.min(1,a+.53/len),deck,peak,.12,stone);
    }
    // The side cores have narrower windows than the main bays.
    if(len>11){
      const width=i===entry?.09:.23;
      for(const t of [0,1-width]){
        band(t,t+width,deck,peak-4*rise,.32,stone);
        const edge=t?t:t+width;
        beam(p(edge,deck,.32),p(edge,peak,.32),.23,silver);
        if(len*width>3&&(!wide||t===0)){
          for(let j=0;j<rows-4;j++){
            const y=deck+j*rise;
            band(t+width*.43,t+width*.57,y+1.2,y+2.42,.36,shadow);
          }
        }
      }
    }
    for(let j=0;j<rows;j++){
      const y=deck+j*rise;
      band(0,1,y,y+1.08,.14,stone);
      if(j%9===0||j>=rows-5){
        if(len>9){
          addQuad(b,p(0,y),p(1,y),p(1,y,.6),p(0,y,.6),stone);
          band(0,1,y-.32,y+.12,.6,silver);
        }
        if(len<=9)band(0,1,y-.39,y+.12,.25,silver);
        band(0,1,y-.42,y-.29,.26,shadow);
      }
    }
    band(0,1,peak-.67,peak,.26,stone);
  });
  roof(b,plan,peak);
  edges(b,plan,(i,len,p,band)=>{
    band(0,1,peak,peak+1.5,0,stone);
    const count=Math.ceil(len/5);
    if(len>6){
      band(.1,.9,peak+1,peak+3.26,-.62,0x637991);
      band(.1,.9,peak+3.26,peak+3.68,-.62,stone);
      for(let j=0;j<count;j++){
        const t=(j+.5)/count;
        band(t-.032,t+.032,peak+1,peak+3.26,-.58,stone);
      }
    }
    for(let k=0;k<count;k++){
      const s=k/count;
      beam(p(s,peak),p(s,top-4),.21,stone);
      if(len>9)beam(p(s,top-4.1),p(s,top-4.1,-2.3),.13,silver);
    }
    beam(p(0,top-4.2),p(1,top-4.2),.19,silver);
    beam(p(0,top-4.2,-2.3),p(1,top-4.2,-2.3),.14,stone);
    trim(band,0,1,top-4.68,top-4.04,.24);
    if(len>6)trim(band,.1,.9,peak+3.21,peak+3.46,-.54,true);
  });
  box(-4,4,peak,top-4.6,-2,5,stone);
  box(-4.5,4.5,top-4.6,top-4,-2.5,5.5,shadow);
  edges(b,[[-4,-2],[4,-2],[4,5],[-4,5]],(i,len,p,band)=>{
    for(let j=0;j<5;j++)band(.16,.84,peak+1+j*.75,peak+1.5+j*.75,.08,shadow);
    trim(band,.14,.86,top-5.13,top-4.86,.11);
  });
  beam([0,top-4,0],[0,top-.4,0],.16);
  box(-.24,.24,top-.44,top,-.24,.24,0xef3322,BUCKET.GLOW);
  const r=wide?26:plan.length===16?13:17;
  const far=[['f',0,-7,0,r,r,r,r,peak+7,8,.27,0xb6c1c8],
    ['f',0,peak,0,r,r,r,r,6,8,.27,stone],
    ['f',0,top-4,0,.3,.3,.3,.3,4,4,0,silver]];
  await writeOffice({id,name,title,x,z,top,deck,gu:'대구 수성구',dem,treeRadius:r,plan,
    coll:[{pts:plan,h:peak}],far,walls:[2,10,0],radius:r+15,b,uv,day,night,glassShadow:true,
    notes:'Original geometry by scripts/gen-daegu-zenith.mjs. Plans and levels from OpenStreetMap contributors (ODbL). Heights, facade details and lights estimated. See audit/regional-landmarks/daegu-zenith.md.'});
}
