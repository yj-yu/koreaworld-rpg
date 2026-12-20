import * as T from 'three';
import { writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';

// A posed souvenir photograph by the lower cascade, inspired by public
// photos of Pyongyang weddings. Four invented adults, no resident records.
// Coordinates in metres. In the figure frame +z faces the photographer.
const {sin,cos,PI,hypot}=Math;
const tau=2*PI,both=[-1,1];
const ivory=0xf7f1df,cream=0xeeddc7,coal=0x24232b,hair=0x251f26,sole=0x2e2b35;
const gold=0xffcc6a,rose=0xca2766,petal=0xf897b5,scarlet=0xba182d;
const skin=0xe9ad88,peach=0xf6bf99,warm=0xd39773;
const silk=0x80cf9a,mint=0xafe398,leaf=0x356847,marine=0x25384d;
const suit=0x444e5e,coat=0x31394a,denim=0x676453;
const plus=([x,y,z],a,b,c)=>[x+a,y+b,z+c];
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
function unit(v){
  const n=hypot(...v);
  return v.map(x=>x/n);
}

// Build shared indexed rings and two small relative head movements. The
// same layout also serves the photographer's bent and raised elbows.
export function portraitParts(lower=false, pigment) {
  const pos=[],tri=[],rgb=[],nod=[],turn=[];
  const ink=new T.Color(),cache=new Map();
  let offset,scale,ca,sa,head;
  function place(x,y,z,a,k) {
    offset=[x,y,z];scale=k;ca=cos(a);sa=sin(a);
  }
  function vertex([x,y,z],paint){
    const i=pos.length/3;
    if(head)y+=.042;
    pos.push(offset[0]+scale*(x*ca-z*sa),offset[1]+y*scale,offset[2]+scale*(x*sa+z*ca));
    if(lower)return i;
    pigment?.(paint);
    if(!cache.has(paint))cache.set(paint,ink.setHex(paint).toArray());
    rgb.push(...cache.get(paint));
    if(!head){
      nod.push(0,0,0);turn.push(0,0,0);
    }else{
      const [h,b,a]=head,v=y-h;
      // Neck flexion and a glance towards the person beside the sitter.
      const dz=v*sin(b)+z*(cos(b)-1);
      nod.push(-dz*sa*scale,((cos(b)-1)*v-z*sin(b))*scale,dz*ca*scale);
      const u=x*(cos(a)-1)-z*sin(a),w=x*sin(a)+z*(cos(a)-1);
      turn.push((u*ca-w*sa)*scale,0,(u*sa+w*ca)*scale);
    }
    return i;
  }
  function rings(n,len,point) {
    const base=pos.length/3;
    for(let j=0;j<len;j++)for(let i=0;i<n;i++)point(j,tau*i/n,i);
    if(lower)return;
    for(let j=1;j<len;j++)for(let i=0;i<n;i++){
      const a=base+(j-1)*n+i,b=base+(j-1)*n+(i+1)%n;
      tri.push(a,a+n,b,b,a+n,b+n);
    }
    const top=base+(len-1)*n;
    for(let i=1;i<n-1;i++)tri.push(base,base+i,base+i+1,top,top+i+1,top+i);
  }
  function shape(rows,paint,n=10) {
    rings(n,rows.length,(j,a)=>{
      const [y,w,d,x=0,z=0,col=paint]=rows[j];
      vertex([x+w*cos(a),y,z+d*sin(a)],col);
    });
  }
  function bead(p,w,h,d,color,n=7,steps=4) {
    rings(n,steps,(j,t)=>{
      const a=(j/(steps-1)-.5)*2.62;
      vertex(plus(p,w*cos(a)*cos(t),h*sin(a),d*cos(a)*sin(t)),color);
    });
  }
  function stem(p,q,r,s,color,n=7) {
    const v=unit(q.map((x,i)=>x-p[i]));
    const u=unit(cross(v,Math.abs(v[1])<.9?[0,1,0]:[0,0,1])),w=cross(u,v);
    rings(n,2,(j,a)=>{
      const at=j?q:p;
      vertex(at.map((x,i)=>x+(j?s:r)*(u[i]*cos(a)+w[i]*sin(a))),color);
    });
  }
  function panel(col,...points){
    const first=pos.length/3;
    for(const p of points)vertex(p,col);
    if(!lower)for(let i=1;i<points.length-1;i++)tri.push(first,first+i,first+i+1);
  }
  function flower(p,r,color) {
    for(let j=0;j<5;j++){
      const a=tau*j/5;
      const v=plus(p,r*.66*cos(a),r*.66*sin(a),0);
      panel(color,p,plus(v,r*.36*sin(a),-r*.36*cos(a),r*.23),
        plus(v,r*.52*cos(a),r*.52*sin(a),r*.32),plus(v,-r*.36*sin(a),r*.36*cos(a),r*.23));
    }
    bead(plus(p,0,0,.003),r*.29,r*.29,r*.24,gold,5,2);
  }
  function bouquet(hand){
    const h=plus(hand,.046,.063,.059);
    stem(plus(hand,-.062,-.066,0),h,.016,.037,leaf,6);
    for(let j=0;j<7;j++){
      const a=tau*j/7;
      stem(h,plus(h,.113*cos(a),.102*sin(a),.011),.022,.001,leaf,4);
      flower(plus(h,.064*cos(a),.057*sin(a),.034),.028,[ivory,rose,scarlet][j%3]);
    }
    flower(plus(h,0,0,.058),.045,ivory);
  }
  function face(woman,wedding,photographer,options={}) {
    const flesh=options.skin??(woman?peach:skin);
    // A tapered chin, cheek line, crown and hair parting. Move ears,
    // eyebrows, hair ornaments and collar clearance with the same pivot.
    stem([0,1.337,0],[0,1.492,.015],.064,.054,flesh);
    head=options.pose??[1.437,photographer ? .044:.089,wedding ? -.21:woman ? .23:.115];
    shape([[1.405,.037,.041,0,.046],[1.44,.073,.082,0,.024],
      [1.51,.088,.101,0,.009],[1.573,.085,.091],[1.599,.064,.069]],flesh,12);
    for(const s of both){
      bead([s*.086,1.49,.005],.012,.027,.015,warm,6,3);
      const x=s*.036;
      bead([x,1.507,.105],.013,.005,.004,coal,6,3);
      stem([x-s*.015,1.526,.108],[x+s*.014,1.528,.095],.0046,.0035,hair,4);
      if(woman)bead([s*.09,1.465,.017],.007,.009,.008,gold,5,3);
    }
    panel(warm,[0,1.515,.112],[-.011,1.476,.11],[.002,1.479,.127],[.01,1.481,.109]);
    const lips=woman?0xb5434d:0x934b46;
    stem([-.023,1.459,.105],[0,1.456,.109],.002,.004,lips,5);
    stem([0,1.456,.109],[.023,1.459,.105],.004,.002,lips,5);
    bead([0,1.558,-.015],.102,.082,.108,hair,12,5);
    bead([0,1.506,-.045],.091,.089,.075,coal,10,4);
    for(const s of both) {
      stem([s*.071,1.56,.038],[s*.084,1.51,.034],.026,.009,hair);
      if(options.covered)continue;
      const u=s===1?.049:.055;
      bead([s*.041,1.578,.063],u,s===1?.041:.035,.05,hair,8,4);
    }
    if(!options.covered)bead([0,1.594,.046],.042,.027,.061,hair,7,3);
    if(woman){
      bead([0,1.495,-.119],.081,.057,.052,coal,9,4);
      if(wedding){
        for(const s of both)flower([.084*s,1.576,.079],.024,ivory);
        for(let j=-3;j<=3;j++){
          const a=.24*j;
          const p=[.091*sin(a),1.64-.031*Math.abs(j)/3,.03];
          stem(plus(p,0,-.026,-.011),p,.005,.004,gold,4);
          bead(p,.007,.008,.007,ivory,6,3);
        }
      }
    }
    if(photographer)for(const s of both){
      stem([.067*s,1.518,.104],[.007*s,1.521,.116],.004,.004,coal,5);
      stem([.067*s,1.518,.104],[.081*s,1.507,.021],.003,.003,coal,5);
      stem([s*.064,1.52,.106],[s*.06,1.49,.107],.002,.002,coal,4);
      stem([s*.009,1.52,.115],[s*.012,1.49,.115],.002,.002,coal,4);
      stem([s*.06,1.49,.107],[s*.012,1.49,.115],.002,.002,coal,4);
    }
    options.detail?.();
    head=null;
  }
  function shoes(color) {
    for(const s of both){
      const x=.105*s,z=.024*s;
      bead([x,.046,z+.044],.061,.048,.14,color,9,4);
      bead([x,.019,z+.043],.064,.016,.145,sole,9,3);
    }
  }
  return {place,vertex,rings,shape,bead,stem,panel,face,flower,bouquet,shoes,
    data:{pos,tri,rgb,nod,turn}};
}

function party(lower=false) {
  const {place,vertex,rings,shape,bead,stem,panel,face,flower,bouquet,shoes,data}=portraitParts(lower);
  function gown(bride) {
    const cloth=bride?silk:scarlet,base=bride?0xd6246a:0xa9142e;
    const fold=bride?0xa91956:0x84112a,lit=bride?0xf04a85:0xd82934;
    const trim=bride?mint:0xf36c53;
    shoes(0xb9424b);
    // Soft, high-waisted silk skirts. Flutes flatten into gathers below
    // the short jacket. The gold border follows each fold at the hem.
    const layers=[
      [.097,.361,.322],[.125,.366,.328],[.137,.364,.329],[.148,.368,.329],
      [.173,.363,.321],[.192,.359,.321],[.234,.351,.317],[.51,.311,.282],
      [.81,.262,.235],[1.022,.216,.173],[1.127,.176,.122],[1.176,.162,.114],
    ];
    rings(40,layers.length,(j,t,i)=>{
      const [h,w,d]=layers[j],k=(1.23-h)*.86;
      const u=t+.048*sin(h*3+t),f=(i%2?1:-1)*(.012+.006*k);
      const color=j===2?gold:j===4||j===5?petal:i%2?fold:(i%4?lit:base);
      vertex([(w+f)*cos(u)+.016*k,h+.011*sin(7*t)*k,(d+f)*sin(u)-.036*k],color);
    });
    // Embroidered sprigs sit just above the pleated edge.
    for(let j=0;j<8;j++){
      const h=.26+(j%3)*.019,k=(1.23-h)*.86,t=(2*j+3)*PI/20;
      const u=t+.048*sin(h*3+t),f=.012+.006*k,q=(h-.234)/.276;
      const x=(.353+f-.04*q)*cos(u)+.016*k,z=(.321+f-.035*q)*sin(u)-.036*k;
      flower([x,h,z],.022,j%2?gold:ivory);
      stem([x,h-.039,z+.008],[x+.015,h+.014,z-.001],.002,.003,gold,4);
    }
    shape([[1.117,.191,.146],[1.161,.18,.142],[1.253,.168,.139,0,.012],
      [1.338,.19,.114],[1.381,.152,.081],[1.412,.067,.061]],cloth,14);
    // Overlapping lapels, white collar and a knotted ribbon with long ends.
    panel(cream,[-.074,1.397,.088],[.077,1.397,.088],[.064,1.337,.134],[-.036,1.337,.134]);
    panel(cream,[-.036,1.337,.134],[.064,1.337,.134],[.032,1.245,.168]);
    for(const s of both){
      panel(ivory,[s*.079,1.407,.076],[s*.097,1.392,.088],[.034,1.255,.177],[.029,1.283,.174]);
      panel(trim,[s*.097,1.392,.088],[s*.112,1.377,.097],[.042,1.237,.175],[.031,1.257,.178]);
      const r=bride?rose:gold;
      const x=s*.055+.039;
      panel(r,[.044,1.236,.174],[x,1.141,.172],[x+s*.064,.873,.235],
        [x+s*.091,.879,.231],[x+.032,1.126,.174],[.068,1.24,.174]);
      panel(r,[.046,1.244,.176],[.042+s*.074,1.273,.174],[.049+s*.081,1.236,.191],[.04,1.222,.193]);
    }
    bead([.049,1.238,.193],.028,.02,.018,bride?scarlet:ivory,7,3);
    for(const s of both){
      const shoulder=[s*.155,1.33,0],elbow=[s*.235,1.079,.05];
      const wrist=[s*.107,1.016,.205];
      bead(shoulder,.074,.068,.094,cloth);
      stem(shoulder,elbow,.073,.092,cloth,9);
      bead(elbow,.093,.087,.096,cloth);
      stem(elbow,wrist,.094,.069,cloth,9);
      stem(plus(wrist,s*.037,.012,-.044),wrist,.078,.074,trim,9);
      stem(wrist,plus(wrist,-s*.022,0,.021),.076,.071,ivory,8);
      bead([s*.043,1.017,.228],.057,.034,.039,peach,7,4);
      if(!bride)flower([s*.183,1.306,.1],.023,gold);
    }
    if(bride)bouquet([.007,1.026,.237]);
    else flower([-.073,1.24,.145],.032,ivory);
    face(true,bride,false);
  }
  function jacket(photographer) {
    const wool=photographer?denim:marine,trim=photographer?0x776f5e:suit;
    shoes(coal);
    for(const s of both){
      const x=s*.105,z=s*.024;
      shape([[.075,.082,.091,x,z],[.152,.076,.082,x,z],[.185,.073,.081,x,z],
        [.45,.079,.081,x,z+.021],[.87,.103,.114,x*.81,0],[.99,.085,.1,x*.78]],photographer?coat:wool,9);
    }
    shape([[.799,.211,.164],[.86,.203,.159],[1.014,.171,.13],
      [1.194,.195,.147],[1.345,.221,.116],[1.392,.18,.089],[1.419,.072,.071]],wool,14);
    panel(ivory,[-.079,1.404,.103],[.079,1.404,.103],[.066,1.306,.153],[-.066,1.306,.153]);
    panel(ivory,[-.066,1.306,.153],[.066,1.306,.153],[0,1.117,.166]);
    for(const s of both){
      panel(trim,[s*.083,1.402,.086],[s*.15,1.34,.103],[s*.102,1.306,.139],
        [s*.131,1.274,.143],[s*.008,1.097,.149]);
      panel(cream,[s*.081,1.406,.111],[s*.054,1.329,.157],[0,1.37,.14]);
      stem([s*.074,.982,.127],[s*.16,.982,.074],.005,.008,trim,5);
    }
    if(!photographer){
      bead([0,1.357,.157],.021,.022,.017,scarlet);
      panel(0x971f3d,[-.009,1.35,.151],[.01,1.35,.151],[.02,1.2,.172],
        [0,1.119,.175],[-.02,1.2,.172]);
      for(const h of [1.079,.988,.897])bead([.011,h,.142],.008,.008,.005,coal,6,3);
      stem([.104,1.168,.148],[.13,1.295,.141],.005,.009,leaf,5);
      flower([.121,1.252,.153],.041,scarlet);
      flower([.139,1.22,.154],.017,ivory);
    }
    const cy=lower?1.127:1.541,cz=lower ? .384:.256;
    for(const s of both){
      const shoulder=[s*.181,1.339,0];
      const elbow=photographer?[s*.277,lower?1.035:1.168,lower ? .104:.185]:[s*.245,1.082,.024];
      const wrist=photographer?[s*.114,cy-.023,cz-.035]:[s*.223,.845,.097];
      const hand=photographer?[s*.09,cy-.005,cz+.012]:[s*.215,.79,.123];
      bead(shoulder,.082,.069,.085,wool,9);
      stem(shoulder,elbow,.082,.065,wool,9);
      bead(elbow,.064,.063,.066,wool);
      stem(elbow,wrist,.066,.047,wool,9);
      stem(wrist,hand,.045,.029,cream,7);
      bead(hand,photographer ? .035:.032,photographer ? .047:.071,.041,skin,7);
      if(photographer){
        stem([s*.079,1.409,.064],[s*.073,cy-.071,cz-.032],.009,.009,coal,5);
        stem([s*.073,cy-.071,cz-.032],[s*.077,cy,cz],.009,.008,coal,5);
      }
    }
    if(photographer){
      // A compact camera body, hot shoe, grip and two lens rings.
      const lens=[0,cy,cz];
      shape([[cy-.051,.108,.056,0,cz],[cy+.043,.108,.056,0,cz]],coal,8);
      shape([[cy+.043,.047,.033,0,cz],[cy+.066,.029,.033,0,cz]],0x404148,6);
      stem(lens,plus(lens,0,0,.102),.052,.046,0x18212b,10);
      stem(plus(lens,0,0,.07),plus(lens,0,0,.081),.051,.051,0x6d6963,10);
      stem(plus(lens,0,0,.102),plus(lens,0,0,.108),.036,.032,0x354955,10);
      bead(plus(lens,.011,.013,.111),.008,.009,.002,0x9dbab9,5,3);
    }
    face(false,!photographer,photographer);
  }
  // Local horizontal coordinates relative to the middle of the stone
  // shelf. The photographer stands on the promenade, 45 cm lower.
  place(.06,0,-.91,1.27,.945);gown(false);
  place(-.095,0,-.087,1.63,.99);gown(true);
  place(-.079,0,.612,1.754,1.064);jacket(false);
  place(-4.47,-.45,-.139,-1.56,1.028);jacket(true);
  return data;
}

// Work backwards so that both neighbours still hold the original index
// or coordinate. Wrap exactly as an unsigned 16-bit view on the client.
export function packFigureRow(out,at,n,count){
  if(!n||!count||count%3||at+2*(count+n*3)>out.length)throw Error('Bad figure extent');
  const delta=(start,size,step)=>{
    for(let i=size-1;i>=step;i--){
      const end=start+2*i;
      out.writeUInt16LE((out.readUInt16LE(end)-out.readUInt16LE(end-2*step))&65535,end);
    }
  };
  delta(at,count,1);
  delta(at+2*count,n*3,3);
}

// Store positions in millimetres and the change for each articulated
// pose separately. Smooth normals are prepared offline for each movement.
export function compileParty(){
  const {pos,tri,nod,turn,rgb}=party(),alt=party(true);
  if(pos.length!==alt.pos.length || pos.length>=3*65536 || tri.length>=3*65536)
    throw Error('Invalid wedding pose');
  const down=alt.pos.map((v,i)=>v-pos[i]);
  const poses=[pos,down,nod,turn],size=pos.length;
  const out=Buffer.alloc(8+tri.length*2+size*13);
  let at=out.write('KPW2');
  at=out.writeUInt16LE(size/3,at);
  at=out.writeUInt16LE(tri.length/3,at);
  for(const v of tri)at=out.writeUInt16LE(v,at);
  for(const pose of poses)for(const v of pose){
    if(!Number.isFinite(v))throw Error('Bad park vertex');
    at=out.writeInt16LE(Math.round(v*1000),at);
  }
  for(const v of rgb)at=out.writeUInt8(Math.round(Math.sqrt(v)*255),at);
  let base;
  for(const pose of poses){
    const points=pose===pos?pos:pose.map((v,i)=>v+pos[i]);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(points,3));
    g.setIndex(tri);
    g.computeVertexNormals();
    // Half range leaves room for signed differences up to 2. The
    // renderer normalizes the blended vector in the lighting pass.
    const normal=g.attributes.normal.array;
    for(let i=0;i<size;i++)at=out.writeInt8(Math.round((normal[i]-(base?.[i]??0))*63),at);
    base??=normal;
    g.dispose();
  }
  if(at!==out.length)throw Error('Bad park stream length');
  packFigureRow(out,8,size/3,tri.length);
  return deflateRawSync(out,{level:9});
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const data=compileParty();
  writeFileSync(new URL('../../public/north/park-portrait.bin',import.meta.url),data);
  console.log('Park wedding photograph',data.byteLength,'bytes');
}
