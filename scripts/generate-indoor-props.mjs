// Node 20+. Run from any directory. All dimensions are estimates in mm.
// Outputs are relative to the repository root. +Z faces the customer and +Y points up.
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
const save = (file,bytes) => {
  const url = new URL('../' + file,import.meta.url);
  fs.mkdirSync(fileURLToPath(new URL('.',url)), {recursive:true});
  fs.writeFileSync(url,bytes);
};
const ink='192536', dark='0e1421', blue='225578', jade='13867f', pale='e4ebec',
  grey='9caeb8', brass='d99742', mint='77ead9', orange='f45e32', white='fff9e7';
const sub=(a,b)=>a.map((v,i)=>v-b[i]);
const cross=([a,b,c],[d,e,f])=>[b*f-c*e,c*d-a*f,a*e-b*d];
let parts=[];
function face(points,col,mat=0) {
  const g=parts[mat]??={p:[],n:[],c:[],i:[]};
  const n=cross(sub(points[1],points[0]),sub(points[2],points[0]));
  const start=g.p.length/3;
  const rgb=col.match(/../g).map(s=>Math.pow(parseInt(s,16)/255,2.2));
  for(const p of points){
    g.p.push(...p.map(x=>Math.fround(x/1000)));
    g.n.push(...n.map(x=>x/Math.hypot(...n)));
    g.c.push(...rgb);
  }
  for(let i=2;i<points.length;i++)g.i.push(start,start+i-1,start+i);
}
// Horizontal sections run clockwise viewed from above.
function solid(rings,c,m=0) {
  face(rings[0],c,m);
  for(let i=1;i<rings.length;i++){
    const a=rings[i-1],b=rings[i];
    a.forEach((v,j)=>{
      const k=(j+1)%a.length;
      face([v,b[j],b[k],a[k]],c,m);
    });
  }
  face(rings.at(-1).slice().reverse(),c,m);
}
function box(x,y,z,w,h,d,c,r=0,m=0) {
  const a=w/2,b=d/2;
  const ring=r?[[r-a,-b],[a-r,-b],[a,r-b],[a,b-r],[a-r,b],[r-a,b],[-a,b-r],[-a,r-b]]:[[-a,-b],[a,-b],[a,b],[-a,b]];
  solid([y-h/2,y+h/2].map(Y=>ring.map(([u,v])=>[x+u,Y,z+v])),c,m);
}
function round(x,y,z,profile,c,count=10,m=0){
  solid(profile.map(([dy,r])=>Array.from({length:count},(_,i)=>{
    const t=i*2*Math.PI/count;
    return [x+r*Math.cos(t),y+dy,z+r*Math.sin(t)];
  })),c,m);
}
function text(x,y,z,word,k,c,m=0) {
  const font={A:'25755',T:'72222',M:'57755',C:'74447',O:'75557',L:'44447',D:'65556',I:'72227',1:'26227',2:'61647',3:'61616',4:'55711',5:'74616',6:'34757',7:'71111',8:'75757',9:'75716',0:'75557'};
  [...word].forEach((ch,i)=>[...font[ch]].forEach((v,j)=>{
    for(let b=0;b<3;b++) if(v&(4>>b)){
      const X=x+(i*4+b-word.length*2+1)*k,Y=y+(2-j)*k;
      face([[X,Y,z],[X+k,Y,z],[X+k,Y+k,z],[X,Y+k,z]],c,m);
    }
  }));
}
function finish(id,name){
  const views=[],accessors=[],buffers=[];
  let bytes=0;
  function add(a,dim,pos=false){
    const arr=dim===1?new Uint16Array(a):new Float32Array(a);
    const b=Buffer.from(arr.buffer);
    const index=views.length;
    views.push({buffer:0,byteOffset:bytes,byteLength:b.length,target:dim===1?34963:34962});
    buffers.push(b,Buffer.alloc((-b.length)&3));bytes=(bytes+b.length+3)&~3;
    const item={bufferView:index,componentType:dim===1?5123:5126,count:a.length/dim,type:dim===1?'SCALAR':'VEC3'};
    if(pos) for(const op of ['min','max']) item[op]=[0,1,2].map(i=>Math[op](...a.filter((_,j)=>j%3===i)));
    accessors.push(item);
    return index;
  }
  const primitives=parts.map(({p,n,c,i},material)=>({attributes:{POSITION:add(p,3,true),NORMAL:add(n,3),COLOR_0:add(c,3)},indices:add(i,1),material}));
  const materials=['Enamel','Brushed metal','Panel glow'].slice(0,parts.length).map((name,i)=>({name,pbrMetallicRoughness:{metallicFactor:i===1?.52:.04,roughnessFactor:[.56,.36,.33][i]},...(i===2?{emissiveFactor:[.12,.33,.33]}:{})}));
  const doc={asset:{version:'2.0',generator:'Indoor prop workshop'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:id}],meshes:[{name:id,primitives}],materials,accessors,bufferViews:views,buffers:[{byteLength:bytes}]};
  const json=Buffer.from(JSON.stringify(doc)),pad=Buffer.alloc((-json.length)&3,32);
  function words(...a){const b=Buffer.alloc(a.length*4);a.forEach((n,i)=>b.writeUInt32LE(n,i*4));return b;}
  const len=json.length+pad.length;
  const glb=Buffer.concat([words(0x46546c67,2,28+len+bytes,len,0x4e4f534a),json,pad,words(bytes,0x004e4942),...buffers]);
  save('public/models/'+id+'.glb',glb);
  const manifest={id,kind:'prop',name,files:['models/'+id+'.glb'],license:'CC-BY-4.0',author:'eetaekim',attribution:'eetaekim, '+name+', CC BY 4.0',ownWork:true,noBrands:true,aiAssisted:true,notes:'Original procedural indoor prop. Dimensions estimated, front faces +Z, no external textures.'};
  save('contributions/assets/'+id+'.json',JSON.stringify(manifest,null,2)+'\n');
  console.log(id,glb.length,parts.reduce((n,g)=>n+g.i.length/3,0));
  parts=[];
}

// Coffee and cold drinks. Shallow recessed retail display, 18 facings.
for(const x of [-390,390])for(const z of [-268,268])box(x,30,z,94,60,88,dark,8);
box(0,919,-27,1020,1730,674,blue,34);
box(0,97,0,996,86,675,ink,20);
box(0,1774,-5,1020,58,708,ink,28);
box(0,950,323,999,1620,40,pale,12);
box(0,1657,348,954,156,20,jade,8);
text(-10,1649,360,'COOL',18,white);
for(const x of [-356,356])box(x,1656,359,146,9,5,mint,0,2);
box(-104,1119,348,754,865,24,ink,7);
box(-104,1115,363,720,817,8,'364861');
for(let row=0;row<3;row++){
  const y=750+row*266;
  box(-104,y+22,410,726,60,102,grey,0,1);
  box(-104,y+22,462,723,49,5,'e3edf0');
  box(-104,y+256,410,720,10,90,mint,0,2);
  for(let j=0;j<6;j++){
    const x=-404+j*120, col=[orange,brass,blue,jade,'8c4460','79ac4a'][(j+row*2)%6];
    const bottle=(row+j)%3===1,h=bottle?127:145;
    round(x,y+52,414,[[0,30],[h,30]],col,8);
    if(bottle)round(x,y+52,414,[[h,30],[h+26,16],[h+46,16]],grey,8,1);
    round(x,y+52,414,[[h+(bottle?46:0),bottle?18:30],[h+(bottle?58:6),bottle?18:30]],white,8);
    box(x,y+121,444,34,41,3,white);
    box(x,y+125,446,22,7,2,col);
    box(x,y+27,468,60,23,9,dark,4);
    box(x,y+28,473,37,7,2,mint,0,2);
  }
}
box(378,1119,355,178,865,42,ink,12);
box(378,1420,378,139,105,12,dark);
text(378,1416,386,'1200',7,mint,2);
for(let j=0;j<3;j++)box(378,1300-j*35,378,80-j*20,7,6,grey);
box(378,1080,396,140,140,56,grey,8,1);
box(378,1090,426,108,17,8,dark);
box(378,1063,426,88,6,8,mint,0,2);
box(378,890,392,86,86,35,dark,8);
box(378,890,411,56,7,8,brass);
box(-74,453,359,726,258,36,blue,12);
box(-74,453,379,654,174,20,dark);
box(-74,493,391,644,83,10,'41546b');
box(-74,530,405,650,17,33,grey,0,1);
for(let i=0;i<9;i++)box(363,354+i*24,345,140,9,9,ink);
for(let i=0;i<12;i++)box(-371+i*67,223,345,42,22,6,blue);
finish('indoor-drink-vendor','Cold drinks cabinet');

// Kiosk with privacy fins, illuminated card reader, cash and receipt slots.
box(0,44,0,748,88,726,ink,30);
box(0,445,-8,708,730,650,'344958',30);
box(0,457,321,633,625,26,ink,10);
box(0,457,339,613,602,14,'536673',5,1);
box(0,671,357,504,127,31,dark,12);
box(0,688,375,462,39,13,grey,0,1);
box(0,642,375,406,8,10,mint,0,2);
for(let j=0;j<8;j++)box(0,244+j*19,348,446,8,6,ink);
box(0,1232,-99,708,860,466,pale,26);
box(0,1572,144,674,151,39,jade,10);
text(0,1564,166,'ATM',17,white);
box(0,1240,145,611,477,46,ink,12);
box(-46,1240,171,478,385,18,'061325');
box(-46,1240,182,435,331,8,'176894');
box(-46,1377,187,433,52,3,blue);
for(const x of [-148,56])for(const y of [1157,1282]){
  box(x,y,188,183,97,5,x<0?mint:white);
  box(x-18,y+12,192,101,10,4,blue);
  box(x-40,y-14,192,57,6,4,jade);
}
for(let i=0;i<4;i++)box(249,1103+i*90,178,63,43,36,grey,8,1);
for(const x of [-330,330])box(x,1200,250,33,575,310,blue,12);
box(0,919,14,730,158,806,ink,32);
box(0,996,280,603,18,243,grey,8,1);
for(let i=0;i<4;i++)for(let j=0;j<4;j++)
  box(-98+i*48,1016,211+j*47,40,22,37,i<3?'384557':[orange,brass,blue,jade][j],6);
for(const x of [-138,104])box(x,1050,283,16,112,209,ink,6);
for(const x of [-213,220]){
  box(x,923,426,206,83,41,dark,12);
  box(x,931,448,165,10,5,x<0?grey:mint,0,x<0?1:2);
}
box(-214,919,477,106,3,68,white);
box(0,1664,-80,723,53,535,blue,20);
box(0,1630,175,604,8,33,mint,0,2);
finish('lobby-atm','Lobby cash terminal');

// Freestanding display pedestal with a brass inlay and label holder.
box(0,30,0,790,60,790,ink,28);
box(0,72,0,752,24,752,brass,20,1);
box(0,482,0,726,804,726,'eddac0',22);
for(let i=0;i<19;i++){
  const t=(i-9)*36;
  for(const d of [-1,1]){
    box(t,480,d*365,16,746,16,'bd8862',4);
    box(d*365,480,t,16,746,16,'bd8862',4);
  }
}
box(0,868,0,750,38,750,ink,16);
box(0,894,0,779,19,779,brass,16,1);
box(0,927,0,830,48,830,'faf1dd',20);
box(0,951,0,770,4,770,'f1e7d6',17);
box(0,697,383,358,169,30,brass,9,1);
box(0,697,401,338,149,7,ink);
text(-113,693,406,'01',9,white);
for(let i=0;i<4;i++)box(13+(i%2)*16,735-i*23,406,168+(i%2)*32,6,3,i===0?white:grey);
finish('gallery-plinth','Fluted gallery pedestal');


