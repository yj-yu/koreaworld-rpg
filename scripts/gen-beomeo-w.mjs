// Suseong Beomeo W, Daegu. OpenStreetMap contributors (ODbL).
import {PNG} from 'pngjs';
import {createHeritageBuilder,addQuad,addStrut,addBox,mulberry32,BUCKET} from './lib/heritage-park-kit.mjs';
import {edges,roof,shadow,silver,glass} from './lib/residential-shell.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const sites=[
  // OpenStreetMap way 1159195206
  {id:'beomeo-w-101',name:'수성범어W 101동',title:'Suseong Beomeo W 101',x:145496,z:189595,dem:71.31,
    plan:[[-20,16.6],[-16.5,17.5],[-16.1,15.3],[-14.4,15.7],[-14.1,13.7],[-15.7,10.7],[-16.3,11],[-21,2.5],[-16.1,-0.7],[-14.9,0.8],[-11.6,-1.4],[-10.7,-0.1],[-8.3,-1.9],[-18.7,-19.8],[-15.2,-22],[-16.6,-24.3],[-8.6,-29.1],[-7.7,-27.8],[-5.5,-29.2],[-2.6,-24.5],[-1.8,-25],[3.6,-16.5],[-2.1,-12.9],[0.4,-8.8],[-2.3,-6.9],[-1.1,-5.1],[3.8,-3.9],[10.3,-7.9],[9.1,-9.8],[18.5,-15.2],[19.3,-14],[20.1,-14.4],[24.2,-7.2],[23.6,-6.6],[24.2,-5.5],[9.5,3.3],[11.1,6],[12.1,5.5],[14.2,9],[15.4,8.2],[18.4,13.1],[10.5,17.9],[10.2,17.4],[6.7,19.7],[6.4,21.4],[7.8,21.8],[7.4,24],[10.7,25.2],[9.4,30.9],[-21.5,22.8]]},
  // OpenStreetMap way 1159195205
  {id:'beomeo-w-102',name:'수성범어W 102동',title:'Suseong Beomeo W 102',x:145571,z:189604,dem:72.35,
    plan:[[-15.9,23.2],[-12.3,23.2],[-12.4,20.8],[-10.6,20.8],[-10.8,18.8],[-13.2,16.3],[-13.6,16.8],[-20.2,9.7],[-16.2,5.3],[-14.8,6.6],[-12,3.6],[-10.9,4.6],[-8.9,2.3],[-23.9,-12.5],[-20.9,-15.5],[-23,-17.4],[-16.9,-23.7],[-15.8,-22.4],[-13.2,-24.7],[-9.6,-21.3],[-9,-22],[-1.7,-14.7],[-6.1,-10.4],[-2.7,-7],[-4.9,-4.5],[-1.9,-1.5],[2.5,-1.6],[5,-4.5],[2.8,-6.7],[6.4,-10.2],[2,-14.7],[8.9,-22],[9.7,-21.3],[13.4,-25],[15.7,-22.7],[17.1,-24.6],[23.2,-17.8],[20.6,-15.5],[23.7,-12.2],[9.3,2.5],[11.7,5.1],[12.5,4.3],[15.5,7.2],[16.5,6.1],[20.5,10.1],[14.1,16.8],[13.6,16.3],[10.8,19.5],[10.9,21.2],[12.4,21.2],[12.5,23.5],[16,23.7],[16.1,29.6],[-15.8,29.5]]},
  // OpenStreetMap way 1159195203
  {id:'beomeo-w-103',name:'수성범어W 103동',title:'Suseong Beomeo W 103',x:145635,z:189609,dem:73.19,
    plan:[[-16.1,19.7],[-12.5,19.9],[-12.5,17.6],[-10.8,17.7],[-10.9,15.6],[-13.1,13.1],[-13.6,13.5],[-19.9,6.1],[-15.7,1.9],[-14.3,3.3],[-11.4,0.4],[-10.3,1.4],[-8.3,-0.8],[-22.1,-16.2],[-19,-19],[-20.9,-21],[-14,-27.4],[-12.9,-26.3],[-11,-28.2],[-7.2,-24.1],[-6.5,-24.7],[0.4,-17.5],[-4.4,-12.9],[-1.1,-9.4],[-3.4,-7],[-1.9,-5.4],[3.1,-5.2],[8.7,-10.5],[7.2,-12.1],[15.3,-19.3],[16.3,-18.4],[17,-18.9],[22.5,-12.7],[22,-11.9],[22.8,-11],[10.2,0.6],[12.3,2.9],[13.1,2.2],[15.9,5.2],[16.9,4.2],[20.8,8.4],[14.1,14.7],[13.6,14.3],[10.7,17.3],[10.7,19],[12.2,19.1],[12.2,21.3],[15.7,21.8],[15.5,27.7],[-16.4,26.1]]},
  // OpenStreetMap way 1159195204
  {id:'beomeo-w-104',name:'수성범어W 104동',title:'Suseong Beomeo W 104',x:145690,z:189578,dem:73.6,
    plan:[[-15.7,21],[-12.1,21.1],[-12.2,18.7],[-10.5,18.7],[-10.7,16.7],[-13,14.2],[-13.5,14.7],[-20.6,7.8],[-16.6,3.4],[-15.1,4.7],[-12.4,1.7],[-11.2,2.7],[-9.3,0.4],[-20.2,-11],[-19.3,-11.9],[-20.2,-12.6],[-14.7,-18],[-14.2,-17.3],[-13.4,-18.1],[-11.4,-15.9],[-10.5,-17],[-5.8,-11.8],[-7,-10.6],[-4,-8.1],[-4.6,-7.4],[-2.5,-5.8],[3,-5.8],[4.8,-7.2],[4.1,-8.1],[6.9,-10.8],[6,-11.7],[10.6,-16.7],[11.4,-15.8],[13.5,-18.2],[14,-17.7],[14.8,-18.2],[20.2,-12.7],[19.4,-12],[20.5,-11],[9.1,0],[11.3,2.2],[12.2,1.5],[15.1,4.4],[16.1,3.3],[20.6,7.7],[13.9,14.2],[13.5,13.8],[10.7,16.9],[10.8,18.6],[12.2,18.7],[12.3,20.9],[15.9,21],[16.2,27.2],[-15.7,27]]},
  // OpenStreetMap way 1159195202
  {id:'beomeo-w-105',name:'수성범어W 105동',title:'Suseong Beomeo W 105',x:145623,z:189515,dem:72.28,
    plan:[[-16.1,20.3],[-12.5,20.5],[-12.5,18.2],[-10.8,18.2],[-10.9,16.2],[-13.1,13.6],[-13.6,14.1],[-19.9,6.7],[-15.7,2.5],[-14.3,3.8],[-11.4,0.9],[-10.4,2],[-8.3,-0.2],[-22.1,-15.6],[-19,-18.5],[-20.9,-20.5],[-14,-26.8],[-12.9,-25.7],[-11,-27.6],[-7.2,-23.5],[-6.5,-24.1],[0.4,-16.9],[-4.4,-12.3],[-1.2,-8.8],[-3.4,-6.4],[-1.9,-4.9],[3.1,-4.7],[8.6,-10],[7.2,-11.5],[15.3,-18.7],[16.3,-17.8],[17,-18.3],[22.5,-12.1],[21.9,-11.4],[22.8,-10.5],[10.1,1.2],[12.2,3.5],[13.1,2.8],[15.9,5.8],[16.9,4.8],[20.8,8.9],[14,15.3],[13.6,14.8],[10.7,17.8],[10.7,19.6],[12.2,19.7],[12.2,21.9],[15.7,22.3],[15.5,28.3],[-16.4,26.6]]},
];
const deck=11,peak=181,top=190,rows=56,stone=0xe6e8ea;
for(const {id,name,title,x,z,dem,plan} of sites){
  const b=createHeritageBuilder({emissive:[1,1,1],waterOpts:{rough:.27,metal:.19}});
  const beam=(a,c,r=.14,color=silver)=>addStrut(b,a,c,r,color);
  const day=new PNG({width:1024,height:512}),night=new PNG({width:1024,height:512});
  const uv=[],random=mulberry32(x);
  for(let i=0;i<1024*64;i++){
    day.data.set([139,171,198,255],4*i);
    night.data.set(i%1024<512?[255,27,11,255]:[244,186,119,255],4*i);
  }
  // Frosted crown lighting is isolated from the red aircraft beacons.
  for(let v=3;v<30;v++)for(let u=0;u<1024;u++){
    const off=4*(v*1024+u),wave=Math.sin(u*.014+v*.076);
    day.data.set([202+v*.5,215+v*.5,222+v*.5,255],off);
    night.data.set([87+wave*39,143+wave*15,205-v*1.9,255],off);
  }
  const lightPanel=(band,l,r,y,h,d)=>{
    band(l,r,y,h,d,0xffffff,BUCKET.WATER);
    uv.push(.01,.053,.01,.009,.99,.009,.99,.053);
  };
  let column=0;
  edges(b,plan,(i,len,p,band)=>{
    const front=len>30,bays=Math.max(1,Math.round(len/2.25));
    band(0,1,-7,deck,0,shadow);
    for(let j=0;j<bays;j++){
      const l=j/bays,r=(j+1)/bays,lit=random()<.29;
      band(l,r,.25,deck-.5,.05,lit?0xb0a698:glass,lit?BUCKET.GLOW:0);
      beam(p(l,0,.1),p(l,deck,.1),front?.42:.15,stone);
    }
    for(const y of [3.8,7.2,10.5])band(0,1,y,y+.5,.18,silver);
    if(front){
      band(.34,.66,0,4.5,.58,shadow);
      for(let k=0;k<4;k++){
        const t=.35+k*.075;
        band(t,t+.07,.1,4,.61,0xa39079,BUCKET.GLOW);
        beam(p(t,0,.7),p(t,4,.7),.09);
        band(t,t+.07,2.92,3.08,.74,shadow);
        band(t,t+.07,0,.24,.74,shadow);
        if(k===1||k===2){
          const grip=t+(k===1?.061:.009);
          beam(p(grip,.79,.82),p(grip,1.68,.82),.07,glass);
        }
      }
      addQuad(b,p(.27,4.6),p(.73,4.6),p(.73,4.6,4),p(.27,4.6,4),silver);
      addQuad(b,p(.27,4.4),p(.27,4.4,4),p(.73,4.4,4),p(.73,4.4),shadow);
      band(.27,.73,4.4,4.61,4,stone);
      lightPanel(band,.27,.73,4.36,4.51,4.06);
      for(let j=0;j<=8;j++){
        const s=.27+j*.0575;
        beam(p(s,4.66),p(s,4.66,4),.09);
        if(j%2===0)beam(p(s,6.97,.24),p(s,4.65,3.74),.065);
      }
      for(const t of [.28,.72])beam(p(t,0,3.5),p(t,4.5,3.5),.24,stone);
    }
    if(len<2.45){
      band(0,1,deck,peak,0,stone);
      return;
    }
    // One continuous blue ribbon, with the white mechanical storey left clear.
    for(let row=0;row<rows;row++){
      const boundary=.34+.2*Math.cos(row/rows*2*Math.PI);
      for(let j=0;j<bays;j++){
        const blue=front?(j+.5)/bays<boundary:len>12&&j%4<2;
        const lit=random()<.087,light=random()<.68?[247,197,128]:[177,214,247];
        const tint=random()*19+row*.42;
        for(let u=0;u<6;u++)for(let v=0;v<8;v++){
          const off=((511-row*8-v)*1024+6*(column+j)+u)*4;
          const frame=u===0||u===5||v<2||row===28;
          const color=frame?(blue&&row!==28?[75,144,205]:[221,226,232]):
            blue?[22+tint,79+tint,140+tint]:[47+tint,67+tint,88+tint];
          day.data.set([...color,255],off);
          night.data.set(lit&&!frame?[...light.map(c=>c*(v>5?.88:.51)),255]:[3,7,13,255],off);
        }
      }
    }
    const l=column*6/1024,r=(column+bays)*6/1024,t=64.5/512;
    band(0,1,deck,peak,0,0xffffff,BUCKET.WATER);
    uv.push(l,511.5/512,l,t,r,t,r,511.5/512);
    column+=bays;
    const y=deck+(peak-deck)*.5;
    band(0,1,y,y+3,.16,stone);
    if(len>6){
      const n=Math.max(2,Math.round(len/3));
      for(let j=0;j<n;j++){
        const a=(j+.18)/n,c=(j+.82)/n;
        band(a,c,y+.86,y+2.14,.21,glass);
        for(let k=0;k<3;k++)band(a,c,y+.97+.35*k,y+1.08+.35*k,.25,silver);
      }
      for(const s of [0,1])beam(p(s,deck,.26),p(s,peak,.26),.32,stone);
      if(front){
        for(const a of [.02,.97])band(a,a+.01,deck,peak,.41,stone);
        for(let j=1;j<rows;j++){
          const h=deck+(peak-deck)*j/rows;
          band(0,1,h,h+.2,.3,silver);
        }
      }
    }
    band(0,1,peak-.68,peak,.18,stone);
    beam(p(0,deck,.12),p(0,peak,.12),.24,stone);
  });
  if(column*6>1024)throw Error('Window atlas overflow');
  roof(b,plan,peak);
  // The glazed front rises above the shorter rear wings.
  edges(b,plan,(i,len,p,band)=>{
    band(0,1,peak,peak+1.2,0,stone);
    if(len<30)return;
    const face=[[0,.035],[0,-5.4],[1,-5.4],[1,.035]].map(([s,d])=>{
      const [a,,c]=p(s,peak,d);
      return [a,c];
    });
    edges(b,face,(j,width,at,panel)=>{
      panel(0,1,peak,top,0,stone);
      lightPanel(panel,.025,.975,peak+1.3,top-.55,.09);
      const n=Math.ceil(width/1.7);
      for(let k=0;k<n;k++)beam(at(k/n,peak+1.3,.12),at(k/n,top,.12),.075,silver);
      panel(0,1,top-.44,top,.16,stone);
    });
    roof(b,face,top);
  });
  addBox(b,-5,5,peak,top,-2,6,silver);
  for(const side of [-1,1]){
    const cx=side*8.5;
    addBox(b,cx-3,cx+3,peak,peak+2.5,6,10,silver);
    for(let j=0;j<6;j++)addBox(b,cx-2.8+j,cx-2.15+j,peak+2.5,peak+2.7,6.3,9.7,shadow);
  }
  const crown=[[-5,-2],[5,-2],[5,6],[-5,6]];
  edges(b,crown,(i,len,p,band)=>{
    lightPanel(band,0,1,top-1.5,top-.24,.12);
    const [a,,c]=p(0,top,.24);
    addBox(b,a-.19,a+.19,top-.39,top,c-.19,c+.19,0xe64720,BUCKET.GLOW);
    for(let j=0;j<8;j++)band(0,1,peak+1+j*.72,peak+1.48+j*.72,.14,shadow);
  });
  const far=[['f',0,-7,0,24,29,24,29,188,8,.36,0x8298b1],
    ['f',0,peak,0,16,19,16,19,6,8,.36,stone],
    ['f',0,187,0,7,7,7,7,3,8,.36,silver]];
  await writeOffice({id,name,title,x,z,top,deck,gu:'대구 수성구',dem,treeRadius:23,plan,
    coll:[{pts:plan,h:peak}],far,walls:[2,10,10],radius:39,b,uv,day,night,glassShadow:true,
    notes:'Original geometry by scripts/gen-beomeo-w.mjs. Outlines from OpenStreetMap contributors (ODbL). Crown details, windows and lighting estimated. References in audit/regional-landmarks/beomeo-w.md.'});
}
