// Small posed figures for stops and station platforms. +z points along the gaze
// in bind pose. No names, boarding data or links to the household simulator.
import * as T from 'three';
import { writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { portraitParts, packFigureRow } from './park-portrait.mjs';

const {cos,sin,PI}=Math,both=[-1,1];
const coal=0x252630,hair=0x251f26,straw=0xceb58d,gold=0xb78c52,latte=0x926148;
const pearl=0xece8db,bronze=0x725549,ink=0x37363e,grey=0x696269;
// Reserved pigments change with weather and neighbourhood. Sleeves below
// the elbow switch to skin with the short-sleeved summer shirts.
const cloth=1,fold=2,cuff=3,forearm=4,hem=5,pants=6,sock=7,scarf=8,flesh=9;
export function commuter(type) {
  const pigments=[];
  const lady=type===1||type===3,reader=type===4,older=type===2,parcel=type===3;
  const {place,bead,shape,stem,panel,shoes,face,data,rings,vertex}=portraitParts(false,paint=>{
    pigments.push(paint<=9?paint:older && paint===hair?10:0);
  });
  function box(x,y,z,w,h,d,c) {
    const a=[x-w/2,y-h/2,z-d/2],b=[x+w/2,y-h/2,z-d/2],p=[x+w/2,y-h/2,z+d/2],q=[x-w/2,y-h/2,z+d/2];
    const up=([x,y,z])=>[x,y+h,z];
    const r=[a,b,p,q];
    panel(c,a,b,p,q);panel(c,up(q),up(p),up(b),up(a));
    for(let i=0;i<4;i++){
      const u=r[i],v=r[(i+1)%4];
      panel(c,v,u,up(u),up(v));
    }
  }
  function caseWithHandle(x,y,z,w,h,d,leather) {
    const c=leather?0x513831:0x977657,edge=leather?bronze:straw;
    const y0=y-h/2-.097;
    box(x,y0,z,w,h,d,c);
    for(const v of both){
      const X=x+v*(w/2+.001);
      box(X,y-.131,z,.006,.073,d*1.017,edge);
      box(X,y-.167,z,.008,.038,.035,gold);
      for(const t of both)box(X,y0,z+t*d*.411,.006,h,.009,edge);
      stem([x,y-.107,z+v*.096],[x,y,z+v*.056],.012,.012,c,5);
    }
    stem([x,y,z-.057],[x,y,z+.057],.013,.013,c,6);
  }

  // Joint and exposed arm share one set of rings. Sweep a continuous
  // normal around the outside of the bend, leaving a shorter inside fold.
  function arm(mid,elbow,wrist) {
    const unit=p=>{const len=Math.hypot(...p);return p.map(v=>v/len);};
    const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
    const shift=(p,u,d)=>p.map((v,i)=>v+u[i]*d);
    const u=unit(elbow.map((v,i)=>v-mid[i])),v=unit(wrist.map((x,i)=>x-elbow[i]));
    const side=unit(cross(u,v)),inward=cross(side,u);
    const angle=Math.acos(Math.min(1,u.reduce((n,x,i)=>n+x*v[i],0)));
    const bend=Math.min(.18,.062/Math.tan(angle/2)),reach=bend*Math.tan(angle/2);
    const start=shift(elbow,u,-reach),centre=shift(start,inward,bend);
    // Round the outside over three arcs. The inside fold narrows when
    // the card is brought up close to the chest.
    rings(10,7,(j,a)=>{
      const t=angle*Math.max(0,Math.min(3,j-1))/3;
      const dir=inward.map((x,i)=>x*cos(t)-u[i]*sin(t));
      const p=j===0?mid:j===6?wrist:j===5?shift(elbow,v,.102):shift(centre,dir,-bend);
      const r=j===0?.054:j===6?.035:j===5?.051:.049;
      const radius=sin(a)>0&&j>0&&j<5?Math.min(bend-.006,r):r;
      vertex(shift(shift(p,side,r*cos(a)),dir,radius*sin(a)),forearm);
    });
  }

  // Shoes touch the pavement. The reader's seat is at .4715 m and his
  // heels rest a little ahead of the four wooden slats.
  place(0,0,reader?.423:0,0,1);
  shoes(lady?0x503542:coal);
  place(0,0,0,0,1);
  for(const s of both){
    const x=.105*s,z=.024*s;
    if(reader){
      shape([[.06,.078,.089,x,z+.423],[.102,.083,.09,x,z+.423],
        [.49,.082,.084,x,z+.376],[.568,.078,.081,x,z+.376]],pants,9);
      stem([x,.52,.37+z],[.083*s,.55,.012],.082,.096,pants,9);
      bead([x,.528,.37+z],.078,.078,.086,pants,8,4);
    }else if(lady){
      shape([[.065,.039,.04,x,z],[.16,.036,.037,x,z],[.304,.055,.061,x,z-.01],
        [.43,.048,.052,x,z+.014],[.68,.068,.076,x*.92,z]],sock,9);
    }else{
      shape([[.062,.073,.091,x,z],[.109,.083,.097,x,z],[.165,.074,.081,x,z],
        [.475,.079,.083,x,z+.018],[.853,.104,.106,x*.8,0],[.979,.089,.102,x*.74]],pants,9);
    }
  }
  // The torso is translated down when seated, without shortening the legs.
  place(0,reader?-.375:0,0,0,1);
  if(lady) {
    shape([[.422,.224,.14],[.448,.223,.139],[.552,.207,.137],
      [.819,.19,.132],[.98,.155,.121]],pants,16);
    for(let j=-3;j<=3;j++){
      const t=.31*j;
      stem([.221*sin(t),.435,.14*cos(t)],[.185*sin(t),.807,.132*cos(t)],.004,.001,hem,4);
    }
  }
  const w=lady?.94:older?1.061:1;
  shape([[reader?.852:.82,.201*w,.147],[.89,.199*w,.148],[1.038,.163*w,.129],
    [1.203,.191*w,.148],[1.332,.211*w,.117],[1.38,.171*w,.091],[1.409,.079,.073]],cloth,14);
  if(older||parcel) {
    shape([[1.355,.107,.093],[1.42,.079,.078]],scarf,11);
    for(const y of [.914,1.003,1.092,1.18,1.269,1.36])
      bead([.005,y,.15-Math.max(0,y-1.206)*.17],.007,.007,.005,fold,5,2);
    for(const s of both) {
      panel(fold,[s*.048,1.246,.142],[s*.142,1.246,.096],
        [s*.142,1.212,.108],[s*.081,1.197,.14],[s*.048,1.21,.148]);
    }
  }else{
    panel(pearl,[-.071,1.4,.092],[.071,1.4,.092],[.05,1.3,.154],[-.05,1.3,.154]);
    panel(pearl,[-.05,1.3,.154],[.05,1.3,.154],[0,1.131,.164]);
    if(!lady){
      bead([0,1.353,.154],.02,.021,.011,reader?ink:0x703044,7,3);
      panel(reader?ink:0x632d45,[-.009,1.35,.156],[.009,1.35,.156],[.019,1.195,.172],
        [0,1.15,.172],[-.019,1.195,.172]);
    }
    for(const s of both){
      // Two convex leaves meet at the lapel notch. Fanning a single
      // concave polygon from the neck folded the fabric back on itself.
      const inside=[s*.05,1.302,.156],notch=[s*.096,1.303,.129];
      panel(fold,[s*.071,1.402,.092],[s*.143,1.34,.094],notch,inside);
      panel(fold,inside,notch,[s*.119,1.28,.126],[s*.076,1.218,.15],[s*.008,1.12,.153]);
      panel(cuff,[s*.074,1.407,.105],[s*.05,1.32,.159],[0,1.367,.144]);
      stem([.067*s,.97,.135],[.151*s,.97,.089],.005,.008,fold,5);
    }
    for(const y of [.918,1.006,1.09])bead([.006,y,.141],.007,.007,.004,fold,5,2);
  }
  // A small enamel pin, with no face or legible inscription.
  const badge=parcel||older ? .119 : .137,relief=[-.014,0,.002];
  rings(8,3,(j,a)=>{
    const k=j===2?.78:1,x=.014*k*cos(a),y=.009*k*sin(a);
    vertex([.11+x,1.272+y,badge+relief[j]-.5*x-.16*y],j===2?0xb52432:gold);
  });
  face(lady,false,reader||older,{skin:flesh,pose:[1.437,reader?.38:.097,reader?-.34:lady?-.48:.52],detail(){
    if(older){
      shape([[1.545,.101,.114],[1.597,.115,.131],[1.649,.09,.096],[1.656,.04,.041]],0x464444,11);
      bead([0,1.554,.106],.102,.012,.082,0x39393c,10,3);
      shape([[1.552,.104,.116],[1.57,.107,.124]],grey,11);
    }
    if(parcel)bead([0,1.46,-.104],.08,.093,.056,hair,10,5);
  }});
  for(const s of both) {
    const shoulder=[s*.189*w,1.314,.004];
    const elbow=reader?[s*.234,1.081,.166]:[s*.237*w,1.052,parcel?.113:older?.105:.057];
    const wrist=reader?[s*.165,1.17,.37]:parcel?[s*.079,1.117,.213]:
      older&&s<0?[s*.169,.936,.217]:lady&&s>0?[s*.123,1.173,.193]:
      [s*.258*w,.831,s<0?.058:.085];
    const mid=elbow.map((v,i)=>.26*shoulder[i]+.74*v);
    const palm=wrist.map((v,i)=>v+(v-elbow[i])*.205);
    bead(shoulder,.073,.068,.075,cloth,8,4);
    const edge=mid.map((v,i)=>.08*shoulder[i]+.92*v);
    stem(shoulder,mid,.072,.065,cloth,8);
    stem(edge,mid,.067,.068,fold,8);
    arm(mid,elbow,wrist);
    stem(wrist,palm,.034,.031,flesh,7);
    bead(palm,.038,.054,.04,flesh,7,4);
    bead([palm[0]-.021*s,palm[1]+.01,palm[2]+.021],.014,.029,.023,flesh,6,3);
    if(type===1&&s===1) {
      // A folded card held against the coat with the thumb.
      box(palm[0]-.019,palm[1]+.035,palm[2]+.014,.074,.084,.006,0xead7ae);
      box(palm[0]-.019,palm[1]+.061,palm[2]+.018,.073,.008,.003,0x596b87);
      bead([palm[0]-.012,palm[1]+.017,palm[2]+.026],.018,.033,.016,flesh,6,3);
    }
    if(older&&s===-1){
      // A walking stick with a hooked wooden grip and a rubber ferrule.
      const [x,y,z]=palm;
      stem([x-.034,.011,z+.056],[x-.01,y,z+.037],.013,.016,bronze,8);
      stem([x-.034,.003,z+.056],[x-.033,.053,z+.055],.019,.016,coal,8);
      stem([x-.009,y,z+.039],[x,y+.014,z-.079],.019,.017,latte,8);
      bead([x,y+.009,z-.079],.019,.025,.019,bronze,7,3);
    }
    if(type===0 && s===1)caseWithHandle(.282,palm[1],palm[2],.111,.284,.388,true);
    if(type===1 && s===-1)caseWithHandle(-.264,palm[1],palm[2],.121,.195,.294,false);
  }
  if(older){
    // A canvas satchel worn diagonally from the right shoulder.
    const line=[[-.139,1.359,-.067],[-.131,1.378,.079],[-.081,1.302,.134],[.007,1.17,.161],
      [.112,1.061,.119],[.203,.956,.051],[.245,.886,.008],[.226,.97,-.056],[.092,1.112,-.151],
      [-.029,1.24,-.147],[-.139,1.359,-.067]];
    for(let i=1;i<line.length;i++)stem(line[i-1],line[i],.018,.018,latte,5);
    box(.23,.748,-.012,.112,.26,.297,0x8b6f4e);
    box(.29,.793,-.012,.013,.131,.302,latte);
    for(const s of both)box(.299,.74,s*.079,.007,.042,.032,gold);
  }
  if(parcel){
    // Wrapped parcel with paper tape and a string handle.
    stem([-.035,1.136,.227],[.035,1.136,.227],.006,.006,bronze,6);
    box(0,.97,.229,.302,.205,.146,straw);
    box(0,1.027,.229,.307,.037,.15,0xb3936e);
    for(const s of both) {
      box(.078*s,.97,.23,.007,.207,.15,bronze);
      stem([s*.08,1.073,.228],[s*.029,1.136,.227],.005,.005,bronze,5);
    }
  }
  if(reader) {
    // Folded newspaper. Short lines suggest columns without attributing
    // any words or headlines to a person or a real publication.
    for(const s of both){
      const p=(a,b,t=0)=>[s*a,1.117+b,.451-.39*b+.154*a+t];
      panel(pearl,p(0,0),p(.189,.013),p(.189,.29),p(0,.278));
      for(let i=0;i<3;i++)for(let j=0;j<9;j++){
        const u=.009+.059*i,v=.021+j*.021+.012*i/3;
        panel(0x858589,p(u,v,.002),p(u+.049,v,.002),p(u+.049,v+.005,.002),p(u,v+.005,.002));
      }
      panel(ink,p(.009,.226,.003),p(.17,.237,.003),p(.17,.26,.003),p(.009,.249,.003));
      panel(0x685853,p(.01,.238,-.003),p(.174,.244,-.003),p(.174,.267,-.003),p(.01,.262,-.003));
      for(let j=0;j<10;j++){
        const v=.022+.021*j;
        panel(0x86888b,p(.009,v,-.002),p(.081,v,-.002),p(.081,v+.006,-.002),p(.009,v+.006,-.002));
        if(j>4)continue;
        panel(0x737578,p(.093,v,-.002),p(.172,v,-.002),p(.172,v+.006,-.002),p(.093,v+.006,-.002));
      }
      panel(0x66757d,p(.091,.133,-.003),p(.173,.139,-.003),p(.173,.224,-.003),p(.091,.221,-.003));
    }
  }
  return {...data,pigments};
}

export function bakePassengers(){
  const rows=[0,1,2,3,4].map(commuter);
  const out=Buffer.alloc(4+rows.reduce((sum,r)=>sum+4+r.tri.length*2+r.pos.length*9+r.pigments.length*4+(r.pigments.length&1),0));
  let at=out.write('KPS2');
  for(const {pos,tri,rgb,nod,turn,pigments} of rows){
    const n=pos.length/3;
    if(!n||n>65535||tri.length>65535||pigments.length!==n)throw Error('Bad passenger topology');
    at=out.writeUInt16LE(n,at);
    at=out.writeUInt16LE(tri.length,at);
    const start=at;
    for(const t of tri)at=out.writeUInt16LE(t,at);
    const poses=[pos,nod,turn];
    for(const p of poses)for(const a of p) {
      if(!Number.isFinite(a))throw Error('Non-finite passenger vertex');
      at=out.writeInt16LE(Math.round(a*1000),at);
    }
    for(let i=0;i<n;i++) {
      at=out.writeUInt8(pigments[i],at);
      for(let j=0;j<3;j++)at=out.writeUInt8(Math.round(Math.sqrt(rgb[i*3+j])*255),at);
    }
    let base;
    for(const pose of poses){
      const points=pose===pos?pos:pose.map((v,i)=>v+pos[i]);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(points,3));
      g.setIndex(tri);
      g.computeVertexNormals();
      const buf=g.attributes.normal.array;
      for(let i=0;i<buf.length;i++)at=out.writeInt8(Math.round((buf[i]-(base?.[i]??0))*63),at);
      base??=buf;
      g.dispose();
    }
    packFigureRow(out,start,n,tri.length);
    at+=n&1;
  }
  if(at!==out.length)throw Error('Bad passenger record size');
  return deflateRawSync(out,{level:9});
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const data=bakePassengers();
  writeFileSync(new URL('../../public/north/stop-passengers.bin',import.meta.url),data);
  console.log('Five waiting passengers',data.byteLength,'bytes');
}
