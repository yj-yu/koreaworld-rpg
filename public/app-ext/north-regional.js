// Hand-painted details for the third group of northern landmarks.
export function paintHeritage(g,cell,lamps,art) {
  if(cell===15) {
    paintSariwonLower(g,lamps);
    if(!art)return true;
    if(lamps)g.globalAlpha=.45;
    g.drawImage(art,4,4,248,164);
    return true;
  }
  const draw=cell===7?paintArena:cell===8?paintNortheast:cell===9?paintKaeWalls:
    cell===11?paintMountainEast:cell===12?paintSariwon:cell===13?paintRelics:null;
  if(!draw)return false;
  draw(g,lamps);
  return true;
}

// Pyongyang's circular rink, the Indoor Stadium, and the circus.
function paintArena(g,lamps) {
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,w,h,a,c)=>{
    g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const line=(c,width,x,y,...pts)=>{
    g.beginPath();g.moveTo(x,y);
    for(let i=0;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    if(width){g.lineWidth=width;g.strokeStyle=c;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  };
  const bone='#ede7d7',pale='#fdf6e1',grey='#9c9b93',dark='#424649';
  let seed=483;
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  if(lamps){
    for(let i=0;i<8;i++)box(3+13*i,4,11,54,i===1||i===6?'#ffc666':'#cb7a38');
    box(114,4,53,53,'#3c342c');
    box(2,63,87,63,'#192726');
    line('#e8e3d4',0,94,125,132,67,137,65,142,67,180,125);
    line('#3b454e',0,99,124,133,71,141,71,175,124);
    for(let i=-2;i<=2;i++)box(137+i*10.4,73+Math.abs(i)*15,1.3,50-Math.abs(i)*15,'#bdcbd2');
    box(96,121,82,3,'#efe8dc');
    box(1,128,93,63,'#7b859c');
    for(let i=0;i<3;i++)box(1,128+21*i,93,1.8,'#bbc2d1');
    box(1,128,16,63,'#9da9c5');
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const x=107+20*i,y=137+21*j;
      dot(x,y,3.71,3.71,0,'#564535');dot(x,y,2.3,2.3,0,'#eab870');
    }
    for(let i=0;i<29;i++){
      const v=100+Math.round(i*5.2);
      box(212,226+i,13,1,'rgb('+v+','+v+','+Math.min(255,v+4)+')');
    }
    box(225,226,13,29,'#8c969f');
    box(239,226,16,13,'#ffdc9c');box(239,240,16,15,'#e0ecff');
    box(0,195,256,28,'#17120c');
    box(1,226,116,28,'#382f20');
    return;
  }
  // Eight deep panes divided by white muntins and transoms.
  box(0,0,110,62,'#535555');
  for(let i=0;i<8;i++){
    const x=3+i*13;
    box(x,4,12,52,['#495058','#5b605d','#39484f','#555957'][i%4]);
    box(x,4,11,12,'#71818b');
    line('#bcaf8e55',0,x,19,x+11,19,x+10,23,x+3,35,x,41);
    box(x,42,11,12,'#24343388');
    box(x-.8,3,1.9,55,pale);
    box(x,16,12,1.5,bone);
  }
  box(2,57,106,2,bone);box(2,3,106,1.7,bone);
  box(110,0,62,62,'#737777');box(112,3,58,56,'#eeeae2');
  for(let j=0;j<3;j++){
    const x=115+j*18;
    box(x,5,15,51,j===1?'#37434c':'#4d5960');box(x,5,15,8,'#273944');
    box(x,22,15,1.8,bone);box(x,42,15,1.7,bone);
    box(x,26,15,4,'#7c868738');box(x+2,5,.77,51,'#a8c1ca66');
  }
  // Recessed oak doors in pairs.
  box(172,0,84,62,'#5a372a');
  for(let i=0;i<4;i++){
    const x=174.2+20*i;
    box(x,3,18.6,55,'#85503f');
    for(const [y,h] of [[6,29],[37,18]]){
      box(x+2.7,y,13.6,h,'#4b2a20');box(x+3.7,y+1.6,12.4,h-2,'#ac7354');
      box(x+4.3,y+2,11,h-3.6,'#703f30');
      box(x+6.3,y+4,7.8,h-7,'#794836');
    }
    box(x+(i%2?.7:16.2),27,1.5,8.7,'#e5cd92');
  }
  // Tinted glass at Kwangbok Street. Offset reflections break the grid.
  box(0,62,92,65,'#365566');
  for(let i=0;i<6;i++){
    const x=1+i*15;
    box(x,63,14,62,['#446376','#3f6680','#48687b','#4f778a','#446578','#305567'][i]);
    const y=73+i*1.8;
    line('#253f4b',0,x,y+6,x+6,y+10,x+11,y+8,x+15,y+12,x+15,126,x,126);
    box(x+1.6,y+9,2.1,126-y-10,'#78938d55');
    box(x,62,.8,65,'#c3d7d9');
    for(let j=0;j<4;j++)box(x+3,y+14+4*j,2.7,1.52,'#80a49652');
  }
  for(let j=0;j<4;j++)box(2,64+j*15.1,88,.77,'#1b3944');
  // Arched triangular roof lights and their diagonal stone reveals.
  box(92,62,90,65,'#eee9da');
  line('#88877e',0,94,125,132,67,137,65,142,67,180,125);
  line('#35494e',0,99,124,133,71,141,71,175,124);
  for(let i=-2;i<=2;i++){
    const x=137+i*10.4;
    box(x,73+Math.abs(i)*15,.96,50-Math.abs(i)*15,'#c9d2c7');
  }
  for(let i=1;i<=3;i++)box(136-8.6*i,72+i*13,17.6*i,1.2,'#e3e5dc');
  box(95,121,84,3,pale);
  // Bronze medallion, stylised torch and facing branches.
  box(182,62,74,65,'#edebe4');
  for(const [r,c] of [[31,'#7d5a3e'],[28.6,'#b38656'],[27.8,'#efede6']])dot(219,94,r,r,0,c);
  for(const s of [-1,1]){
    line('#8c5c34',2.3,219,116,219+s*16,104,219+s*16,85);
    for(let i=0;i<5;i++){
      const x=219+s*(i<3?17:17-(i-2)*4),y=85+i*6;
      dot(x+s*2,y,2.3,5,s*.59,'#a36c48');dot(x-s*3,y+1,2.4,5,-s*.56,'#97623b');
    }
  }
  line('#906542',0,211,92,225,92,220,111,217,111);
  line('#905d3d',0,214,91,210,87,212,82,217,76,215,85,224,74,222,80,226,79,223,90);
  // White cast roof panels and small vent lids. Use a different joint
  // cadence across and up the slope so the cone reads well at street level.
  box(0,127,96,66,bone);
  for(let i=0;i<2;i++)for(let j=0;j<3;j++){
    const x=48*i,y=128+j*21.3;
    box(x,y,48,21.3,['#dcdcd9','#dadad6','#e6e5df','#dfded9'][Math.floor(next()*4)]);
    box(x,y,48,1.09,'#b7b6b1');box(x,y,.96,21,'#bdbdb6');box(x,y+1.13,48,.96,'#fdf8eb');
    if((i+j*2)%5===0){
      box(x+6,y+4,36,14,'#c6c6bf');box(x+8,y+4,33,1.1,'#a8aaa5');
      for(let k=1;k<5;k++)box(x+8,y+5+k*2.3,33,.89,'#e5e3d9');
    }
    for(let k=0;k<18;k++)box(x+44*next(),y+2+17*next(),2.9,1,'#6d695d13');
  }
  box(96,127,64,66,grey);
  for(let i=0;i<3;i++)for(let j=0;j<3;j++){
    const x=97+i*20.8,y=127.5+j*21.6;
    box(x,y,20,20.8,'#dbd6cb');box(x,y,20,1.1,bone);
    dot(x+10,y+10,3.2,3.2,0,dark);dot(x+10,y+10,2.19,2.19,0,pale);
  }
  // An original aerial performer in a swirl of ribbons on mirrored glass.
  box(160,127,96,66,'#2f4b54');
  for(let i=0;i<30;i++){
    const x=164+87*next(),y=131+58*next();
    const points=[];
    for(let j=0;j<=7;j++)points.push(x+Math.cos(.8*j+i)*3.8,y+Math.sin(.8*j+i)*3.6);
    line(i%3?'#526568':'#75817b',1.3,...points);
  }
  line('#d6b68a',1.6,201,132,219,135,226,145,222,160,210,168,193,169,185,176,188,185,209,187,227,181);
  dot(206,147,3.65,3.65,.1,'#e7d7b9');
  line('#efdec1',3,192,143,199,152,206,155,216,148,218,136);
  line('#ddc49e',4,205,151,209,160,204,168);
  line('#ecd8b7',2.9,189,157,201,163,205,168,213,175,231,170);
  for(let i=0;i<8;i++)box(162+i*12,128,.75,64,'#151e22a1');
  for(let i=0;i<5;i++)box(161,129+i*13,94,.75,'#151e2291');
  // A shortened plaque names the building. The actual inscription
  // includes personal names, so only its colour and proportions are kept.
  box(0,193,256,32,'#f6f4ec');
  const glyphs=[
    [[0,2,6,2],[0,8,6,8],[1,2,1,8],[5,2,5,8],[7,3,10,3],[7,6,10,6],[10,.5,10,10],[7,11,3,11,2,14,3,17,8,17,9,15,9,13,7,11]],
    [[2,2,0,4,0,6,2,8,5,8,6,6,6,4,5,2,2,2],[8,.5,8,10],[8,3,11,3],[8,7,11,7],[7,11,3,11,2,14,3,17,8,17,9,15,9,13,7,11]],
    [[1,3,4,3],[0,6,5,6],[2,6,2,10,0,15],[2,9,5,14],[5,8,7,8],[7,1,7,17],[10,0,10,18]],
    [[2,2,1,4,1,5,3,7,7,7,9,5,9,3,7,1,4,1,2,2],[0,9,11,9],[3,9,3,12],[7,9,7,12],[1,14,9,14,9,18]],
    [[0,2,5.5,2,5.5,8],[2,6,2,10],[0,10,7,10],[8.5,0,8.5,13],[8,6,11,6],[2,12,2,17,10,17]]
  ];
  for(let j=1;j>=0;j--){
    const c=j?'#645444':'#a1724c';
    for(let i=0;i<5;i++)for(const stroke of glyphs[i]){
      line(c,1.6,...stroke.map((v,k)=>v+(k%2?199+j*.83:73+i*25+j*.61)));
    }
    for(const s of [-1,1]){
      const a=s<0?4:193;
      box(a,206+j,58,1.45,c);
      box(a+(s<0?13:0),210+j,45,1,c);
    }
  }
  for(let i=0;i<4;i++){
    const x=i*27;
    box(x,225,27,31,['#28546a','#aa433f','#66445e','#26524c'][i]);
    for(let k=0;k<16;k++)dot(x+2+22*next(),227+25*next(),.83,.73,0,'#efd087');
    dot(x+13,234,2.8,2.8,0,pale);
    line('#f7e2bb',2,x+4,228,x+11,239,x+22,233);
    line('#f4b578',2.45,x+15,237,x+11,244,x+6,251);
    line(pale,1.66,x+11,244,x+23,247);
    box(x+4,252,19,1.45,pale);
  }
  box(108,225,130,31,'#83b2a3');
  for(let i=0;i<20;i++){
    box(109+i*6.38,225,1.9,31,'#548a82');box(111+i*6.38,225,1.13,31,'#d7e2c8');
  }
  box(108,251,130,2,'#4f8079');
  box(211,225,45,31,'#ffffff');box(238,225,18,31,'#fffbe0');
}

// Chilbo, Chongjin and Tumangang. Hand-drawn regional materials, cell 8.
function paintNortheast(g,lamps){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(c,t,...a)=>{
    g.beginPath();g.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
    g.strokeStyle=c;g.lineWidth=t;g.stroke();
  };
  const poly=(c,...a)=>{
    g.beginPath();g.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
    g.fillStyle=c;g.fill();
  };
  const text=(s,x,y,h,w,c,f='sans-serif')=>{
    g.font='bold '+h+'px '+f;g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y,w);
  };
  let state=1965;
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  box(0,0,256,256,lamps?'#000':'#ebe8db');
  if(!lamps){
    // Pale lattice doors, a floral beam and a weathered nameboard.
    box(0,0,62,92,'#eee9d7');
    box(6,6,50,78,'#394d4c');
    for(let i=0;i<2;i++){
      const x=9+24*i;
      box(x,10,20,67,'#38554f');
      for(let j=0;j<=4;j++)box(x+j*4.7,10,1,67,'#d3decd');
      for(let j=0;j<=12;j++)box(x,10+j*5.5,20,1,'#cad2bf');
      box(x,61,20,2,'#efe9d4');box(x,67,20,2,'#efe9d4');
      box(x+3,79,14,3,'#866b4d');
    }
    box(30,4,3,82,'#fff5d7');
    box(63,0,125,92,'#276858');
    for(const y of [4,10,26,32])box(63,y,125,1.6,y%4?'#eda958':'#a9d2b0');
    for(let i=0;i<5;i++){
      const x=75+25*i;
      poly('#a53927',x-12,18,x,6,x+12,18,x,30);
      poly('#e3854c',x-9,18,x,8,x+9,18,x,28);
      line('#f1d79a',1.4,x-8,18,x,10,x+8,18,x,26,x-8,18);
      poly('#427697',x-6,18,x,12,x+6,18,x,24);
      box(x-2,16,4,4,'#fcf7c6');
    }
    box(63,37,125,50,'#80321f');box(66,40,119,44,'#241b15');
    box(68,42,115,40,'#8b7640');box(69,43,113,38,'#29201b');
    // Written right-to-left, as on the historic hall.
    text('殿雄大',125,62,31,108,'#f4dfab','serif');
    box(190,0,66,92,'#406e60');
    for(let i=0;i<3;i++){
      const y=i*28+17;
      line('#d5a862',2,196,y+7,206,y-7,222,y+7,238,y-7,250,y+7);
      for(const x of [206,238]){
        poly('#85aea4',x-7,y+4,x,y-9,x+7,y+4,x,y+9);
        poly('#ce664a',x-4,y+3,x,y-4,x+4,y+3,x,y+6);
      }
    }
    box(0,92,256,38,'#e3ded1');
    for(let i=0;i<600;i++)box(3+rand()*248,93+rand()*35,1,1,'#40332922');
    text('함경북도도서관',129,112,29,225,'#c3b5a6');
    box(0,131,159,42,'#292e38');
    box(160,131,96,42,'#dfdfda');
    for(let i=0;i<390;i++)box(161+rand()*91,132+rand()*38,1.6,1.1,i%3?'#fefaf3':'#37353838');
    // Original sky, hills and trees reflected in the station curtain wall.
    box(0,174,256,82,'#80a8bf');
    for(let i=0;i<12;i++)box(0,174+i*6,256,6,'rgba(203,222,234,'+(.46-i*.024)+')');
    for(const k of [0,1]){
      const shape=[0,255];
      for(let i=0;i<=64;i++)shape.push(i*4,218+k*18+8*Math.sin(i*.26+k)+7*rand());
      poly(k?'#354e5a':'#63828c',...shape,256,255);
    }
    for(let i=0;i<57;i++){
      const x=rand()*256,y=219+rand()*27;
      poly('#2e4954',x-6,253,x,y,x+6,253);
      line('#354a52',1.3,x,251,x,y-3,x+4,y+7);
    }
    for(let i=0;i<=16;i++)box(i*16,174,1,82,'#23394788');
    for(let i=0;i<=5;i++)box(0,174+i*16,256,1,'#23394777');
    for(let i=0;i<16;i++)if(i%3===1)box(i*16+1,174,15,80,'#e2edf120');
  }
  text('함경북도도서관',127,110,29,225,lamps?'#4c3111':'#705334');
  text('두만강역',79,153,33,139,lamps?'#d34820':'#ed4832');
}

// Lichen, worn granite and carved relief on the tomb stones.
function paintKaeWalls(g,lamps){
  if(lamps)return;
  let state=769;
  const random=()=>((state=state*16807%2147483647)/2147483647);
  const put=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const seam=(x,y,p,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x+p[0],y+p[1]);
    for(let j=2;j<p.length;j+=2)g.lineTo(x+p[j],y+p[j+1]);
    g.stroke();
  };
  const dim='#918f87',deep='#686962',light='#fcfbf3',sky='#e2e1d8';
  function carve(x,y,p,w=1.4){
    seam(x-.5,y-1,p,w+.3,light);
    seam(x,y,p,w,dim);
  }
  g.lineJoin='round';g.lineCap='round';
  put(0,0,256,256,'#d9d8ce');
  function marks(x,z,w,h,n,colors,r){
    for(let i=0;i<n;i++){
      const t=r*(.24+random()*.76);
      dot(x+r+(w-2*r)*random(),z+r+(h-2*r)*random(),t,colors[Math.floor(random()*colors.length)]);
    }
  }
  marks(1,1,254,254,490,[sky,'#ccccc4','#d1d0c7','#e1ded4'],5);
  marks(1,1,254,254,1470,[light,sky,'#adaca2','#bfbeae','#eeede4'],1);
  for(let i=0;i<34;i++){
    const x=8+random()*110,y=7+random()*64;
    for(let j=0;j<6;j++)dot(x+random()*9-4.5,y+random()*8-4,random()*2+.4,['#bbbba0','#a5a898','#999b83','#c3c5ae'][j%4]);
  }
  marks(1,1,126,78,540,[light,'#a9a9a5','#8d9087','#e9e9db',sky],1.1);
  for(let i=0;i<21;i++){
    const x=12+random()*101;
    seam(x,5+random()*65,[0,0,3,1,4,-.5,7,.6],.5,'#b4b6ac');
  }
  put(129,1,126,118,'#dadaaa');
  marks(129,1,126,118,285,['#cacfac','#e3dfb7','#b6bb99','#e4d695','#bed09c'],8);
  for(let i=0;i<1120;i++){
    const x=131+random()*120,y=6+random()*111;
    seam(x,y,[0,0,.6-random()*1.9,-1.4-random()*3],1.1,['#f5e0a0','#bdcd91','#c1bf88','#9aa580','#e4e9b0'][i%5]);
  }
  // Officials in headdress, with hands and tablet close to the chest.
  for(let n=0;n<2;n++){
    const x=22+n*42;
    for(const a of [-1,1]){
      const s=(p,w=1.35)=>carve(x,84,p.map((q,i)=>i%2?q:q*a),w);
      s([1,9,5,7,11,7,14,9],2);
      s([2,13,7,11,12,12],1.7);
      s([4,14,6,15,8,14],1.3);
      s([2,11,2,16,4,19,1,20],1.5);
      s([0,22,6,21,10,23,14,26]);
      s([2,26,7,28,13,26,14,22,13,17]);
      if(n)s([1,24,5,28,8,30],1);
    }
    carve(x,84,[-4,24,4,24]);
    if(!n)for(let j=-2;j<=2;j++)carve(x,84,[4*j,30,3*j,34],1);
    if(n)carve(x,84,[-16,5,-7,3,0,6,7,3,16,5],2);
  }
  for(const s of [-1,1]){
    const p=(a,w=1.3)=>carve(105,82,a.map((q,i)=>i%2?q:q*s),w);
    p([6,2,15,9,17,20,6,28,0,26],2);
    p([20,9,14,15,7,17,1,15]);
    p([0,19,5,21,9,19,10,17]);
    p([2,24,6,23,10,21]);
    p([17,21,7,32,0,35],1.7);
  }
  for(let i=0;i<4;i++)carve(104+i*.9,84,[0,0,-.25,14],.95);
  for(let i=-4;i<=4;i++)carve(26,125,[i*3.4,2,i*3.7+(i%2),16,i*4.9,36],1);
  carve(26,126,[-21,27,-9,33,0,34,8,33,21,27],1.5);
  carve(26,126,[-22,31,-10,36,0,38,8,37,22,31],1.6);
  // Paired crest and inverted lotus on the lantern.
  for(let i=0;i<4;i++){
    const x=64+i*17;
    carve(x,127,[-8,1,-6,9,0,16,6,9,8,1],1.5);
    carve(x,129,[0,0,1,5,0,9]);
    carve(x,149,[-8,15,-5,7,0,1,5,7,8,15],1.7);
    carve(x,149,[-4,14,-3,10,0,8,3,11,1,12]);
  }
  // Animal muzzles, eyes and the curled horns of the sheep.
  for(let i=0;i<2;i++){
    const x=149+i*43;
    for(const a of [-1,1]){
      const s=(p,w=1.35)=>carve(x,124,p.map((q,j)=>j%2?q:q*a),w);
      s([1,12,6,9,10,10,5,14,2,13],2.1);
      dot(x+a*5,135.6,1.24,deep);
      s([0,20,6,20,2,22,0,23],2);
      s([0,23,5,26,10,25,13,22],1.5);
      if(!i){
        s([15,15,7,17,15,19],2.5);
        s([9,32,4,34,0,33]);
        s([6,3,0,4,0,8,6,7],1.6);
        s([15,27,7,30,0,29],1.9);
      } else s([10,7,16,5,19,10,17,15,11,16,11,11,14,10,14,13],2);
    }
  }
  // One weathered relief per screen panel. Direction is set by the model.
  for(let i=0;i<12;i++){
    const x=23+i%6*42,y=173+Math.floor(i/6)*41;
    for(const a of [-1,1]){
      const s=(p,w=1.2)=>carve(x,y,p.map((q,j)=>j%2?q:q*a),w);
      s([1,36,13,36,16,34,18,29,18,9,14,4,4,3],.85);
      s([6,15,11,19,13,25,8,28,10,33,2,33]);
      s([1,26,6,24,8,21],1.45);
      s([6,16,2,19,0,21]);
      s([4,27,5,31],1);
      s([0,16,5,14,6,9,3,7,0,7]);
      s([1,11,4,10],1.25);
      s([0,14,2,13]);
      const ear=[
        [4,8,7,8,8,5,5,5,4,7],[4,8,7,9,9,7,8,4],[2,9,4,7,8,6,7,9],
        [3,8,5,4,6,3,6,8],[4,8,6,3,9,6,11,5],[3,7,6,9,5,11],
        [2,8,4,5,5,9,8,7],[4,8,8,6,10,10,7,12],[4,9,7,8,8,10,5,12],
        [0,7,2,4,4,5,5,8],[5,8,9,11,8,6,5,7],[3,8,7,6,7,10,5,10]
      ][i];
      s(ear);
      if(i===2||i===4)s([8,12,4,12,6,13]);
    }
    carve(x,y,[-1,15,-1,23],1.4);
    carve(x,y,[-4,19,-2,22,3,24]);
  }
  marks(1,81,125,170,240,['#eae7d7','#adac98'],.81);
  marks(129,122,125,129,200,['#e8e6df','#aaaa99'],.76);
}

// Cell 11. Roof, bracket and altar strips align with templeCraft.
function paintMountainEast(g,lamps) {
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const line=(a,b,x,y,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke();
  };
  const bark='#54291c',cream='#f6e195',gold='#d5a051',teal='#19674c',blue='#2e4264';
  const red='#a2342a',pink='#e16447',ivory='#fcf2dc',black='#25191a';
  let state=74741;
  const rand=()=>((state=Math.imul(1664525,state)+1013904223>>>0)/4294967296);
  rect(0,0,256,256,bark);
  function flower(x,y,r,t) {
    const n=8;
    for(let i=0;i<n;i++) {
      const a=2*Math.PI*i/n+t;
      const u=x+.71*r*Math.cos(a),v=y+.71*r*Math.sin(a);
      dot(u,v,r*.31,cream);dot(u,v,r*.219,i%2?pink:red);
    }
    dot(x,y,.51*r,gold);dot(x,y,.39*r,blue);dot(x,y,.249*r,teal);dot(x,y,.164*r,ivory);
  }
  // Inpung's central painted tie. A curling dragon flanked by two lotus disks.
  rect(3,3,111,31,teal);rect(4,5,108,27,'#c6434f');rect(6,7,104,23,blue);
  rect(23,7,70,23,'#644339');
  for(let j=0;j<50;j++){
    const x=34+j*1.008,y=18.4+4.6*Math.sin((j+5)*.194);
    dot(x,y,3.6,cream);dot(x,y,2.9,j%3?teal:'#ce4739');
    dot(x,y+1.05,.868,'#97cfa6');
    if(j%9===5)line(x,y,x+4,y+6.7,1.1,'#dfa569');
  }
  dot(35,17,6,'#cb7732');dot(33,17,4.6,'#d4bb8b');dot(30,19,2.48,'#faf4ea');
  dot(32,15,1.4,black);line(33,14,42,10,1.5,cream);line(31,20,28,26,1.35,cream);
  for(const x of [15,101])flower(x,18.4,10.96,.387);
  rect(3,38,53,54,teal);
  for(let i=0;i<5;i++){
    const q=2+i*2.1;
    rect(3+q,38+q,53-2*q,54-2*q,[gold,red,pink,blue,'#5f7750'][i]);
  }
  flower(29.5,65,15,.23);
  for(let i=0;i<4;i++)flower(29.5+17*Math.cos(i*Math.PI*.5),65+17*Math.sin(i*Math.PI*.5),5.637,i);
  // Weathered cedar floorboards.
  rect(3,95,53,37,'#bb8461');
  for(let i=0;i<65;i++){
    const x=3+rand()*47,y=96+rand()*34;
    line(x,y,Math.min(x+19*rand(),56),y+.5*rand(),.74,rand()<.43?'#93694e':'#d8a985');
  }
  // Blue-green sutra lattice of the restored main hall, with carved base.
  rect(60,38,54,94,red);rect(62,40,50,90,gold);
  rect(64,42,46,86,'#812e28');rect(66,45,42,62,'#92b6b1');
  for(let i=0;i<5;i++)for(let j=0;j<7;j++){
    const x=66+i*8.4,y=45+8.69*j;
    line(x,y,x+8.4,y+8.7,1.59,'#2a535b');line(x+8.4,y,x,y+8.7,1.59,'#2a535b');
    dot(x+4.2,y+4.35,1.47,i%2?gold:'#ededc5');
  }
  rect(66,111,42,15,teal);rect(68,113,38,11,'#3e4662');
  for(const x of [76,87,98])flower(x,118.4,5.5,.19);
  // Stepped, polychrome beam ends and hanging lotus blocks.
  rect(118,2,136,36,'#7b2830');
  rect(120,4,131,32,gold);rect(120,5,131,30,'#1f7656');
  rect(120,9,131,22,teal);
  for(let i=0;i<4;i++){
    const x=137+32*i;
    for(const s of [-1,1]){
      const u=x+s*11;
      dot(u,11,5.3,'#812735');dot(u,11,4.2,cream);dot(u,11,2.8,pink);
      dot(u,29,5.3,'#812735');dot(u,29,4.2,cream);dot(u,29,2.8,pink);
    }
    dot(x,20,13.8,'#3e4662');flower(x,20,11.38,.3*i);
  }
  rect(118,39,136,25,teal);
  for(let j=0;j<8;j++){
    const x=129+16*j;
    rect(x-7.25,40,14.5,22,red);rect(x-6.5,41,13,20,blue);
    dot(x,51,7.73,teal);flower(x,51,6.743,.39*j);
  }
  rect(118,66,50,66,'#40362d');
  for(let j=0;j<5;j++){
    const y=67+12.6*j,w=46-5*j;
    rect(143-w*.5,y,w,11.653,gold);rect(144-w*.5,y+1,w-2,9.54,j%2?teal:red);
    rect(146-w*.5,y+3,w-6,5.6,blue);
    flower(143,y+5.6,5.537,.11*j);
  }
  // Pale yellow gate panels and flaked stone.
  rect(170,65,82,69,'#d6c8ac');
  for(let i=0;i<420;i++){
    const x=172+rand()*75,y=67+rand()*63;
    line(x,y,x+rand()*3.55,y+rand()*2.41,.25+.88*rand(),i%2?'#fff1d7':'#ac9d85');
  }
  for(let i=0;i<8;i++){
    const x=179+i*8;
    line(x,83,x+4,89,.88,'#a89d88');line(x+4,89,x+7,95+rand()*17,.79,'#bca78d');
  }
  // The four-character pavilion board reads down the right column first.
  const words=['門持護','殿雄大','殿眞應','堂劍尋','樓風仁','樓邊鎭','亭美望','망미정'];
  g.textAlign='center';g.textBaseline='middle';g.font='bold 21px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';
  words.forEach((s,i)=>{
    const x=4+(i%2)*87,y=138+29*Math.floor(i/2);
    rect(x-1,y-1,84,29,gold);rect(x,y,82,27,i===0?ivory:i===7?'#c9bea0':'#241e20');
    g.fillStyle=i===0?black:i===7?'#753028':ivory;
    for(let j=0;j<3;j++)g.fillText(s[j],x+16+25*j,y+13.66,23);
  });
  rect(179,137,74,67,gold);rect(181,139,70,63,'#49261e');
  g.font='bold 27px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';g.fillStyle='#f3e7cb';
  for(let j=0;j<4;j++)g.fillText('東雪樓城'[j],200+32*(j%2),154+30*Math.floor(j/2),29);
  rect(179,207,74,46,'#d3a755');
  for(let i=0;i<8;i++){
    const x=181+8.86*i;
    rect(x,208,8.74,44,i%2?'#d5a75b':'#cf9e56');
    line(x,208,x,252,.75,'#aa7639');
  }
}

// Sariwon. Drawn roof brackets, pier decoration, a landscape guide
// and the small gilded emblem on the provincial theatre.
function paintSariwon(g,lamps) {
  if(lamps)return;
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const disk=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();};
  const path=(v,c,w)=>{
    g.beginPath();g.moveTo(v[0],v[1]);
    for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  };
  const text=(s,x,y,w,h,c)=>{
    g.font='bold '+h+'px "Noto Serif CJK KR",serif';
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y,w);
  };
  fill(3,3,100,39,'#925732');fill(6,6,94,33,'#efdaab');
  text('樓岩景',53,23,87,30,'#2d2020');
  fill(107,3,42,80,'#e1d9c9');
  for(const [y,c] of [[24,'先'],[61,'軍']])text(c,128,y,33,31,'#95302c');
  fill(155,3,98,90,'#e8e1cc');
  // Four curved petals and an upright stem on the central relief.
  for(const s of [-1,1]){
    g.save();g.translate(203,49);g.scale(s,1);
    for(const z of [-1,1]){
      g.save();g.scale(1,z);
      path([0,0,13,-10,23,-10,27,-3,25,6,14,14,8,16,1,9],'#883726');
      path([5,2,15,-6,22,-5,21,3,13,10,6,10],'#bf8049');
      path([7,4,15,1,19,2,12,7],'#ebc882');g.restore();
    }
    g.restore();
  }
  path([200,40,199,22,204,10,209,20,206,34,205,76,202,81,200,66],'#883021');
  disk(204,49,6,'#d49651');disk(204,49,3,'#88462b');
  function flower(x,y,r) {
    for(let j=0;j<8;j++){
      const a=Math.PI*j/4,u=x+.62*r*Math.cos(a),v=y+.62*r*Math.sin(a);
      disk(u,v,.43*r,'#e3b765');disk(u,v,.294*r,'#ab4331');
    }
    disk(x,y,r*.441,'#354366');disk(x,y,r*.321,'#edcb8e');disk(x,y,r*.136,'#924126');
  }
  fill(3,48,100,30,'#314d4c');
  fill(3,53,100,20,'#428172');
  for(const s of [-1,1]) {
    g.save();g.translate(53,63);g.scale(s,1);
    for(let i=0;i<6;i++){
      const x=10+i*3.02;
      path([x,-11,x+7,0,x,11],['#da9e5f','#b34f33','#2b5266','#deb671','#782c22','#325251'][i],3.2);
    }
    flower(38,0,11);
    g.restore();
  }
  flower(53,63,9);
  for(const y of [49,75])fill(3,y,100,1.54,'#e3c08a');
  fill(3,85,146,31,'#2b4947');
  fill(3,121,146,25,'#663a32');
  fill(3,222,146,31,'#6b6963');
  for(let j=0;j<9;j++) {
    const x=4+j*16;
    fill(x+1,85,13,31,'#bcb9ac');fill(x+3,85,8,31,'#fbf0d3');
    fill(x+1,109,13,7,'#2d6b64');fill(x+1,112,13,2,'#d62519');
    disk(x+8,130,7.756,'#6a665e');disk(x+8,130,5.71,'#ddc594');disk(x+8,130,3.27,'#40525a');
    flower(x+8,141,3.22);
    fill(x+1,222,11,31,'#b3b2ac');fill(x+2,222,6,31,'#e4dfd0');fill(x+1,248,11,4,'#969181');
  }
  fill(3,150,146,42,'#612f22');
  for(let i=0;i<6;i++){
    fill(3,151+i*6.5,146,5.94,['#8d4631','#985239','#a25b3e'][i%3]);
    fill(4,152+i*6.5,144,.71,'#b97553');
    fill(14+i*7.9,155+i*6.5,67,.81,'#793d29');
  }
  fill(3,195,146,23,'#93462e');
  path([9,205,20,200,132,200,144,205,132,211,20,211],'#192927');
  path([15,205,23,202,128,202,140,205,128,209,23,209],'#39836a');
  // Hand-drawn site diagram beside the entrance to Folk Street.
  fill(155,98,98,65,'#7aa59e');
  path([156,121,169,109,179,114,189,106,195,109,204,102,212,114,222,111,238,120,252,113,252,162,156,162],'#416744');
  path([156,133,178,124,199,128,221,120,237,124,252,120,252,162,156,162],'#799451');
  path([156,137,192,137,204,143,215,135,242,128,252,134,252,153,211,154,176,148,156,153],'#53838f');
  path([159,134,204,134,205,154,205,134,248,126],'#eed8ba',3.5);
  for(let j=0;j<8;j++){
    const x=162+j*11.73,y=130-j*.55;
    fill(x,y-5,8,5,'#d0bb93');path([x-1,y-5,x+3,y-8,x+9,y-5],'#8f4229');
  }
  text('민속거리',227,106,40,8,'#ffe8a2');
  fill(155,167,98,43,'#c5b397');
  for(let j=0;j<13;j++) {
    const y=172+2.686*j;
    path([161,y,176,y,183,y+1.23,247,y],'#8b805c',.711);
  }
  fill(155,215,98,39,'#255645');
  fill(155,221,98,25,'#b07d47');
  for(let j=0;j<5;j++)flower(165+j*19.21,234,9.67);
}

// Inscriptions, stone grain, dancheong and latticework for the west coast.
// Worn strokes below the titles only suggest the texture of the inscriptions.
function paintRelics(g,lamps) {
  if(lamps)return;
  let seed=7982;
  const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,c,w)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  // Each pair is a point on a 16 by 16 grid.
  const glyph=(x,y,s,c,w,paths)=>{
    for(const path of paths.split(' ')){
      const p=Array.from(path,q=>s*parseInt(q,16));
      for(let i=2;i<p.length;i+=2)line(x+p[i-2],y+p[i-1],x+p[i],y+p[i+1],c,w);
    }
  };
  const flecks=(x,y,w,h,n,a,b)=>{
    for(let i=0;i<n;i++)box(x+rand()*w,y+rand()*h,.45+rand(),.53+rand(),rand()>.6?a:b);
  };
  box(0,0,86,256,'#d9d4c9');
  box(86,0,91,256,'#403d38');
  box(177,0,79,256,'#eee9de');
  // Incised vertical title, 大佛頂陀羅尼幢.
  const title=[
    '15d5 7075591d 7599dd',
    '412508 252e 52d2d65649d9dccc 80896d4e b0be',
    '0262 323b1b 61e1 a194 7b74d4db7b 76d6 78d8 8b5e bbde',
    '1e115135585a3b 6563e3e5 90a2 858c9ddd eb87 d687',
    '1411d1d414 5154 9194 3508472a59 3a3e 1b0d 5b6d 8569 777e a5b7 77e7 79d9 7bdb 7ded a7ad',
    '0d2921d1d525 666c7dddec 6ad7',
    '1a13535a4a 303e 90a2 62e2 7285 c2b5 55e5 7a76d6da7a 78d8 a6ad 6beb 5ded',
  ];
  for(let j=0;j<title.length;j++){
    glyph(14.4,24.5+22*j,1.14,'#f8f4e8c9',1.22,title[j]);
    glyph(14,24+22*j,1.14,'#5d564eae',1.17,title[j]);
  }
  for(let k=0;k<2;k++)for(let i=0;i<5;i++)for(let j=0;j<33;j++){
    const x=6+42*k+7*i,y=8+7.3*j;
    if(!k&&j<24&&i>0&&i<4)continue;
    for(let l=0;l<3;l++){
      const u=x+3*rand(),v=y+5*rand();
      line(u,v,u+.45+rand()*2.16,v-1.8+3.6*rand(),'#5a564a5e',.66);
    }
  }
  flecks(1,2,82,249,1347,'#fff8eb7d','#675c493d');
  // Three seal forms across the head of the academy stele.
  const seals=[
    '03e3 31c1c535 27d7 7077 3d39c9cd3d 3bcb',
    '71111777 13636515 4143 4547 81d1c587 8295d7 3c38b8bc3c 3aba 5c2e 9cce',
    '3014531767 373e 191d 595d 71d1d6b6 a1a477 7d78d8dd7d'
  ];
  for(let j=0;j<3;j++)glyph(94+27*j,12,1.44,'#b09558',1.49,seals[j]);
  for(let i=0;i<10;i++)for(let j=0;j<30;j++){
    const x=91.5+8.28*i,y=41+j*6.53;
    for(let l=0;l<4;l++)
      box(x+rand()*3,y+4*rand(),.52+1.89*rand(),.57+rand(),rand()>.54?'#d3bc8457':'#0c0b0aa9');
  }
  flecks(87,5,87,242,809,'#ded7bb40','#1a141358');
  // The visible red heading reads 소현서원 묘정비.
  box(178,2,76,52,'#e4e8e4');
  const caption=[
    '1845525598 585c 0cac',
    '1262 2040 1524546565572715 818a 6484 6787 292c9c',
    '1a446a 818d 6686',
    '13215163552513 0777 474a 919a 6999 292cac',
    '1712929717 373c 777c 0cac',
    '1161 313317 3367 9097 6494 2a38788a7c3c2a',
    '121a6a62 1666 919d'
  ];
  for(let i=0;i<7;i++)glyph(186+i*8.26+(i>3?3:0),10,.685,'#833326',.78,caption[i]);
  for(let j=0;j<6;j++)for(let i=0;i<23;i++)
    box(186+i*2.55,24+j*3.43,1+rand(),1.25,'#6d5b4ba8');
  box(178,54,76,26,'#30584a');
  for(const y of [57,74]){
    box(178,y,76,1.4,'#c2a464');
    box(178,y+1.64,76,.82,'#9c3122');
  }
  for(let j=0;j<4;j++){
    const x=189+18*j;
    for(const [r,c] of [[8,'#66a28b'],[5,'#963622'],[2,'#efc072']]){
      for(const side of [-1,1]){
        line(x+side*r,66,x,66-r*.7,c,1.84);
        line(x+side*r,66,x,66+r*.7,c,1.84);
      }
    }
  }
  box(178,79,77,76,'#e4e1d9');
  flecks(179,80,74,73,641,'#fdfaf2ac','#6a615f55');
  box(178,155,77,99,'#ab9f7a');
  for(let j=0;j<23;j++)box(179,157+j*4,75,1,'#27372c');
  for(let i=0;i<18;i++)box(180+i*4,156,1.32,95,'#304535');
  for(let j=0;j<3;j++)box(180,157+j*45,72,2.03,'#1d3226');
}

// Lower strip of the shared regional cell. Every mark is drawn on the canvas.
function paintSariwonLower(g,lamps) {
  if(lamps)return;
  g.save();
  g.beginPath();g.rect(4,176,248,74);g.clip();
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const stroke=(a,b,x,y,c,w=1)=>{
    g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const poly=(p,c)=>{
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
    g.closePath();g.fillStyle=c;g.fill();
  };
  const disc=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  fill(4,176,248,74,'#d1bf94');
  for(const [x,w,t] of [[4,69,'막걸리집'],[75,55,'지짐집'],[132,56,'찰떡집']]) {
    fill(x,176,w,24,'#6a3826');fill(x+1,177,w-2,22,'#ca9a60');fill(x+2,178,w-4,20,'#3e2b1e');
    g.fillStyle='#fce9b6';g.font='bold 16px "Noto Serif CJK KR","Noto Sans CJK KR",serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(t,x+w/2,187,w-7);
  }
  fill(190,176,62,24,'#edd7a6');
  for(let i=0;i<12;i++){
    const x=190+5.5*i;
    stroke(x,176,x,200,'#865531',1.2);
    for(const y of [181,193]){
      stroke(x,y,x+5.5,y+5.5,'#875b3b');
      stroke(x+5.5,y,x,y+5.5,'#875b3b');
    }
  }
  for(const y of [178,181,186,193,198])stroke(190,y,252,y,'#72401e');
  // Landscape, peninsula, an animal motif and a timber gate. The paintings
  // are original miniatures in the colours of the long display wall.
  for(const x of [4,55,106,157]) {
    fill(x,202,49,48,'#895137');fill(x+1,203,47,46,'#e5cd98');fill(x+3,205,43,42,'#f3e6bb');
    stroke(x+5,208,x+43,208,'#945530',1.8);
  }
  fill(8,211,41,33,'#adc1c0');
  disc(37,217,4.2,'#d17c43');
  poly([8,225,19,213,23,220,27,218,32,226,41,220,49,228,49,237,8,237],'#82947c');
  poly([8,230,15,228,23,234,41,226,49,230,49,243,8,243],'#486d59');
  poly([8,239,28,235,32,232,27,229,36,231,31,236,49,239,49,244,8,244],'#d9e0c4');
  fill(59,211,41,33,'#95b8b6');
  poly([59,211,96,211,85,218,85,225,92,232,87,239,80,240,78,234,74,229,70,227,73,222,59,223],'#da9767');
  for(const [x,y] of [[69,216],[75,220],[79,225],[81,231],[86,237],[81,241]]){
    disc(x,y,1.1,'#8c3929');stroke(x+2,y,x+6,y,'#845832',.72);
  }
  fill(111,211,39,33,'#bca57a');
  poly([114,232,120,224,135,224,139,219,142,222,147,221,146,226,140,230,136,239,133,233,124,232,119,240,119,233],'#f3d797');
  for(let i=0;i<4;i++)stroke(123+i*4,224,125+i*4,228,'#6e4b32',1.2);
  stroke(117,232,114,224,'#855129',2);stroke(114,224,118,218,'#8e5b2e',1.8);disc(141,224,.91,'#372d23');
  fill(161,211,41,33,'#c4d1c0');
  fill(166,233,31,8,'#96816c');fill(179,235,6,6,'#4c3930');
  for(let x=169;x<=195;x+=6)fill(x,224,1.8,9,'#a64630');
  for(const s of [0,5])poly([163+s,220-s,171+s,221-s,176,217-s,187,217-s,192-s,221-s,200-s,220-s,193,225-s,170,225-s],'#36534c');
  fill(208,202,44,48,'#aea99a');
  // Unreadable inscription detail, with the chipped side kept lighter.
  for(let i=0;i<8;i++)for(let j=0;j<9;j++) {
    const x=210+5*i,y=205+4.8*j,k=(i+3*j)%5;
    if(k!==2)fill(x,y,2.4,.85,'#544d40');
    if(k!==3)fill(x+.63,y-.6,.8,3.04,'#615846');
    if(k!==4)fill(x-.31,y+1.48,2.84,.73,'#534d44');
  }
  g.restore();
}
