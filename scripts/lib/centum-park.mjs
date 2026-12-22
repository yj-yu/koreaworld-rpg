import {addPolyFrustum,addQuad,BUCKET} from './heritage-park-kit.mjs';
import {writeOffice} from './songdo-office.mjs';
import {residentialShell,edges,roof,shadow,silver,stone,glass} from './residential-shell.mjs';

export async function buildCentumPark({id,name,title,x,z,dem,top,plan,floors,entry},phase){
  const first=phase==='one',paired=plan.length===14;
  const tall=top>=157,rows=floors?floors-2:tall?48:38,deck=8;
  const peak=top-9;
  const entries=paired?[entry,10]:[entry??(tall?3:5)];
  const {b,beam,box,trim,uv,day,night}=residentialShell({
    x,plan,rows,peak,deck,entries,bayWidth:paired?2.35:2,dimLobby:first
  },({b,len,p,band,bays,beam,rise})=>{
    beam(p(0,deck,.12),p(0,peak,.12),.32,stone);
    for(let j=0;j<=bays;j+=2){
      const a=j/bays;
      band(Math.max(0,a-.45/len),Math.min(1,a+.45/len),deck,peak,.09,stone);
    }
    for(let j=0;j<rows;j++){
      const y=deck+j*rise;
      band(0,1,y,y+1.03,.13,stone);
      band(0,1,y+1.33,y+1.44,.15,silver);
      if(j===rows-4||j===Math.floor(rows*.46)){
        band(0,1,y-.48,y+1.12,.19,stone);
        band(.32,.68,y-1.26,y+.2,.22,stone);
      }
    }
    if(first){
      // Recess long wings between full-height end piers.
      if(len>20){
        for(const s of [.08,.92]){
          const w=.57/len;
          band(s-w,s+w,deck,peak,.46,stone);
          for(const t of [s-w,s+w]){
            const d=t<s?.46:0;
            addQuad(b,p(t,deck,d),p(t,peak,d),p(t,peak,.46-d),p(t,deck,.46-d),silver);
          }
        }
      }
      const y=deck+Math.round(rows*.2)*rise;
      band(0,1,y-.93,y+.87,.24,stone);
      band(0,1,y-.93,y-.72,.27,silver);
      band(0,1,peak+3,peak+3.62,0,stone);
      band(0,1,peak+3.49,peak+3.62,.03,silver);
      addQuad(b,p(1,peak+3,-.17),p(1,peak+3.62,-.17),p(0,peak+3.62,-.17),p(0,peak+3,-.17),silver);
      addQuad(b,p(0,peak+3.62),p(0,peak+3.62,-.17),p(1,peak+3.62,-.17),p(1,peak+3.62),stone);
    }
    band(0,1,peak,peak+3,0,stone);
    band(0,1,peak+2.74,peak+3,.16,silver);
  });
  roof(b,plan,peak+3);
  if(first){
    const [a,c]=paired?[0,-3]:tall?[-3,16]:[10,15];
    const y=peak+3;
    box(a-2,a+2,y,y+1.4,c-2,c+2,silver);
    for(let i=-3;i<=3;i++){
      box(a-1.7,a+1.7,y+1.4,y+1.52,c+i*.48-.15,c+i*.48+.15,shadow);
    }
  }
  const r=tall?10:8;
  const centers=paired?[[-22,-4],[16,-4]]:[[0,0]];
  for(const [cx,cz] of centers){
    const disc=(y0,y1,r0,r1,hex)=>addPolyFrustum(b,{cx,cz,y0,y1,r0,r1,sides:32,hex,capBot:y0===top-1||y0===top-.39});
    disc(peak+3,peak+3.4,r,r,silver);
    disc(peak+3.4,top-.8,3.6,3.6,glass);
    for(let j=0;j<16;j++){
      const angle=j*Math.PI/8,a=cx+(r-1.25)*Math.cos(angle),c=cz+(r-1.25)*Math.sin(angle);
      beam([a,peak+3.4,c],[a,top-.8,c],.38,stone);
      if(j%4===0)box(a-.21,a+.21,top-.43,top,c-.24,c+.24,0xef3322,BUCKET.GLOW);
    }
    disc(top-1,first?top-.84:top-.62,r+.4,r+1,stone);
    const ring=Array.from({length:32},(_,j)=>[cx+(r+1)*Math.cos(j*Math.PI/16),cz+(r+1)*Math.sin(j*Math.PI/16)]);
    edges(b,ring,(i,len,p,band)=>trim(band,0,1,first?top-.84:top-.62,top-.39,0,true));
    disc(top-.39,top-.29,r+1,r+.8,silver);
    disc(top-.29,top-.18,r-1.65,r-1.65,shadow);
    disc(top-.18,top,r-2.6,r-2.9,silver);
    const inner=ring.map(([a,c])=>[cx+(a-cx)*3.65/(r+1),cz+(c-cz)*3.65/(r+1)]);
    edges(b,inner,(i,len,p,band)=>{
      if(i%2===0)trim(band,0,1,peak+3.58,top-1.1,0);
      band(0,1,top-1.83,top-1.56,.09,silver);
    });
  }
  const [rx,rz]=paired?[38,18]:first?(tall?[17,23]:[18,25]):[r+7,r+7];
  const far=[['f',0,-7,0,rx,rz,rx,rz,peak+10,8,paired?0:first?(tall?.16:-.54):.34,0xaeb6bc],
    ...centers.map(([a,c])=>['f',a,peak+3,c,r,r,r,r,6,12,0,stone])];
  await writeOffice({id,name,title,x,z,top,deck,gu:'부산 해운대구',dem,treeRadius:r+6,plan,
    coll:[{pts:plan,h:peak+3}],far,walls:[2,...centers.map(()=>10)],radius:first?(paired?54:tall?31:37):tall?26:21,b,uv,day,night,glassShadow:true,
    notes:`Original geometry by scripts/gen-centum-park-${phase}.mjs. Outline and height from OpenStreetMap contributors (ODbL). Upper screens, entrances, facade and lighting estimated. References in audit/regional-landmarks/centum-park-${phase}.md.`});
}
