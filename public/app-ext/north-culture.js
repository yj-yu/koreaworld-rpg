// Reuse these 256 px cells across the second group of landmark packs.
// A panel in a railway station uses the same original drawing as the capital.
export function paintHeritage(g,cell,lamps,art) {
  if(cell===15 && art) {
    if(lamps)g.globalAlpha=.45;
    g.drawImage(art,4,4,248,164);
    return true;
  }
  const draw=cell===7?paintPalaces:cell===8?paintPaektu:cell===9?paintKaeCity:cell===10?paintKaeBlocks:
    cell===11?paintUphill:cell===12?paintAmrok:cell===13?paintMurals:cell===14?paintMetro:null;
  if(!draw)return false;
  draw(g,lamps);
  return true;
}

// One city cell for the riverside halls and the two palaces. Signs, murals,
// the pair of framed paintings and reliefs are drawn here at atlas scale.
function paintPalaces(g,lamps) {
  const bar=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const oval=(x,y,w,h,c,a=0)=>{
    g.beginPath(); g.ellipse(x,y,w,h,a,0,Math.PI*2); g.fillStyle=c; g.fill();
  };
  const path=(c,points,width)=>{
    g.beginPath();
    for(let i=0;i<points.length;i+=2)if(i)g.lineTo(points[i],points[i+1]);else g.moveTo(...points.slice(0,2));
    if(width){g.lineWidth=width;g.strokeStyle=c;g.stroke();}
    else {g.fillStyle=c;g.fill();}
  };
  function text(s,x,y,size,w,c,family='sans-serif'){
    g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+size+'px '+family;
    const step=w/s.length;
    for(let i=0;i<s.length;i++)g.fillText(s[i],x+step*(i+.5),y,step-.7);
  }
  bar(195,230,22,23,lamps?'#ffe4b4':'#fff9e8');
  bar(218,230,38,23,'#132323');
  text('15:52',220,242,13,34,lamps?'#65e765':'#96ed95');
  if(lamps){
    bar(6,47,64,41,'#271c11');
    bar(81,47,55,41,'#190f08');
    bar(148,44,100,47,'#302722');
    return;
  }
  const light='#fff9df', shade='#958b78';
  for(const [x,w,s,n] of [[0,104,'옥류관',26],[104,152,'인민문화궁전',20]]){
    bar(x,0,w,40,'#472920');
    for(let j=0;j<13;j++)bar(x+3,j*2.75+3,w-6,1,'#523027');
    for(let i=0;i<2;i++){
      const d=3+i*2;
      path(i?'#704a2f':'#ac8553',[x+d,d,x+w-d,d,x+w-d,40-d,x+d,40-d,x+d,d],.85);
    }
    for(const u of [x+7,x+w-7])for(const v of [7,33])oval(u,v,1.47,1.47,'#c09861');
    for(let i=1;i>=0;i--)text(s,x+9+i,20.6+i,n,w-18,i?'#261916':'#dfaf6c','serif');
  }
  for(let i=0;i<2;i++){
    const x=i?76:0,w=i?64:76;
    bar(x,40,w,56,'#4a4945');bar(x+2,42,w-4,52,i?'#293a40':'#516370');
    if(i){
      for(let j=0;j<3;j++)bar(x+5+j*19,46,14,45,'#405057');
      bar(x+1,54,w-2,2,'#d8d1bb');
      for(let j=0;j<4;j++){
        const u=x+3+j*19;
        bar(u,43,2,49,'#d7cfba');
        bar(u+2,46,1,7,'#e7d6c9');
      }
      for(const k of [1,2])bar(x+3+k*19,55,17,8,'#2e3c42');
    } else {
      for(let j=0;j<32;j++){
        const k=j*2.2+3;
        path(['#a4aaa9','#999fa1','#cdd1cc','#838e93'][j%4],[k,44,k+2,45,k+2+(15-j)*.13,93,k+(15-j)*.13,93]);
      }
      bar(2,43,72,3,'#646e73');
      for(const u of [14,60])bar(u,43,2,49,'#f6edde');
      bar(2,55,72,2,'#f6edde');
    }
    bar(x+1,93,w-2,2,'#eeeade');
  }
  // Paired, static architectural plaques on the central glass bay.
  bar(140,40,116,56,'#e3e6e4');
  for(let i=0;i<2;i++){
    const x=172+i*52;
    bar(x-24,44,48,49,'#4f4032');bar(x-23,45,46,47,'#cca560');
    bar(x-22,46,44,45,'#d6e1e7');
    for(let j=0;j<6;j++)bar(x-22,46+3*j,44,3,'#91a9bf'+(10+7*(6-j)).toString(16).padStart(2,'0'));
    path(i?'#6e6454':'#263343',[x-22,91,x-19,84,x-9,79,x-6,74,x+6,74,x+9,79,x+19,83,x+22,91]);
    path(i?'#524a40':'#f9f7f0',[x-9,78,x,91,x+8,78,x,81]);
    for(const s of [-1,1]){
      path(i?'#807566':'#354458',[x+s*6,78,x+s*14,81,x+s*11,84,x+s*14,85,x+s*6,91,x,91]);
      oval(x+11.3*s,66.8,1.74,3.8,'#bb7d64');
    }
    if(!i)path('#8d4037',[x-2,81,x+1,81,x+3,89,x,91,x-2,88]);
    else path('#928477',[x-8,78,x,84,x+8,78,x,81]);
    const r=i?12:11.5;
    oval(x,66.2,r,14.23,'#bd7c62');
    oval(x-1,66,r-1.23,13.62,'#dca382');
    oval(x-1.5,61.3,r-2.35,7.71,'#ebc29f');
    oval(x-2.1,74.3,5.6,3.78,'#e3b291');
    const hair=i?'#423833':'#252328';
    for(const s of [-1,1]){
      oval(x+10.15*s,59,2.31,6.38,hair,-.23*s);
      oval(x+10.74*s,61.23,.9,3.65,'#69605a',-.04*s);
    }
    oval(x,54.34,10.87,i?4.47:4.06,hair,i?.04:-.19);
    oval(x+1.8,53.1,7.5,1.3,i?'#5b4f47':'#403e42',i?.04:-.21);
    oval(x-1.1,60.4,8.3,3.85,'#ebc09c');
    for(const s of [-1,1]){
      oval(x+s*4.47,64.3,3.21,.92,'#614439',s*.13);
      oval(x+s*4.53,66.16,2.38,1.23,'#b87e68');
      oval(x+s*4.53,66.49,2.17,.53,'#49332d',s*.03);
      oval(x+s*6.2,69.4,2.64,1.48,'#da987b');
      if(!i)path('#55443c',[x+s*.64,64.4,x+8.82*s,64.4,x+7.67*s,69.08,x+2*s,68.81,x+s*.64,64.4],.72);
      path('#b4705a',[x+4.2*s,69.6,x+5.7*s,72.12,x+5.52*s,73.53],.7);
    }
    path('#a86751',[x,65.85,x+.93,69.3,x-1.43,69.3],.7);
    path('#964535',[x-4.2,71.16,x,72.1,x+4.37,70.89,x+.36,73.62]);
    path('#fff3da',[x-2.86,71.85,x,72.56,x+2.62,71.66],.85);
  }
  // Original mosaics. The palace bays face a flag and a city on opposite
  // sides, and a separate youth procession occupies each outer hall.
  for(let j=0;j<3;j++){
    const x=j*82,w=j===2?92:82;
    bar(x,96,w,64,['#a3c0d1','#8bb9ce','#95c3c4'][j]);
    for(let k=0;k<4;k++)oval(x+11+k*19,107+Math.sin(k+j)*6,9,2,'#dfdfcd');
    path('#bad1ad',[x,132,x+15,123,x+29,129,x+47,117,x+w,131,x+w,159,x,159]);
    bar(x,145,w,15,'#769060');
    if(j===0){
      for(const [k,c] of [[0,'#335887'],[4,'#f4efdd'],[6,'#b63c39'],[19,'#f4efdd'],[21,'#355b85']]){
        path(c,[x+8,104+k,x+32,108+k,x+55,103+k,x+73,108+k,x+65,112+k,x+55,108+k,x+32,113+k,x+8,109+k]);
      }
      oval(22,119,5,5,light);
      const star=[];
      for(let k=0;k<10;k++){
        const a=k*Math.PI/5,r=k%2?1.7:5;
        star.push(22+r*Math.sin(a),119-r*Math.cos(a));
      }
      path('#b83a33',star);path('#755137',[8,102,8,148],1.4);
    }
    if(j===1)for(let k=0;k<7;k++){
      const u=x+6+10*k,y=117+9*Math.cos(k*2.1);
      bar(u,y,8,33,'#f6ead3');bar(u+6,y,3,33,'#b88f7d');
      for(let i=0;i<4;i++)bar(u+1,y+3+6*i,4,2,'#5790a9');
    }
    for(let k=0;k<(j===2?9:6);k++){
      const u=x+10+k*(j===2?9:12.3),y=j===2?119+6*Math.sin(k):135+3*Math.cos(k);
      const c=['#b54737','#d28448','#46677c','#e7ce68','#547d72','#e7e3cf'][(k+3*j)%6],skin='#dfaf83';
      oval(u,y,3.6,4.6,'#4f362a');oval(u,y+1,3.4,3.4,skin);
      path(c,[u-3,y+4,u+2,y+4,u+5,y+16,u-4,y+16]);
      path(c,[u-8,y-2,u-3,y+6,u+2,y+6,u+7,y-(k%3)*3],2.4);
      oval(u-8,y-2,1.4,1.5,skin);oval(u+7,y-(k%3)*3,1.3,1.5,skin);
      path('#9c342c',[u-3,y+4,u+3,y+4,u+1,y+9]);
      if(j===2)path('#394853',[u-3,157,u,y+16,u+3,157],3);
    }
    for(let k=0;k<55;k++)oval(x+3+(k*53)%(w-5),154+Math.cos(k)*3.2,1.5,1.2,k%2?'#d4ae56':'#d76a4a');
    for(let k=1;k<w;k+=3)bar(x+k,96,.5,63,'#fff3');
    for(let k=1;k<64;k+=3)bar(x,96+k,w,.5,'#4332');
  }
  bar(0,160,150,21,'#aea694');
  for(let i=0;i<12;i++){
    const x=i*12.5;bar(x,160,2.8,21,shade);bar(x+3,160,6,21,'#eae5d5');bar(x+7,160,2,21,'#f9f5eb');
  }
  bar(0,181,150,21,'#c2bfb1');bar(150,160,106,21,'#24514f');bar(150,181,106,21,'#e7dfcc');
  for(let i=0;i<8;i++){
    const x=i*18.4+10;
    for(let j=0;j<6;j++){
      const a=Math.PI*j/3;
      oval(x+Math.cos(a)*4.6,192+Math.sin(a)*4.6,3.3,1.9,light,a);
    }
    oval(x,192,2,2,shade);
  }
  for(let i=0;i<6;i++){
    const x=159+i*17.5;
    bar(x-7,161,1.5,18,'#58958d');
    for(const a of [-.8,0,.8])oval(x+Math.sin(a)*4,170,1.2,3.5,'#b6d5bd',a);
    path('#39413c',[x-4,186,x+4,186,x+6,192,x+3,197,x-3,197,x-6,192]);
  }
  bar(0,202,256,27,'#d3dee3');bar(0,229,195,27,'#d3dee3');
  for(const [j,s] of ['세상에부럼없어라!','달려가자미래로!'].entries()){
    for(let i=0;i<s.length;i++)text(s[i],j?i*24:i*28,215.5+j*27,22,j?24:28,'#ac2626');
  }
}

// Paektu. Volcanic aggregate, engraved summit stone, hotel and museum façades.
function paintPaektu(g,lamps) {
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const text=(s,x,y,size,w,c,font='sans-serif')=>{
    g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+size+'px '+font;g.fillStyle=c;g.fillText(s,x,y,w);
  };
  const line=(c,width,...p)=>{
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.strokeStyle=c;g.lineWidth=width;g.stroke();
  };
  const poly=(c,...p)=>{
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.fillStyle=c;g.fill();
  };
  let seed=2750;
  const pick=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  box(0,0,256,256,lamps?'#000':'#ddd9d1');
  if(!lamps){
    // Ash and small stones. The larger chunks have a sunlit fracture plane.
    for(let i=0;i<1560;i++){
      const x=2+pick()*96,y=2+pick()*96,r=.4+2.4*pick();
      box(x,y,r,.77*r,i%3?'#5b463645':'#fff8d873');
      if(i%16===0){
        poly('#aa937a',x-1,y,x+r,y-r,x+2*r,y,x+r,y+1.1*r);
        poly('#faf3e4',x-1,y,x+.6*r,y-r,x+r,y+.06*r,x,y+.62*r);
      }
    }
    box(104,0,39,104,'#e8e7e1');
    for(let i=0;i<500;i++)box(105+pick()*36,2+98*pick(),1,1,i%2?'#66626922':'#fff5');
    for(const [j,ch]of Array.from('장군봉').entries()){
      const y=21+31*j;
      text(ch,124,y+1,26,29,'#fff','serif');
      text(ch,123,y,26,29,'#a12a24','serif');
    }
    box(145,0,111,52,'#fbf8f3');
    box(145,53,111,52,'#233b4b');
    for(let i=0;i<5;i++){
      const x=145+22*i;
      box(x,53,1.6,52,'#95979a');
      box(x+2,57,.9,42,'#627883');
      box(x+5,56,16,18,i%2?'#283642':'#3b4a54');
      box(x+5,78,16,21,i%3?'#202a35':'#263440');
    }
    box(146,75,109,1.4,'#888c90');
    // Mountain silhouettes across the green glass.
    box(0,107,256,65,'#43866b');
    poly('#51997a',0,119,38,114,72,125,105,116,168,115,208,110,256,120,256,172,0,172);
    for(let i=0;i<3;i++){
      const p=[0,173];
      for(let j=0;j<=44;j++)p.push(j*256/44,119+10*i+4*Math.sin(.5*j+2*i)+9*pick());
      poly(['#326850','#244d3a','#163d30'][i],...p,256,173);
    }
    poly('#64aba0',58,172,82,163,100,161,111,155,162,154,204,171);
    for(let i=0;i<90;i++){
      const x=4+245*pick(),y=135+34*pick();
      line('#84b79869',.85,x,y,x+4,y+1,x+8,y);
    }
    for(let i=0;i<13;i++)box(i*256/12,107,.94,65,'#102c23bd');
    for(const y of [107,123,140,156,171])box(0,y,256,.94,'#15382b9c');
    box(0,175,256,38,'#d8d4ca');
    box(0,214,256,42,'#f0e8d9');
  }
  const gold=lamps?'#a57838':'#a77834';
  if(!lamps)line('#b68c46',2.1,149,21,157,11,161,16,165,10,172,20,149,21);
  text('삼지연호텔',212,16,15,77,gold);
  text('SAMJIYON HOTEL',201,39,12,102,lamps?'#6a4924':'#665137');
  text('백두산종합박물관',128,195,29,234,gold);
  for(let i=0;i<8;i++){
    const x=32*i;
    if(!lamps){
      box(x+3,217,26,33,'#a29185');box(x+5,218,23,31,'#fff');
      box(x+7,220,19,26,i%3?'#243343':'#405563');
      box(x+15,220,1.6,26,'#c6beb0');
      box(x+7,227,19,1,'#bbb6a7');
      box(x+4,248,25,2,'#625c50');
    }else if(i===0||i===3||i===5){
      box(x+7,220,19,26,i===0?'#cc8f43':'#775834');
      box(x+15,220,1.6,26,'#110f0a');box(x+7,227,19,1,'#110f0a');
    }
  }
}

// Eight staggered courses wrap the lower gate. Minute chips, mortar,
// water stains and moss belong to the blocks even after the leaves fall.
function paintKaeBlocks(g,lamps){
  if(lamps)return;
  let seed=119;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,'#686660');
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){
    const u=i*32+(j%2)*16,y=j*32;
    // The half blocks in odd courses continue at the opposite edge.
    const style=seed;
    for(const x of u>=240?[u,u-256]:[u]){
      seed=style;
      const hue=['#d2cfc6','#e4e0d9','#cac8c3','#d7d5d1','#e0ded9'][Math.floor(rnd()*5)];
      rect(x+.3,y+.7,31.3,30.9,hue);
      rect(x+.5,y+1,30.8,1.3,'#fffae889');
      rect(x+.6,y+2,1.2,26,'#fffff559');
      rect(x+29.8,y+2,1.6,29,'#493e3c40');
      rect(x+1,y+29.2,30,2.2,'#342a2542');
      for(let n=0;n<32;n++){
        const a=rnd(),v=rnd();
        rect(x+1+a*27,y+2+v*25,.42+2*rnd(),.68+3*rnd(),n%3?'#463e3615':'#ffffef36');
      }
      for(const f of [0,1]){
        const w=1.12+2.79*rnd(),h=1+5*rnd();
        const edge=y+(f?31:1);
        g.beginPath();g.moveTo(x,edge);g.lineTo(x+w,edge);g.lineTo(x,edge+(f?-h:h));
        g.fillStyle='#7f7a69';g.fill();
      }
      for(let n=0;n<9;n++){
        const k=rnd(),r=rnd();
        rect(x+k*29,y+29-6*r,1+2*r,2+9*r,n%3?'#53573f42':'#5a633946');
      }
    }
  }
}

// North and south faces of Kaesong's gate, station and street glazing.
function paintKaeCity(g,lamps){
  const slate='#243331',cream='#e8e4ce',red='#904333',jade='#34645b',gold='#caa76c';
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();};
  function label(s,x,y,h,c,face='sans-serif'){
    g.textAlign='center';g.textBaseline='middle';g.font='bold '+h+'px '+face;g.fillStyle=c;g.fillText(s,x,y);
  }
  if(lamps){
    rect(72,197,20,24,'#b97836');rect(72,224,20,19,'#c68b49');
    rect(104,196,18,14,'#ffc27a');rect(104,214,18,26,'#995323');
    rect(139,182,28,8,'#a26436');rect(139,202,28,38,'#7b4728');
    rect(183,179,34,29,'#845636');rect(183,215,34,30,'#955f36');
    rect(226,241,26,11,'#ffdb8a');
    return;
  }
  rect(1,1,254,254,slate);
  // A closed bed of small overlapping leaves. Its silhouette and trailing
  // stems are in the mesh, so autumn can colour ivy without tinting stone.
  let state=1346;
  const random=()=>((state=state*16807%2147483647)/2147483647);
  rect(2,2,124,106,'#202e23');
  const greens=['#273828','#324632','#42543a','#526040','#58674a','#646f50','#7e8759'];
  for(let i=0;i<1680;i++){
    const x=4+120*random(),y=4+102*random(),r=1.15+1.63*random();
    const light=2.45+1.14*Math.sin(x*.18+y*.081)+.87*Math.sin(y*.4+x*.15)+.38*Math.cos(y*.157-x*.06);
    const tone=Math.max(0,Math.min(5,Math.floor(light+3*random()-1)));
    dot(x,y+.45*r,r,'#253320');
    // Two side lobes, central tip and a sunlit fold.
    g.fillStyle=greens[tone];
    g.beginPath();g.moveTo(x-.9*r,y-.56*r);g.lineTo(x,y-.34*r);
    g.lineTo(x+.8*r,y-.68*r);g.lineTo(x+.65*r,y+.19*r);
    g.lineTo(x+.19*r,y+r);g.lineTo(x-.66*r,y+.36*r);g.fill();
    dot(x-.26*r,y-.06*r,.36*r,greens[tone+1]);
  }
  rect(128,3,125,88,cream);rect(130,5,121,84,'#153678');
  label('고속도로',190,20,16,cream);label('장풍',154,47,16,cream);label('해주',226,47,16,cream);
  rect(189,33,3,51,cream);rect(158,63,65,3,cream);dot(190.5,64,8,cream);dot(190.5,64,5,'#153678');
  rect(128,94,126,37,'#723e2b');rect(130,96,122,33,'#c2a077');rect(132,97,118,30,cream);
  for(let i=0;i<3;i++)label('門大南'[i],153+i*38,112,26,'#26221d','"Noto Serif CJK KR",serif');
  function blossom(x,y,r,back){
    dot(x,y,r,back);
    for(let i=0;i<8;i++)dot(x+.56*r*Math.cos(i*Math.PI/4),y+.56*r*Math.sin(i*Math.PI/4),.32*r,red);
    dot(x,y,.27*r,gold);
  }
  rect(2,110,124,25,'#393026');
  for(let i=0;i<6;i++)rect(2,112+3.5*i,124,2.5,[jade,'#80905a',cream,jade,'#8b934e',jade][i]);
  for(let i=0;i<2;i++){
    const x=3+99*i;rect(x,112,23,20,jade);blossom(x+11.5,122,10,'#6f9880');
  }
  rect(2,137,124,20,'#26453e');rect(2,147,124,1,gold);
  rect(2,158,124,31,'#3a2620');
  for(let i=0;i<8;i++){
    const x=11+15*i;
    dot(x,141.5,5,'#363739');dot(x,141,3.7,'#81786a');dot(x,141,2,'#494544');
    blossom(x,152,4.5,jade);
    rect(x-6,159,12,29,jade);rect(x-4,159,8,29,'#798044');rect(x-3,159,6,29,'#434c33');
    rect(x-3,163,6,3,red);
  }
  // Weathered bronze. Vertical tooling on the dedication faces and two
  // finer lines around the waist preserve spacing without legible words.
  rect(2,190,64,64,'#4b4837');
  for(let i=0;i<19;i++){
    const x=4+3.19*i;
    for(let j=0;j<10;j++){
      const y=192+3.36*j,v=i*17+j*29;
      rect(x,y,2.26,2.71,'#3d392e');
      rect(x-.14,y+.03,1.51+Math.sin(v)*.61,1.37+Math.cos(v*3)*.56,j%3?'#8b7950':'#776949');
      rect(x+1.6,y+.94,Math.cos(v)*.36+.63,1.63,'#726444');
    }
  }
  for(let i=0;i<12;i++)for(let j=0;j<2;j++){
    const x=4+4.94*i,y=229+j*12,t=Math.sin(i+4*j);
    rect(x,y,4.51,9.87,'#41392a');
    rect(x+.45,y+.73,3.47,1.07,'#a7925f');
    rect(x+1.48+t,y+2.26,1.27,6.12,'#8b7954');
    rect(x+1.19,y+4.4+t,2.3,1.88,'#86724b');
    dot(x+2+t,y+7.56,1.14,'#9b895f');
  }
  for(const x of [68,99]){
    rect(x,190,28,63,'#c2c4b6');rect(x+2,193,24,54,'#263639');
    rect(x+4,196,20,47,'#445357');rect(x+4,196,20,15,'#738182');
    rect(x+3,211,22,2,'#c3c3b4');rect(x+13,195,1.8,49,'#c3c3b4');
    if(x===68)rect(x+4,221,20,2,'#aaa995');
    else{
      rect(x+5,238,18,6,'#747860');
      for(const u of [9.5,17])rect(x+u,224,1.8,8,cream);
    }
  }
  rect(130,134,123,37,'#a6a396');rect(132,136,119,33,'#f1efe3');
  for(let i=0;i<3;i++)label('개성역'[i],154+38*i,153,27,'#a51f19');
  rect(131,174,45,79,'#cebeaa');rect(134,177,38,16,slate);rect(134,196,38,52,slate);
  rect(137,180,32,10,'#37494d');rect(137,199,32,46,'#496466');
  for(const x of [138,156]){
    rect(x,200,8,45,'#526e72');rect(x,204,5,41,'#617e80');
    rect(x,200,13,8,'#769396');
  }
  rect(151,198,3,48,'#d2c8b4');rect(136,208,34,2,'#d2c8b4');
  rect(178,174,45,79,'#dcddd0');rect(181,176,38,74,'#334748');
  rect(184,179,33,67,'#466864');rect(184,179,33,26,'#658780');rect(185,179,9,67,'#5c7c74');
  for(let j=0;j<32;j++){
    const y=196+Math.sin(j*.07)*3+Math.cos(j*.72)*1.3;
    rect(184+j,y,1,207-y,'#56756d');
    rect(184+j,y+.56,1,1.2,'#5c7e71');
    const h=5+Math.sin(j*.17)*1.8+random()*1.5;
    rect(184+j,244-h,1,h,'#354f48');
  }
  rect(209,179,3,66,'#506d67');rect(213,179,1,66,'#77918a');
  rect(181,210,38,3,'#a3ac9b');rect(184,242,33,5,'#344946');
  // The tiny paired frames above the rail side are deliberately impressionistic.
  rect(225,174,28,34,cream);rect(228,177,22,28,'#7a8a8e');dot(239,201,7,'#273339');
  rect(232,199,14,6,'#273339');dot(239,186,5,'#40352b');dot(239,189,4.5,'#a17a5c');
  // Distant maroon paint on unreadable fascia boards. No literal text.
  rect(225,210,28,27,'#e6e5db');
  for(let i=0;i<23;i++){
    const x=228+Math.floor(random()*18), y=216+Math.floor(random()*12);
    rect(x,y,1+random()*5,1+random()*4,i%3?'#883f3b':'#743733');
  }
  rect(225,240,28,14,'#fff3cd');
}

// Hand-painted patterns for the mountain chapels. The rafter and bracket UVs
// also fit templeCraft. The right edge holds the spray, pool and granite.
function paintUphill(g,lamps) {
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const stroke=(x,y,u,v,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const old='#57271d',red='#963f26',brass='#d4a862',butter='#efce84',green='#446755';
  function blossom(x,y,r,phase,pink){
    const n=pink?7:8;
    for(let i=0;i<n;i++){
      const a=i*2*Math.PI/n+phase,dx=Math.cos(a),dy=Math.sin(a);
      dot(x+dx*r*.68,y+dy*r*.68,r*.35,old);
      dot(x+dx*r*.68,y+dy*r*.68,r*.275,pink?'#cf7956':'#ca9956');
      dot(x+dx*r*.73,y+dy*r*.73,r*.136,pink?'#e6a478':'#efce8b');
    }
    dot(x,y,r*.52,green);dot(x,y,r*.393,pink?'#d0bc73':'#94462b');
    dot(x,y,r*.192,pink?red:butter);
  }
  rect(0,0,256,256,old);
  // Lotus and peony openwork, four tall leaves across the centre bay.
  for(const x of [4,61]){
    rect(x,3,53,130,'#986646');
    rect(x+2,5,49,126,'#362b21');
    rect(x+4,7,45,97,x===4?'#342c21':'#f0deba');
    rect(x+5,108,43,20,'#8b563d');
    rect(x+8,110,37,15,'#663726');
    rect(x+10,112,33,11,'#916149');
    stroke(x+5,106,x+48,106,1.5,brass);
    stroke(x+26,10,x+26,102,2.3,old);
  }
  for(let i=0;i<6;i++){
    const y=14+16*i;
    for(const s of [-1,1]){
      const x=30+11*s;
      stroke(30,y-5,x,y+5,3.8,'#9d8048');
      dot(x,y,7.5,green);
      dot(x,y,4.9,'#769574');
      dot(x,y,2.8,brass);
      if(i%2===0)blossom(x,y,8.1,i,true);
    }
  }
  for(let i=0;i<4;i++)blossom(30,20+23*i,11.6,i*.67,i%2);
  for(let i=0;i<7;i++){
    const y=8+i*13.44;
    for(let j=0;j<3;j++){
      const x=65+j*14.8;
      stroke(x,y,x+14.8,y+13.44,2.6,'#603c28');
      stroke(x+14.8,y,x,y+13.44,2.6,'#603c28');
      stroke(x+.7,y,x+15.5,y+13.44,.83,'#c59964');
      dot(x+7.4,y+6.71,1.75,'#684232');
    }
  }
  // Paired scrolling leaves in cinnabar, faded indigo and ochre.
  rect(118,2,136,36,'#633125');
  rect(120,4,130,32,'#c39658');
  rect(120,6,130,28,'#335659');
  for(let i=0;i<4;i++){
    const x=137+32*i;
    dot(x,20,12.6,'#2c3133');dot(x,20,11.3,brass);
    for(const s of [-1,1]){
      dot(x+13*s,12,5.2,green);dot(x+13*s,12,3.6,butter);
      dot(x+13*s,12,2.2,red);dot(x+13*s,27,4.4,'#ac8056');dot(x+13*s,27,2.1,'#e0cc91');
    }
    blossom(x,20,10.5,.57,i%2);
  }
  rect(118,39,136,25,'#462419');
  for(let i=0;i<8;i++){
    const x=129+i*16;
    rect(x-7.5,40,15,22,'#a57c50');
    rect(x-6.75,41,13.5,20,'#6e3727');
    dot(x,51,7.25,'#dbbd85');dot(x,51,6.17,'#254040');
    blossom(x,51,5.36,i*.9,false);
  }
  rect(118,66,50,66,'#784332');
  for(let i=0;i<5;i++){
    const y=67+12.5*i,t=22.8-2.92*i;
    rect(143-t,y,t*2,10.8,'#efcc8a');
    rect(144-t,y+1,t*2-2,8.9,'#553128');
    rect(146-t,y+2,t*2-6,6.9,i%2?'#875230':green);
    for(const s of [-1,1])dot(143+s*(t-5),y+5,2.25,'#c58e5d');
    blossom(143,y+5.5,5.9,.13*i,true);
  }
  // The lighter ochre mullions of Sangwon and Puryongdae.
  rect(170,65,82,68,'#d3a64e');
  rect(172,66,43,65,'#755931');
  rect(174,68,39,61,'#cab369');
  rect(176,69,35,49,'#e9d9b4');
  for(let i=0;i<9;i++)rect(176+i*4.18,69,1.57,49,'#926937');
  for(const y of [71,76,91,95,111,115])rect(175,y,36,1.5,'#a77e34');
  rect(176,120,35,1,'#956a36');
  rect(177,122,33,5,'#dfa956');
  rect(218,65,35,68,'#e4dcc8');
  for(let i=0;i<5;i++){
    const x=218+6.8*i;
    rect(x,66,1.46,65,'#bdb3a1');
    rect(x+1.5,66,.9,65,'#f0e7d3');
  }
  const words=['庵元上','閣星七','臺影佛','殿光普','樓風淸','殿眞應','閣爐香','閣神山'];
  g.textAlign='center';g.textBaseline='middle';g.font='bold 21px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';
  words.forEach((s,i)=>{
    const x=4+80*(i%2),y=138+29*Math.floor(i/2),pale=i===3||i===6;
    rect(x-1,y-1,78,29,'#b28549');
    rect(x,y,76,27,pale?'#e9dcbb':'#2d211f');
    g.fillStyle=pale?'#241c16':'#f6dfa6';
    for(let j=0;j<3;j++)g.fillText(s[j],x+16+22*j,y+14,21);
  });
  let seed=5571;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  rect(165,136,89,68,'#cbbfaa');
  for(let i=0;i<784;i++){
    const x=167+rand()*81,y=139+rand()*60;
    stroke(x,y,x+rand()*4,y+rand()*3,rand()*1.4+.24,rand()>.4?'#857d6d5f':'#ffffef9c');
  }
  for(let i=0;i<5;i++){
    const x=171+i*13,y=142+rand()*24;
    stroke(x,y,x+6,y+11,.86,'#847762');
    stroke(x+6,y+11,x+18,y+25,1.12,'#9c9585');
  }
  rect(165,206,43,47,'#91bbbf');
  for(let i=0;i<48;i++){
    const x=167+rand()*37,y=207+rand()*16;
    stroke(x,y,x+rand()*2,y+rand()*30,1+rand()*1.64,i%3?'#d9eff1':'#eff6e9');
  }
  rect(210,206,44,47,'#6b9a8f');
  for(let i=0;i<89;i++){
    const x=211+rand()*34,y=208+rand()*41;
    stroke(x,y,x+rand()*8,y+rand()*2,.4+rand()*1.25,i%2?'#a8c8b3':'#56847e');
  }
}

// Paired plaques, painted brackets, floorboards and platform details.
function paintAmrok(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{
    g.fillStyle=c;
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  };
  const text=(s,x,y,px,c,w,family='"Noto Sans CJK KR", sans-serif')=>{
    g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+px+'px '+family;
    g.fillText(s,x,y,w);
  };
  if(!lamps) {
    for(const [x,s] of [[4,'亭軍統'],[130,'樓南鎭']]) {
      fill(x-1,3,124,46,'#a47643');
      fill(x+2,6,118,40,'#f2e5ca');
      text(s,x+62,28,36,'#261e1f',108,'"Noto Serif CJK KR", serif');
      fill(x+6,35,5,6,'#ad3e28');fill(x+110,9,5,5,'#b33d29');
    }
    fill(2,52,154,31,'#e9e6df');
    fill(157,52,97,31,'#b03e2f');
  }
  [...'신의주청년역'].forEach((s,i)=>text(s,16.5+25*i,68,21,lamps?'#571609':'#99251d',20));
  text('신 의 주',205,68,23,lamps?'#bea875':'#f9edd1',82);
  dot(202,138,50,lamps?'#221e1a':'#3b4146');
  dot(202,138,46,lamps?'#b49364':'#fff9e7');
  for(let i=0;i<60;i++) {
    g.save();g.translate(202,138);g.rotate(i*Math.PI/30);
    fill(i%5?-.56:-1.58,-43,i%5?1.12:3.16,i%5?3:8,'#202635');
    g.restore();
  }
  for(const [a,len] of [[-.61,35],[-.076,26]]) {
    g.save();g.translate(202,138);g.rotate(a);
    fill(-1.55,-len,3.1,len+3,'#202635');g.restore();
  }
  dot(202,138,3,'#473a35');
  for(const [y,s] of [[192,'표파는곳'],[212,'매점'],[232,'타는 곳 ↑']]){
    fill(152,y,100,19,lamps?'#152627':'#28565a');
    text(s,202,y+9.5,15,lamps?'#b39667':'#ffebc6',89);
  }
  if(lamps)return;
  // Horizontal strips for lotus end patterns, rafter tips and cut timbers.
  fill(2,86,146,32,'#275c60');fill(2,93,146,17,'#993326');
  for(const y of [90,112])fill(2,y,146,2,'#d2a450');
  for(const x of [19,75,131]){
    for(const r of [0,1,2,3,4,5,6,7]) {
      const a=r*Math.PI/4;
      dot(x+Math.sin(a)*6.2,101.5+Math.cos(a)*6.2,4.7,'#e6c582');
      dot(x+Math.sin(a)*6.2,101.5+Math.cos(a)*6.2,3.55,'#a6482c');
    }
    dot(x,101.5,6.7,'#29476b');dot(x,101.5,4.52,'#f3ac59');dot(x,101.5,2.1,'#803322');
  }
  for(const x of [47,103])for(const s of [-1,1])for(let j=0;j<5;j++){
    const xx=x+s*(1+j*3.21);
    g.fillStyle=['#235249','#d8be79','#648e72','#263e5c','#eb9264'][j];
    g.beginPath();g.moveTo(xx,90);g.lineTo(xx-6*s,101);g.lineTo(xx,113);
    g.lineTo(xx+s*3.5,113);g.lineTo(xx-2.5*s,101);g.lineTo(xx+s*3.5,90);g.fill();
  }
  fill(2,119,146,26,'#2a4541');fill(2,138,146,4,'#97372a');
  fill(2,148,146,34,'#38444a');
  for(let i=0;i<8;i++) {
    const x=4+(i+.5)*17.75;
    dot(x,128,8.83,'#595d5e');dot(x,128,7.65,'#f3d999');
    dot(x,128,6.12,'#304564');dot(x,128,2.88,'#b55737');
    fill(x-6.62,148,13.24,34,'#bdbebb');
    fill(x-3.5,148,8.84,34,'#e1dcce');
    fill(x-6.62,174,13.24,6,'#914432');
    fill(x-6.62,171,13.24,3,'#266458');
  }
  fill(2,184,146,32,'#713521');
  for(let j=0;j<5;j++) {
    fill(3,185+j*5.85,144,5.25,['#984935','#a6533a','#a95036','#9c4d32','#a15944'][j]);
    fill(3,186+j*5.85,144,1,'#b16c49');
    fill(23+j*9.73,188+j*5.85,74,1,'#853d25');
  }
  fill(2,219,146,34,'#837d6c');
  for(let i=0;i<5;i++)for(let j=0;j<5;j++){
    const x=5+i*28.4,y=220+j*6.2;
    fill(x,y,27.46,5.7,['#b9ad93','#c5b8a4','#cebea1','#c5bca7'][(i*5+j*3)%4]);
    fill(x,y,27.46,1,'#ddd2bb');
  }
}

// The three burial sites share turf, weathered foundation stone, patterned
// paving and faced concrete. No painted burial chamber is visible outside.
function paintMurals(g,lamps) {
  if(lamps)return;
  let seed=71465;
  const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const box=(x,z,w,h,c)=>{g.fillStyle=c;g.fillRect(x,z,w,h);};
  const stroke=(x,z,u,v,c,w)=>{
    g.beginPath();g.moveTo(x,z);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  box(0,0,128,128,'#ebefe0');
  box(128,0,128,128,'#e2dfd8');
  box(0,128,128,128,'#d8c9b5');
  box(128,128,128,128,'#f1eee5');
  // Clusters of narrow blades and straw cut through the turf.
  for(let i=0;i<318;i++){
    const x=5+rand()*115,z=10+rand()*113,a=rand()*3.4-1.7;
    for(let j=0;j<4;j++){
      const u=x+rand()*5,v=z+rand()*2;
      stroke(u,v,u+a+j-1.5,v-2-rand()*4,j%2?'#83845644':'#fffeeca1',.5+rand());
    }
  }
  for(let i=0;i<71;i++){
    let x=135+rand()*108,z=10+rand()*108;
    for(let j=0;j<8;j++){
      const u=Math.min(253,Math.max(130,x+rand()*4-1)),v=Math.min(126,Math.max(1,z+rand()*4-2));
      stroke(x,z,u,v,j<6?'#84796169':'#aea77380',.6+rand()*1.2);
      x=u;z=v;
    }
  }
  // Small ribbed squares at the edge of the Tokhung-ri forecourt.
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const x=4+15*i,z=132+15*j;
    box(x,z,15,15,'#988b7e');
    box(x+.55,z+.6,14.4,14.4,rand()<.54?'#eee4d2':'#f4ebdf');
    box(x+1,z+.7,13.5,.56,'#fffaf485');
    for(let t=2;t<15;t+=2.6){
      if((i+j)%2)box(x+t,z+1,.5,13,'#a4896859');
      else box(x+1,z+t,13,.5,'#a4896859');
    }
  }
  for(let i=0;i<6;i++){
    const z=132+i*20;
    box(129,z,126,.76,'#998f8173');
    for(let j=i%2?-1:0;j<3;j++){
      const x=132+j*40+(i%2)*20;
      box(Math.max(x,129),z+1,Math.min(39.5,255-x,x-89),18.8,rand()<.5?'#9d9e9520':'#fffef8a8');
      if(x>128)box(x,z,.75,20,'#998f815d');
    }
  }
  for(let i=0;i<910;i++){
    const x=131+rand()*122,z=rand()*254;
    box(x,z,.46+rand()*1.2,.34+rand()*.9,rand()<.6?'#6c625c4d':'#fffdf6ee');
  }
}

// Three white letters, a metro disc, a clock dial and the photographed
// colours of two poster formats. The posters are original simplifications.
function paintMetro(g,lamps) {
  function fill(x,y,w,h,c) { g.fillStyle=c; g.fillRect(x,y,w,h); }
  function circle(x,y,r,c) {
    g.fillStyle=c; g.beginPath(); g.arc(x,y,r,0,2*Math.PI); g.fill();
  }
  function text(s,x,y,h,c) {
    g.fillStyle=c; g.font='900 '+h+'px sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);
  }
  function poly(c,xy) {
    g.fillStyle=c;g.beginPath();g.moveTo(...xy[0]);
    for(let i=1;i<xy.length;i++)g.lineTo(...xy[i]);
    g.closePath();g.fill();
  }
  for(let i=0;i<3;i++) {
    const x=30.5+i*56;
    if(!lamps){
      fill(x-27,3,54,56,'#f1f1eb');
      text('개선역'[i],x+1,33,48,'#96463f');
    }
    text('개선역'[i],x,31,48,lamps?'#912022':'#cf191d');
  }
  circle(211,46,41,lamps?'#050505':'#242c30');
  circle(211,46,35.8,lamps?'#665836':'#f8f5e5');
  for(let i=0;i<60;i++){
    g.save();g.translate(211,46);g.rotate(i*Math.PI/30);
    const n=i%5;
    fill(n?-.4:-1.1,-35,n?.8:2.2,n?2.4:4.4,'#202225');g.restore();
    if(!n)text(String(i/5||12),211+25*Math.sin(i*Math.PI/30),46.6-25*Math.cos(i*Math.PI/30),10,'#1e2425');
  }
  circle(211,46,2.6,'#24272d');
  circle(43,105,40,lamps?'#011626':'#17518a');
  circle(43,105,30.6,lamps?'#6c6661':'#fcfcf7');
  text('지',43,107,48,lamps?'#c03f1f':'#c42124');
  if(lamps)return;
  // Anniversary poster beyond the flight of stairs, red against a gold sky.
  fill(89,66,76,107,'#a82120');
  fill(92,69,70,89,'#e3b468');
  for(let j=0;j<7;j++) {
    const x=91+j*10.12;
    poly('#eacc88',[[125,150],[x,69],[x+5,69]]);
    fill(x+1.3,137+7*Math.sin(j),8,16,'#bd7153');
  }
  for(let i=0;i<3;i++) {
    const x=111+i*16;
    fill(x-3,104,6,39,'#9f2623');
    if(i===0)poly('#992323',[[x-8,96],[x+8,101],[x+6,108],[x-10,103]]);
    if(i===1)poly('#a4231d',[[x-4,104],[x,92],[x+4,104]]);
    if(i===2)poly('#9a2321',[[x-9,103],[x+3,99],[x+7,93],[x+9,103],[x+2,108],[x-8,108]]);
  }
  fill(101,143,52,4,'#a81c16');fill(96,147,62,6,'#c02f25');
  for(let i=0;i<10;i++)fill(95+i*6.3,76+2*Math.abs(4.5-i),5,6,'#b32f22');
  for(let i=0;i<5;i++)fill(96+i*13.1,161,9,6,'#efd4a3');
  fill(173,153,36,50,'#ece5cd');
  fill(176,156,30,42,'#5594a8');
  poly('#f3cf7b',[[176,196],[188,166],[191,171],[201,165],[206,196]]);
  poly('#a83c2c',[[176,181],[194,158],[204,159],[192,168],[206,178],[206,187],[195,181],[186,179],[176,190]]);
  fill(176,192,30,6,'#a7382c');
  fill(211,153,36,50,'#d7e5e4');
  fill(214,156,30,42,'#638688');
  circle(221,164,4,'#f6d296');
  poly('#dbdba8',[[214,180],[230,162],[234,166],[237,164],[244,169],[244,189],[214,191]]);
  poly('#477469',[[214,174],[224,169],[239,181],[244,179],[244,193],[214,193]]);
  poly('#c45836',[[214,186],[232,177],[242,177],[237,180],[244,183],[244,189],[214,190]]);
  fill(214,191,30,6,'#7d4439');
  // Fill the unused corner under the roundel. The station's shrubs
  // and the little leaves below each bloom share this patch. Batch the
  // strokes by colour so it needs only five extra fills at atlas creation.
  fill(3,151,81,101,'#354d2c');
  let seed=210;
  const rand=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  for(const [j,c] of ['#213822','#4d6a38','#618444','#78944b','#a5b95d'].entries()){
    g.fillStyle=c;g.beginPath();
    for(let i=0;i<140-j*22;i++){
      const x=6+rand()*73,y=156+rand()*91,a=(rand()-.5)*3.14;
      const r=4.6-j*.62,dx=r*Math.cos(a),dy=r*Math.sin(a);
      g.moveTo(x-dx,y-dy);
      g.lineTo(x-dy*.5,y+dx*.5);
      g.lineTo(x+dx,y+dy);
      g.lineTo(x+dy*.5,y-dx*.5);
      g.closePath();
    }
    g.fill();
  }
}
