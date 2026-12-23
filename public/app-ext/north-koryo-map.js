// The freestanding visitor map south of Koryo Songgyungwan, Kaesong.
// The photographs in docs/NORTH_PHOTOS.md#koryo-map show the tiled
// hood and the visitor key. The drawing follows the game grounds.
import { workshop, footprint } from './north-display-kit.js';

const paper=[4,8,396,528],plain=[466,96,0,0];
const tau=Math.PI*2;
const render=[423,231,77,160],granite=[419,417,85,111];
const ink='#372d27',red='#ad342a',snow='#fff9dc';

// Pairs of digits give the coordinates on a 10 x 10 lettering grid.
// The small captions and the title share the same strokes on any device.
const letters={
  고:'018186 4448 0898', 려:'014144040848 6282 6585 8089',
  박:'00044440 0242 7075 7292 178789', 물:'1080821210 0494 4445 167678181989',
  관:'004043 23250555 7076 7292 272989', 안:'103041433414030110 7076 7292 272989',
  내:'010747 6069 6494 9099', 도:'81010585 4548 0898',
  알:'103041433414030110 7075 7292 167677171989', 아:'123243463717060312 7079 7393',
  보:'11158581 1383 4548 0898', 기:'014147 9099',
  유:'207082837424130220 0696 3639 6669',
  전:'0040202204 2244 6383 8086 272989',
  시:'212407 2447 8089', 개:'013137 6069 6393 9099',
  불:'10138380 1181 0494 4445 167677171989',
  일:'103041433414030110 8084 167677171989',
  사:'212307 2347 7079 7393', 흥:'3040 0181 3272733332 0595 366677786939282736',
  국:'108084 0595 4546 178789',
  현:'2021 0141 1333433425140313 6383 6585 8086 272989',
  화:'2021 0141 1333433425140313 25270747 7079 7393',
  동:'81010383 4345 0595 366677786939282736',
  비:'01074741 0444 8089', 탑:'40000444 0242 7074 7292 16197976 1777',
  샘:'202204 2244 6065 6393 9095 1777791917', 터:'41010848 0444 5484 8089',
  0:'216172776828171221',1:'234148 2878',2:'12216172731878',3:'116172645464776818',
  4:'68611686',5:'7111146475676818',6:'612112172868776414',
  7:'117138',8:'216172736424131221 2415172868777564',9:'7464241312216172776828',
};
function caption(g,word,x,y,step,h,col,w){
  g.strokeStyle=col;
  g.lineWidth=w;
  g.lineJoin='round';
  g.lineCap='square';
  g.beginPath();
  for(const ch of word){
    for(const stroke of letters[ch].split(' ')){
      for(let i=0;i<stroke.length;i+=2){
        const u=x+stroke[i]*step*.092,v=y+stroke[i+1]*h/9;
        if(i)g.lineTo(u,v);
        else g.moveTo(u,v);
      }
    }
    x+=step;
  }
  g.stroke();
}

// Local metres from the two courts and the stone garden of the model.
// Keep the three gates aligned and exaggerate the heights of small objects.
const project=(u,v)=>[271+2.08*u*(1+.00055*v)-.31*v,189+1.76*v+.0017*v*v];
function* paint(T){
  const canvas=document.createElement('canvas');
  canvas.width=512;canvas.height=544;
  const g=canvas.getContext('2d');
  const block=(color,...xy)=>{g.fillStyle=color;g.fillRect(...xy);};
  const oval=(color,x,y,w,h,turn=0)=>{
    g.fillStyle=color;
    g.beginPath();g.ellipse(x,y,w,h,turn,0,tau);g.fill();
  };
  const polygon=(color,p,...points)=>{
    g.fillStyle=color;
    g.beginPath();g.moveTo(...p);
    for(const q of points)g.lineTo(...q);
    g.closePath();g.fill();
  };
  function line(color,w,p,...points){
    g.strokeStyle=color;g.lineWidth=w;
    g.beginPath();g.moveTo(...p);
    for(const q of points)g.lineTo(...q);
    g.stroke();
  }
  let state=741;
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  block('#fff',0,0,512,544);
  g.save();
  g.translate(paper[0],paper[1]);
  g.beginPath();g.rect(-2,-2,400,532);g.clip();
  const sky=g.createLinearGradient(0,0,0,528);
  sky.addColorStop(0,'#79b7cd');sky.addColorStop(.19,'#f7e8cf');
  sky.addColorStop(.21,'#509068');sky.addColorStop(1,'#95a253');
  block(sky,-2,-2,400,532);
  for(let i=0;i<3;i++){
    const crest=[];
    for(let x=-6;x<=408;x+=7){
      const h=28+18*i+31*Math.sin((x+60)*.0067)+11*Math.sin(x*.033+i)+4*rand();
      crest.push([x,h]);
    }
    polygon(['#608e9b','#507d7d','#346855'][i],...crest,[407,139],[-6,139]);
  }
  polygon('#bead63',[124,68],[167,76],[218,63],[195,120],[131,122]);
  const points=a=>a.map(p=>project(...p));
  function lawn(color,x,z,w,d){
    polygon(color,...points([[x,z],[x+w,z],[x+w,z+d],[x,z+d]]));
  }
  function path(w,...q){
    line('#737550',w+1.6,...points(q));
    line('#f7ebca',w,...points(q));
  }
  function wall(a,b){
    const A=project(...a),B=project(...b);
    const lift=([x,y],h)=>[x,y-h];
    polygon('#f2dfac',A,B,lift(B,5),lift(A,5));
    line('#53504a',2.7,lift(A,5),lift(B,5));
    line('#959281',.9,lift(A,6),lift(B,6));
  }
  function tree(x,y,r,season=0){
    const palette=[
      ['#2e5950','#387054','#649450','#a4ae54'],
      ['#766131','#ac7b2c','#e1a02c','#ffcd4d'],
      ['#425732','#6c8332','#92a736','#d6c348'],
      ['#234339','#2e6451','#4e8066','#78a26d']
    ][season];
    oval('#303d3057',x+r*.53,y,r*1.13,r*.42,.15);
    line('#68482c',r*.21,[x,y],[x-.4,y-r*1.41]);
    line('#695036',r*.12,[x,y-r*.53],[x-r*.51,y-r]);
    oval(palette[0],x,y-r*1.23,r*.91,r*.94);
    for(let i=0;i<6;i++){
      const a=i*1.04,b=x+.58*r*Math.cos(a),c=y+r*(.54*Math.sin(a)-1.37);
      oval(palette[1],b,c,r*.48,r*.55);
      for(let j=0;j<3;j++){
        oval(palette[2+Number(j===0)],b+(.6*rand()-.41)*r,c+(.53*rand()-.41)*r,
          (.07+.14*rand())*r,(.079+.058*rand())*r,rand()-.9);
      }
    }
  }
  for(let k=0;k<8;k++){
    for(let j=0;j<9;j++){
      const x=k<4?k*50+54*rand():317+(k-4)*22+30*rand();
      tree(x,61+rand()*41,6+10*rand(),j%3?0:3);
    }
    yield;
  }
  for(let i=0;i<5;i++){
    for(let k=0;k<9;k++)tree(9+rand()*34,98+i*72+rand()*61,7+9*rand(),k%3?3:0);
    yield;
  }
  lawn('#dfc17d',-31.5,8.2,66,69);
  lawn('#efcf8d',-31,-49,64.2,57.2);
  lawn('#e7ce90',-48.6,-69,81.8,20);
  lawn('#b9bd80',-29,-46,59,30);
  lawn('#a7b47b',-47,-67,13,14);
  lawn('#d8ba81',-119,-44,33,18);
  // The two courtyard axes and the paths to the relocated pagodas.
  path(5,[-38,-76],[-38,65],[-23,89],[-3,105]);
  path(4,[-64,-66],[-64,52],[-38,52]);
  path(4,[-38,-29],[-64,-29],[-103,-36]);
  path(4,[-64,-4],[-113,-1.5]);
  path(4,[-64,18],[-93.2,15.9]);
  path(4,[-64,45],[-106,38]);
  path(6,[1.2,-52],[.51,-13.65],[1.1,0],[3.2,75.4]);
  path(5,[-26,-23],[26,-23]);
  path(4,[-31,10.56],[31,10.56]);
  path(4,[-38,52],[-24,52]);
  path(23,[3.2,82],[3.2,100],[9,126],[7,147]);
  for(const [a,b] of [
    [[-48,-69],[33,-69]],[[33,-69],[34.5,77]],[[-31,-48],[-31,77]],
    [[-31,-13.7],[33,-13.7]],[[-31,77],[-2,77]],[[8,77],[34.5,77]],
    [[-48,-69],[-48,-51]],[[-48,-51],[-32,-51]]
  ])wall(a,b);
  // A thin stream and a strip of mixed woodland beside the footpaths.
  const stream=points([[-55,-74],[-46,-45],[-50,-27],[-47,15],[-51,43],[-47,70],[-37,105]]);
  line('#376c69',6,...stream);
  line('#739fa6',4.6,...stream);
  for(const [u,v] of [[-64,-29],[-64,52]])path(4.5,[u,v],[-39,v]);
  for(let j=0;j<5;j++){
    for(let i=0;i<8;i++){
      const u=[-85,-59,-43,41,54][j]+(rand()-.5)*9;
      const v=-53+i*18;
      if(j<3 && (Math.abs(v+30)<8 || Math.abs(v-50)<6))continue;
      tree(...project(u,v),6+5*rand(),i%4===0?2:3);
    }
    yield;
  }
  function hall(u,v,w,h,bays,gate=false){
    const [x,y]=project(u,v);
    const d=w/2,a=y-h*.68;
    oval('#64462c61',x+h*.23,y+1.2,d+1,h*.19);
    block('#bfb096',x-d,y-3,w,5);
    block('#fcdeaa',x-d,y-3,w,1);
    block('#98442c',x-d+1,a,w-2,y-a-3);
    block('#2c665c',x-d,a+1,w,h*.175);
    for(let j=0;j<bays;j++){
      const left=x+(j-bays/2)*(w-3)/bays+2;
      const color=gate&&j===1?'#322727':j%2?'#594038':'#502724';
      block(color,left+1,a+h*.285,(w-3)/bays-2,h*.37-2);
      block('#ffc578',left,a+1,1,y-a-4);
    }
    polygon('#332c30',[x-d-4,a-3],[x+d+4,a-3],[x+d+2,a+2],[x-d-2,a+2]);
    polygon('#3d4047',[x-d-5,a-4],[x-d+3,y-h-2],[x+d-3,y-h-2],[x+d+5,a-4],
      [x+d-1,a],[x-d+1,a]);
    for(let i=-bays;i<=bays;i++){
      line('#737473',.88,[x+i*(d-3)/bays,y-h],[x+i*(d+2)/bays,a-1]);
    }
    line('#e6c5a0',1.5,[x-d+1,y-h-4],[x-d+5,y-h-2],[x+d-5,y-h-2],[x+d-1,y-h-4]);
    line('#e0a55b',1,[x-d-4,a-3],[x-d+3,a],[x+d-4,a],[x+d+4,a-3]);
    if(!gate)block('#fce2a9',x-3,a+1,6,2);
  }
  function wing(u,v,len){
    const foot=project(u,v+len/2),head=project(u,v-len/2);
    const [x,y]=foot;
    line('#6c432e',11,head,foot);
    line('#eab878',8,head,foot);
    for(let i=0;i<len;i+=4){
      const [a,b]=project(u,v+len/2-i);
      block('#6d3324',a-4,b-6,8,1.3);
    }
    const [l,t]=head;
    polygon('#444649',[l-8,t-9],[l+7,t-9],[x+7,y-6],[x-8,y-6]);
    line('#a39079',1.7,[l,t-11],[x,y-5]);
    line('#f6ce8f',1,[x-8,y-7],[x,y-12],[x+7,y-7]);
  }
  hall(-39,-60,19,13,3);
  hall(-39,-51,15,10,3,true);
  hall(1.2,-52,36,22,5);
  wing(-25,-32,30);wing(26,-32,31);
  for(const u of [-17,17])tree(...project(u,-30),7,3);
  hall(.51,-13.65,18,13,3,true);
  for(const u of [-19,18])hall(u,0,15,11,3);
  hall(1.1,0,44,25,5);
  wing(-26,30,26);wing(28.5,27,29);
  for(const [u,v,r,k] of [[-12,38,14,1],[13,35,18,2],[-16,57,10,0],[24,58,11,0],[-8,69,12,2],[14,67,14,1]]){
    tree(...project(u,v),r,k);
  }
  hall(3.2,75.4,26,17,3,true);
  yield;
  // Distinct roof counts for the objects in the western stone garden.
  function stone(u,v,count){
    const [x,y]=project(u,v);
    oval('#5d673888',x+3,y,8,3);
    block('#ece0bb',x-5,y-3,10,4);
    block('#72716b',x-4,y-7,8,5);
    block('#dbcaa2',x-4,y-7,5,5);
    for(let j=0;j<count;j++){
      const d=7-j*.52,b=y-6-j*4.6;
      block('#776954',x-d*.43,b-4,d*.86,4);
      block('#f4eccf',x-d*.43,b-4,d*.52,4);
      polygon('#514c46',[x-d,b-4],[x,b-7],[x+d,b-4],[x+d*.63,b-2],[x-d*.63,b-2]);
      line('#ebd8aa',1,[x-d,b-4],[x,b-7],[x+d,b-4]);
    }
    block('#e2d9bb',x-1.1,y-10-4.6*count,2.2,5);
  }
  for(const [u,v] of [[-119,-33],[-93,-48],[-77,-43],[-82,3],[-90,6],[-110,23],[-77,31],[-113,55]]){
    tree(...project(u,v),10,3);
  }
  stone(-103,-36,7);stone(-93.8,-21,0);
  hall(-113,-1.5,13,12,3,true);
  stone(-93,16,3);stone(-106,38,5);stone(-64,43,1);
  stone(-103,-63,3);
  for(let j=0;j<5;j++){
    for(let i=0;i<9;i++){
      const u=i%2===0?-19-18*rand():21+19*rand();
      tree(...project(u,84+11*j+8*rand()),9+8*rand(),(i+j)%4);
    }
    yield;
  }
  for(let i=0;i<3;i++){
    for(let j=0;j<12;j++)tree(18+rand()*108,362+rand()*174,10+17*rand(),(i+j)%4);
    yield;
  }
  for(const [u,v,r,k] of [[-3.9,88,12,2],[-35,101,12,3],[15,92,9,1],[2,126,12,3]]){
    tree(...project(u,v),r,k);
  }
  wall([-30,140],[2,140]);wall([12,140],[29,140]);
  yield;
  const title='고려박물관안내도';
  caption(g,title,51,15,37.7,30,'#3a2522',5.7);
  caption(g,title,49,12,37.7,30,snow,6.2);
  caption(g,title,49,12,37.7,30,red,4.4);
  const key=[
    [1,26,-25],[2,1,-52],[3,-39,-62],[4,-25,-25],
    [5,-64,43,'개국사'],[6,-106,38,'불일사'],[7,-93,16,'흥국사'],
    [8,-103,-36,'현화사'],[9,-94,-21,'현화사비'],[10,-103,-63,'탑동'],[11,-113,-1.5,'샘물터']
  ];
  polygon('#f9f3dbf2',[248,401],[396,401],[396,528],[248,528]);
  line('#865735',1.5,[249,528],[249,402],[396,402]);
  caption(g,'알아보기',291,410,17,13,red,1.73);
  for(const n of [1,2,3,4])caption(g,String(n),251+n*11,434,9,10,red,1.5);
  caption(g,'유물전시관',313,434,13.5,11,ink,1.3);
  for(const [n,u,v,s] of key){
    const [x,y]=project(u,v);
    const text=String(n);
    const cx=x+(n===1||n===4||n===9?-12:n===2||n===3?0:12);
    const cy=y-([8,2].includes(n)?35:n===3?26:10);
    oval(ink,cx+.6,cy+.9,8.1,8.1);
    oval(snow,cx,cy,8,8);
    caption(g,text,cx-(n<10?3.6:7),cy-4,7.3,8,red,1.39);
    if(!s)continue;
    const a=n<9?254:323,b=454+(n<9?n-5:n-9)*19.3;
    caption(g,text,a+(n<10?5:0),b+.5,8,10,red,1.38);
    caption(g,s,a+17,b,13.25,11.3,ink,1.32);
  }
  g.restore();
  // Use the spare strip to the right of the picture for limewash
  // and grain on the foundation. Keep a white gap for downsampling.
  for(const [x,y,w,h] of [render,granite]){
    const rough=h===111;
    const wash=g.createLinearGradient(0,y,0,y+h);
    wash.addColorStop(0,rough?'#fbfaf8':'#e3e0d8');
    wash.addColorStop(.18,'#fdfcfb');
    wash.addColorStop(.78,'#fbfaf7');
    wash.addColorStop(1,rough?'#c3c1bc':'#efedeb');
    block(wash,x-3,y-3,w+6,h+6);
    for(let j=0;j<5;j++){
      for(let i=0;i<116;i++){
        const a=x+w*rand(),b=y+h*rand();
        block(rough?'#5750443d':'#967d5f21',a,b,.35+rand()*.95,.54+rand()*.85);
      }
      yield;
    }
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
}

const light=0xeeeae2,stone=0xaeaba3,ash=0xc6c3bc,wood=0x633e2d,dark=0x422e25;
const slate=[0x525454,0x45484d,0x525357,0x414447,0x5a5c5a];

function plinth({box,face,front}){
  // Below the sill, the face of each side slopes into a recessed panel.
  // Continue both feet below the steeper of the two ground samples.
  const foot=-.18,top=.273,w=1.18,f=.338,r=.164;
  box(0,.17,-.087,2*w,.70,.502,stone,granite,.66);
  box(0,.396,.251,2*w,.246,.174,ash,granite);
  box(0,.537,0,2.368,.038,.684,ash);
  front(0,.049,r+.003,1.418,.441,0x848179,granite,.73);
  for(const s of [-1,1]){
    const a=[s*w,foot,f],b=[s*.72,foot,f],c=[s*.648,top,f],d=[s*w,top,f];
    const back=([x,y])=>[x,y,r];
    const quad=(p,q,h,k,col)=>s<0?face(p,q,h,k,col,granite,.66):face(q,p,k,h,col,granite,.66);
    quad(a,b,c,d,ash);
    quad(b,back(b),back(c),c,stone);
    quad(back(a),a,d,back(d),stone);
    quad(back(a),back(b),b,a,stone);
  }
  // Plastered jambs with a narrow stepped reveal on the front.
  box(0,1.701,-.031,2.074,2.29,.347,light,render,.93);
  box(0,1.704,.155,1.591,2.126,.038,0xb1aaa1);
  front(0,1.704,.178,1.548,2.064,0xffffff,paper);
  for(const s of [-1,1]){
    box(.916*s,1.679,.161,.242,2.244,.058,light,render);
    box(.799*s,1.704,.183,.019,2.156,.031,0xe4dfd4);
    box(.781*s,1.704,.178,.013,2.077,.018,0xf8f5ef);
    box(0,1.704+1.064*s,.174,1.602,.034,.041,0xe9e4dc);
    box(0,1.704+1.039*s,.179,1.573,.014,.018,light);
    box(.966*s,2.785,0,.086,.22,.643,wood);
    for(const f of [-1,1]){
      box(.966*s,2.738,.327*f,.078,.117,.012,dark);
      box(.966*s,2.784,.337*f,.074,.014,.013,wood);
    }
  }
  box(0,.594,.162,1.59,.074,.051,light);
  for(const s of [-1,1])box(0,2.832,.22*s,2.223,.112,.134,wood);
  box(0,2.899,0,2.364,.039,.922,light);
  for(let i=-5;i<=5;i++)box(i*.219,2.902,0,.047,.082,.999,wood);
  for(const s of [-1,1]){
    box(s*1.174,2.923,0,.06,.08,.958,wood);
    box(s*1.254,3.007,0,.087,.07,1.105,0x6d4936);
    for(let j=-2;j<=2;j++)box(s*1.238,2.948,j*.19,.252,.049,.052,dark);
  }
  box(0,2.96,0,2.65,.072,1.034,dark);
}

// The two eaves are mirrored. On the rear slope, rotate around the
// vertical axis so the normals on the tile faces still point outwards.
function slope({face},direction){
  const point=(x,y,z)=>[x*direction,y,z*direction];
  const rise=x=>.036*Math.pow(x/1.12,4);
  const bed=(x,z,h=0)=>point(x,2.994+.63*(.595-z)**2+rise(x)+h,z);
  const quad=(x1,x2,z1,z2,col,h1,h2)=>face(
    bed(x1,z1,h1),bed(x2,z1,h2),bed(x2,z2,h2),bed(x1,z2,h1),col);
  // Ten scooped pans between and beside the nine rounded end caps.
  for(let i=-5;i<5;i++){
    const start=i*.25;
    for(let j=0;j<4;j++){
      const z=.581-j*.139,d=z-.139;
      for(let k=0;k<4;k++){
        const h=t=>.034*((t-2)/2)**2+.008*(j%2);
        const a=start+k*.0625,b=a+.0625;
        quad(a,b,z,d,slate[(i+5+j*2)%5],h(k),h(k+1));
        // Exposed lip at the end of each course.
        face(bed(a,z,h(k)-.022),bed(b,z,h(k+1)-.022),bed(b,z,h(k+1)),bed(a,z,h(k)),slate[3]);
        if(j===0)face(bed(b,z,h(k+1)-.022),bed(a,z,h(k)-.022),
          bed(a,.483,h(k)-.021),bed(b,.483,h(k+1)-.021),dark);
      }
    }
  }
  return {point,rise,bed};
}

function covers({face},i,{bed,point,rise}){
  const x=i*.25;
  // Each cover narrows slightly as it runs under the next one.
  for(let j=0;j<3;j++){
    const z=.632-j*.196,t=z-.208;
    const at=(k,d,r)=>{
      const a=k*Math.PI/6;
      return bed(x-r*Math.cos(a),d,.029+r*Math.sin(a));
    };
    for(let k=0;k<6;k++){
      const a=at(k,z,.073),b=at(k+1,z,.073);
      face(a,b,at(k+1,t,.064),at(k,t,.064),slate[(j+8+i)%5]);
      if(j)face(at(k,z,.062),at(k+1,z,.062),b,a,slate[3]);
    }
  }
  // Concentric rolled rims pressed around the raised centre.
  const dot=(k,r,d)=>point(x+r*Math.cos(k*tau/14),3.024+rise(x)+r*Math.sin(k*tau/14),d);
  const rim=[[.071,.621],[.074,.638],[.063,.643],[.051,.635],[.043,.643]];
  for(let k=0;k<14;k++){
    for(let m=1;m<rim.length;m++){
      const a=rim[m-1],b=rim[m];
      face(dot(k,...a),dot(k+1,...a),dot(k+1,...b),dot(k,...b),slate[m]);
    }
    const h=k%2===0?.642:.649;
    const t=k%2===0?.649:.642;
    const a=dot(k,.025,h),b=dot(k+1,.025,t),c=dot(k,.043,.643),d=dot(k+1,.043,.643);
    face(c,d,a,null,slate[2]);
    face(d,b,a,null,slate[0]);
    face(a,b,dot(k,0,.655),null,slate[2]);
  }
}

function ridge({box,face}){
  // Stagger the seams in the three courses below the ridge cap.
  box(0,3.066,0,2.416,.174,.295,slate[3]);
  box(0,3.21,0,2.301,.12,.217,slate[1]);
  for(let j=0;j<3;j++){
    const w=2.23-.072*j,n=7+j%2,step=w/n;
    for(let i=0;i<n;i++){
      const x=(i-(n-1)/2)*step,y=3.236+.031*j+.033*x**4;
      box(x,y,0,step-.004,.033,.235-.008*j,slate[(i+j)%5]);
    }
  }
  // A swept profile along the spine, curving down to both corners.
  for(const s of [-1,1]){
    const at=(x,y,z)=>[s*x,y,s*z];
    for(const d of [-1,1]){
      const side=(z,h)=>at(1.252,h,d*z);
      const a=side(0,2.99),b=side(0,3.249),c=side(.542,3.048),e=side(.51,2.991);
      if(d>0)face(a,b,c,e,ash);else face(e,c,b,a,ash);
      const panel=(z,y)=>at(1.261,y,z*d);
      for(const [z,w,y,h] of [[0,.52,2.98,3.018],[0,.034,3.014,3.232],[.22,.241,3.014,3.124]]){
        const lo=panel(z,y),hi=panel(z,h),right=panel(w,h),base=panel(w,y);
        if(d>0)face(lo,hi,right,base,wood);else face(base,right,hi,lo,wood);
      }
      for(let j=0;j<4;j++){
        const start=j*.143,end=start+.15;
        const cornice=(z,x,h)=>at(1.045+z*.36+x,3.07+.532*(.62-z)**2+j*.005+h,d*z);
        const strip=(u,h,v,l,col)=>{
          const p=cornice(start,u,h),q=cornice(start,v,l);
          const r=cornice(end,v,l),t=cornice(end,u,h);
          if(d>0)face(t,r,q,p,col);else face(p,q,r,t,col);
        };
        strip(-.127,0,.142,0,slate[(j+3)%5]);
        strip(-.127,-.053,-.127,0,slate[1]);
        strip(.142,0,.142,-.054,slate[2]);
        strip(.142,-.054,-.127,-.053,slate[1]);
        // Curved hip above the square course and a lower projecting tile.
        const roll=k=>[.055-.079*Math.cos(k*Math.PI/6),.071*Math.sin(k*Math.PI/6)];
        for(let k=0;k<6;k++)strip(...roll(k),...roll(k+1),slate[(j+1)%5]);
        if(j===3){
          for(let k=0;k<6;k++){
            const a=cornice(end,...roll(k)),b=cornice(end,...roll(k+1)),c=cornice(end,.055,0);
            if(d>0)face(b,a,c,null,slate[1]);else face(a,b,c,null,slate[1]);
          }
        }
        if(j===3){
          const q=(u,h)=>cornice(end,u,h);
          const a=q(-.127,-.053),b=q(.142,-.054),c=q(.142,0),e=q(-.127,0);
          if(d>0)face(a,b,c,e,slate[3]);else face(e,c,b,a,slate[3]);
        }
      }
    }
  }
  for(let i=0;i<8;i++){
    const x=-1.11+i*.2775;
    const cap=(u,k)=>{
      const a=k*Math.PI/8;
      return [u,3.287+.04*u**4+.1*Math.sin(a),.121*Math.cos(a)];
    };
    for(let k=0;k<8;k++){
      const b=x+.274;
      face(cap(x,k),cap(b,k),cap(b,k+1),cap(x,k+1),slate[(i+1)%5]);
      face(cap(b,k),[b,3.273,0],cap(b,k+1),null,slate[2]);
      face(cap(x,k+1),[x,3.273,0],cap(x,k),null,slate[2]);
    }
  }
}

export function createScenery({T,scene,collider,sites:[site]}){
  let closed=false,mesh;
  const bounds=[footprint(site,1.184,-.342,.342,3.45)];
  function* build(){
    const kit=workshop(T,544,plain);
    kit.place(0,site.y,0,site.angle);
    plinth(kit);
    yield;
    for(const s of [-1,1]){
      const side=slope(kit,s);
      yield;
      for(let i=-4;i<=4;i++){
        covers(kit,i,side);
        yield;
      }
    }
    ridge(kit);
    yield;
    const map=yield* paint(T);
    const material=new T.MeshLambertMaterial({map,vertexColors:true});
    mesh=new T.Mesh(kit.finish(),material);
    mesh.name='KP Koryo Museum plan';
    mesh.position.set(site.x,0,site.z);
    mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const job=build();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* source-only clients */ }
  return {ready,dispose(){
    if(closed)return;
    closed=true;
    if(!mesh){job.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(mesh);
    mesh.geometry.dispose();
    mesh.material.map.dispose();
    mesh.material.dispose();
  }};
}
