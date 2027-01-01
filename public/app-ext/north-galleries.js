// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintPottery:cell===8?paintPotteryEdge:cell===9?paintPotteryGate
    :cell===10?paintArts:cell===11?paintArtsEdge:cell===12?paintArtsGate
    :cell===13?paintAtelier:cell===14?paintAtelierEdge:cell===15?paintAtelierGate:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Three 256 px materials. The sign layouts are drawn at plaque scale.
// Only the short titles are readable. The fine marks stand for text lines.
function potteryMaterials(g,kind) {
  let state=[335243,719243,99013][kind];
  const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const shape=(p,c)=>{
    g.fillStyle=c;g.beginPath();g.moveTo(...p[0]);
    for(let i=1;i<p.length;i++)g.lineTo(...p[i]);
    g.fill();
  };
  const gem=(x,y,w,h,c,seed)=>{
    const p=[];
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3+seed,b=.7+rnd()*.3;
      p.push([x+Math.cos(a)*w*b,y+Math.sin(a)*h*b]);
    }
    shape(p,c);
  };
  const cave=kind===1,flint=kind===2;
  rect(0,0,256,256,['#e9e6dc','#d5d4d2','#ded3c3'][kind]);
  // Pale feldspar grains, dark limestone seams or rusty sediment.
  for(let j=0;j<301;j++){
    const x=10+rnd()*135,y=10+rnd()*134,w=1.2+rnd()*8;
    gem(x,y,w,cave?1+w*.76:1+w*.34,
      ['#36291d24','#fbf2ce5e',cave?'#4b413942':'#7b57422b','#ffffff69'][j%4],j);
  }
  for(let j=0;j<(cave?27:flint?16:9);j++){
    let x=4+102*rnd(),y=9+111*rnd();
    const dx=cave?1.25:3.89,dy=cave?.3+2.5*rnd():-.77+rnd();
    const n=7+Math.floor(rnd()*8);
    for(let i=0;i<n;i++){
      const u=Math.max(4,Math.min(152,x+dx+5*rnd()-2.5));
      const v=Math.max(4,Math.min(152,y+dy+5*rnd()-2.5));
      line(x,y,u,v,rnd()+.37,cave?'#483c35a0':'#463c3867');
      line(x+.2,y+1.1,u+.3,v+.93,.61,'#fffdebcc');
      x=u;y=v;
    }
  }
  function grain(x,y,w,h,n){
    for(let j=0;j<n;j++){
      const r=.41+rnd()*1.88;
      rect(x+rnd()*w,y+rnd()*h,r,.41+rnd()*1.29,
        ['#2f251f94','#fffdebce','#4b362853','#f2edd9a0','#bab3a383'][j%5]);
    }
  }
  grain(4,4,148,148,cave?1443:2517);
  // Pebbles in the exposed walking surface.
  rect(0,157,156,99,flint?'#d7cbb6':'#dcd5c4');
  for(let i=0;i<147;i++){
    const x=10+134*rnd(),y=166+79*rnd(),w=.86+rnd()*5;
    gem(x,y+1.1,w+.6,.74*w,'#72574169',i);
    gem(x,y,w,.66*w,['#d2c2ac','#eee8d4','#b7ae98'][i%3],i);
  }
  grain(5,161,144,87,759);
  // Rounded inclusions in a broken bed. Also used on the cap's ragged lip.
  rect(157,90,80,64,cave?'#b1b0ab':'#d9d1c7');
  for(let i=0;i<53;i++){
    const x=165+64*rnd(),y=99+47*rnd(),w=1+4.7*rnd();
    gem(x,y+.8,w+.4,.89*w,'#fff9d9ac',i);
    gem(x,y-.57,w,.79*w,'#3c393a84',i);
    gem(x-.6,y-.67,w*.6,.54*w,cave?'#443b3b61':'#eee4d0b3',i);
  }
  grain(161,92,71,56,219);
  if(flint){
    // Mixed chips in the earthen packing. The larger plates are 3D.
    rect(157,0,99,89,'#c8b697');
    for(let i=0;i<166;i++){
      const x=163+86*rnd(),y=5+75*rnd();
      const r=1.4+3.22*rnd(),h=r*(.6+.41*rnd()),yaw=i*.41;
      gem(x-.41,y+.63,r+.37,h+.32,'#56423367',yaw);
      gem(x,y,r,h,['#dee0c6','#c5bb9e','#b9a686','#ead9bd'][(i*3)%4],yaw);
      if(r>3.4)line(x-.45*r,y-h*.59,x+.31*r,y-.72*h,.64,'#fffbe8b3');
    }
    grain(162,4,84,76,633);
    return;
  }

  const ink='#44322c',red='#8b4135';
  // Compact hand-lettered syllables on the photographed marker and notice.
  const syllables={
    관:['004043','2325','0555','7076','7393','171989'],
    산:['2005','2155','7076','7393','171989'],
    리:['015154040858','8089'],
    고:['117176','4348','0898'],
    인:['103041443515040110','7076','171989'],
    돌:['70101272','4244','0494','167677171979'],
    검:['00404315','4373','7075','1676791916'],
    은:['305061625333222130','0595','171979'],
    모:['1171751511','4548','0898'],
    루:['107072121474','0696','4649'],
    유:['305061625333222130','0696','3639','6669'],
    적:['0050','2055','2105','4373','7075','167679'],
    주:['1070','4004','4174','0696','4649'],
    의:['113142443515041211','0767','8089'],
    사:['3007','3267','7079','7494'],
    항:['2030','0242','13334435150413','6065','6383','46566859392746']
  };
  const word=(txt,x,y,sz,vertical,c,step)=>{
    [...txt].forEach((ch,k)=>{
      const a=x+(vertical?0:k*step),b=y+(vertical?k*step:0);
      for(const p of syllables[ch]){
        for(let i=2;i<p.length;i+=2)line(a+sz*p[i-2]/9,b+sz*p[i-1]/9,
          a+sz*p[i]/9,b+sz*p[i+1]/9,Math.max(.85,sz*.092),c);
      }
    });
  };
  const title=cave?'검은모루유적':'관산리고인돌';
  rect(157,0,80,88,'#faf6ec');
  rect(238,0,18,155,'#f4f1e9');
  rect(157,157,99,99,'#fbf7ee');
  if(cave)word(title,165,13,9.26,false,ink,11.5);
  else word(title,222,12,9.42,true,ink,11.21);
  word(title,241.4,26,9.7,true,red,14.3);
  word('주의사항',177,170,11.4,false,red,15.9);
  for(let j=0;j<10;j++){
    const x=216-4.67*j;
    for(let i=0;i<16-j%4;i++){
      const y=12+i*3.73;
      if(cave)rect(165+i*3.77,30+j*4.57,1.67+rnd(),1.3+.48*rnd(),'#51362691');
      else rect(x,y,1.23+rnd()*.82,1.65+rnd()*.97,'#925343a8');
    }
  }
  for(let j=0;j<5;j++){
    const y=191+j*9.66;
    rect(168,y,1.7,2.6,ink);
    for(let i=0;i<16-j%2;i++)rect(174+4.31*i,y-.15,2.48+rnd(),1.97+rnd(),'#54463ac7');
    for(let i=0;i<11-j%3;i++)rect(174+4.31*i,y+4.16,2.48+rnd(),1.48,'#54463a91');
  }
  for(let i=0;i<4;i++)rect(243,118+4.64*i,5,2.3,'#863f3aa2');
}
function paintPottery(g,lamps) {
  if(!lamps)potteryMaterials(g,0);
}
function paintPotteryEdge(g,lamps) {
  if(!lamps)potteryMaterials(g,1);
}
function paintPotteryGate(g,lamps) {
  if(!lamps)potteryMaterials(g,2);
}

// The projecting dark base and the curtain wall use the same restrained
// bronze as the early Yonggwang Street photograph. Each syllable is drawn
// locally so the fascia works on devices without Korean fonts.
function paintArts(g,lamps){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const circle=(x,y,r,w,c)=>{
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  box(1,1,254,254,lamps?'#010204':'#795f5e');
  // Low contrast granite joints continue behind the raised title.
  if(!lamps)for(let j=0;j<16;j++){
    box(3+j*16,2,15.63,57,['#826966','#806765','#806564'][j%3]);
    box(3+j*16,2,.58,57,'#947772');
  }
  for(const [dx,dy,c]of lamps?[[0,0,'#99531d']]:[[1,1.6,'#1e1310'],[0,.65,'#b27f44'],[0,-.45,'#f6d9a2']]){
    for(let i=0;i<8;i++){
      const x=9+30.6*i+dx,y=7+dy;
      const l=(a,b,u,v)=>line(x+.83*a,y+b*.93,x+.83*u,y+v*.93,2.18,c);
      const o=(a,b,r)=>circle(x+.83*a,y+b*.93,r*.873,2.24,c);
      const end=()=>o(12,22.6,4.57);
      const bar=()=>{l(1,11.4,24,11.4);l(12.5,11,12.5,17);};
      const tail=()=>{l(4,18.3,4,26.2);l(3,26.1,23.2,26.1);};
      const h=()=>{l(5,2,11,2);l(.6,6.4,15.4,6.4);o(8.1,12.7,4);l(8,19.3,8,23.3);l(.5,23.3,16,23.3);};
      const right=()=>{l(18.8,.5,18.8,27.5);l(18.5,12.5,24.6,12.5);};
      switch(i){
        case 0: // 평
          l(0,2.2,13,2.2);l(.3,12.2,13.2,12.2);l(3.7,2,3.7,12.2);l(9.4,2,9.4,12.2);
          l(15,4.5,21,4.5);l(15,10,21,10);l(21,.3,21,15.6);end();break;
        case 1: // 양
          o(7.3,7.5,5.55);l(17.6,.1,17.6,15.4);l(17.6,4.4,23,4.4);l(17.6,10.5,23,10.5);end();break;
        case 2: // 국
          l(3,1.6,21,1.6);l(20.2,1,20.2,8);bar();
          l(3,18.6,21,18.6);l(20.1,18,20.1,28);break;
        case 3: // 제
          l(1,4,13,4);l(7,4,6.4,12);l(6.4,11,1,22);l(6.4,11,12.6,22);
          l(11.4,11,16.6,11);l(16,1.5,16,26);l(21.7,0,21.7,27.6);break;
        case 4: // 문
          l(4,1.5,21,1.5);l(4,7.9,21,7.9);l(4,.5,4,9);l(21,.5,21,9);bar();tail();break;
        case 5:h();right();break; // 화
        case 6:h();l(20.4,.3,20.4,27.6);break; // 회
        case 7: // 관
          l(1,2.2,13.8,2.2);l(12.7,2,12.7,10.1);l(6.4,7.6,6.4,14);l(.1,14,15.2,14);
          l(18,.2,18,20.9);l(18,8.7,23,8.7);tail();break;
      }
    }
  }
  if(!lamps){
    g.font='bold 10px sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle='#3c2721';g.fillText('PYONGYANG INTERNATIONAL HOUSE OF CULTURE',146,45.7,203);
    g.fillStyle='#e4bd85';g.fillText('PYONGYANG INTERNATIONAL HOUSE OF CULTURE',145,44.5,203);
  }
  // Two arrangements of blinds, transoms and rooms, each seven panes.
  for(let j=0;j<2;j++){
    const y=64+62*j;
    box(3,y,250,58,lamps?'#020306':'#312c2f');
    for(let i=0;i<7;i++){
      const x=5+35*i;
      const on=(i+3*j)%7;
      const warm=on===1||on===2||on===5;
      const lit=warm?'#a37143':on===3?'#365460':'#070b0e';
      box(x,y+1,34,56,lamps?'#020407':j?'#90796e':'#89746a');
      box(x+.5,y+1,33,35,lamps?lit:['#66737b','#7f8989','#726f70','#8798a0','#596771','#a29485','#64737c'][on]);
      if(!lamps||warm){
        box(x+1,y+5,32,7,lamps?'#67432c':'#919b9b');
        box(x+2,y+10,10+2*on,24,lamps?'#76502f':j?'#6a7375':'#65737c');
        box(x+1,y+17,32,1,lamps?'#8b6640':'#60666c');
        for(let k=0;k<on+1;k++)box(x+28-3*k,y+10,1.3,26,lamps?'#5c3d26':'#888e8b');
      }
      box(x,y+7,34,1.2,lamps?'#070503':'#363437');
      box(x+1,y+36.4,33,2,lamps?'#030204':'#3a3437');
      box(x+1,y+40,33,.8,lamps?'#010303':'#9e8e84');
      box(x-.1,y,.9,58,lamps?'#050404':'#2b2526');
      if(!lamps)box(x+1,y,.76,57,'#978175');
    }
  }
  // A dark glazed door, a transom, fluted stone and a soffit light.
  box(2,189,252,65,lamps?'#06070a':'#383536');
  for(let i=0;i<4;i++){
    const x=5+25*i;
    box(x,192,23,56,lamps?i===1?'#845e35':'#654a34':'#52605f');
    box(x,197,23,22,lamps?'#795634':'#415154');
    box(x,208,24,1.4,lamps?'#21180f':'#2d3334');
    if(!lamps){
      line(x+1,221,x+22,215,2,'#758284');
      box(x,191,1.2,58,'#b7ae93');box(x+1,246,22,2,'#b8b3a2');
      box(x+(i%2?3:19),222,1.7,11,'#bebeb0');
    }
  }
  for(let i=0;i<12;i++){
    const x=110+6.9*i;
    if(!lamps){
      box(x,192,6.7,57,['#856c6a','#836865','#856b68','#7e6663'][i%4]);
      box(x,192,.56,57,'#a18980');
      for(let j=0;j<21;j++){
        const a=(i*7+j*11)%10;
        box(x+1+(i+j*2)%4,193+(i*7+j*3)%54,1+a*.17,.72,j%3?'#7b6262':'#8d726d');
      }
    }
  }
  box(197,191,54,58,lamps?'#895629':'#c2ab86');
  box(200,194,48,52,lamps?'#ffcb83':'#f5e2b8');
  box(203,198,42,44,lamps?'#fff3ca':'#f7edce');
  return true;
}

// Open book, disc and laurel from the 2006 library photograph.
// The green curtain wall behind them is divided on the mapped arc.
function paintArtsEdge(g,lamps){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const oval=(x,y,a,b,r,c,outline=0)=>{
    g.beginPath();g.ellipse(x,y,a,b,r,0,Math.PI*2);
    if(outline){g.lineWidth=outline;g.strokeStyle=c;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  };
  const poly=(p,c)=>{
    g.beginPath();g.moveTo(...p[0]);for(const q of p.slice(1))g.lineTo(...q);
    g.closePath();g.fillStyle=c;g.fill();
  };
  const ivory='#f8f6f0';
  box(1,1,254,254,lamps?'#020508':ivory);
  box(2,2,126,101,lamps?'#171006':ivory);
  for(const [dy,dark,light,page]of lamps?[[0,'#905624','#af7132','#875121']]:
    [[2.2,'#9e8b79','#a18e7d','#a99582'],[0,'#885131','#c79254','#d8a86c']]){
    // The lower edge of the outer ring opens around the date and the
    // single rising spray. The smaller inner disc sits behind the book.
    for(let j=0;j<36;j++){
      const arc=(i,v)=>[65+54*Math.cos(2.22+4.64*i/36),51+dy+v+19*Math.sin(2.22+4.64*i/36)];
      line(...arc(j,0),...arc(j+1,0),4.37,dark);
      line(...arc(j,-.82),...arc(j+1,-.82),2.77,light);
    }
    oval(65,51+dy,24.8,8.93,0,dark);
    oval(65,50+dy,24.8,8.22,0,light);
    oval(65,50.1+dy,7.75,2.7,0,dark);
    oval(65,50.9+dy,7.74,2,0,lamps?'#131007':ivory);
    for(const s of [-1,1]){
      const p=(x,y)=>[65+s*x,dy+y];
      poly([p(0,20),p(8,17),p(29,17),p(34,44),p(9.3,44),p(0,48)],dark);
      poly([p(0,19),p(7,16),p(28,16),p(33.6,42),p(9,42),p(0,45.8)],light);
      poly([p(.95,19.6),p(8,16),p(26,16),p(31.1,40.8),p(8.3,40.8),p(.95,44.1)],page);
      line(...p(0,19),...p(0,44),1.25,dark);
      line(...p(1,44),...p(7.6,40.8),1,dark);
      line(...p(7.6,40.8),...p(31.1,40.8),.89,dark);
    }
    line(46,85+dy,68,86+dy,1.83,dark);
    line(68,86+dy,90,83+dy,1.78,dark);
    line(90,83+dy,110,74+dy,1.71,dark);
    for(let j=0;j<6;j++){
      const u=51+j*8.5,v=85.8+dy-.178*j*j;
      const t=-.39-.072*j;
      oval(u+3,v-2.58,5.36,1.83,t,light);
      oval(u+2,v+2.44,5.02,1.66,t+.9,dark);
    }
    oval(103,77.8+dy,7.3,2.2,-.57,light);
    oval(107.4,74.1+dy,6.2,1.89,-.55,light);
    // Raised date on the lower arc, spaced as in the frontal view.
    const digits=[2,0,0,1,10,9,10,1,9];
    for(let j=0;j<digits.length;j++){
      const digit=digits[j],x=34+j*6.45,y=67.85+dy-(j-4)**2*.172;
      if(digit===10){oval(x+1.8,y+7.1,1,1,0,dark);continue;}
      const mask=[119,36,93,109,46,107,123,37,127,111][digit];
      for(const [bit,a,b,u,v]of [[1,0,0,4,0],[2,0,0,0,4],[4,4,0,4,4],[8,0,4,4,4],[16,0,4,0,8],[32,4,4,4,8],[64,0,8,4,8]])
        if(mask&bit)line(x+a,y+b,x+u,y+v,1.4,dark);
    }
  }
  if(!lamps){
    box(130,1,125,103,'#c8c2ba');
    for(let j=0;j<4;j++)for(let i=0;i<5;i++){
      const x=132+i*24.2,y=3+j*24.9;
      box(x,y,23.7,24.4,['#efede6','#f5f2ed',ivory,'#f8f5ed'][(3*i+5*j)%4]);
      box(x+.1,y+.1,23.7,.8,'#fffef9');
    }
  }
  // Glass reads blue in shade and pale green towards the lit edge.
  for(let j=0;j<3;j++)for(let i=0;i<8;i++){
    const x=5+30.84*i,y=108+j*26.72,a=(3*i+5*j)%11;
    const lit=a===1||a===3||a===6||a===9;
    box(x-1,y,31.82,27.05,lamps?'#04080a':'#376365');
    box(x+.4,y+.9,29.93,25.09,lamps?lit?'#598282':'#0b2227':a<4?'#6cb9b0':a<8?'#69a6a5':'#6dadaf');
    if(!lamps){
      poly([[x+1,y+23],[x+1,y+21],[x+29.4,y+9],[x+29.4,y+11]],'#81b8b5');
      box(x+26,y+1,3,25,'#639f9f');
      box(x,y+1,.48,25,'#a2cebf');
      box(x+1,y+25,29,.7,'#527e7c');
    }else if(lit){
      box(x+3,y+3,24,2,'#f0dd9c');box(x+1,y+14,29,12,'#355964');
    }
  }
  box(3,193,251,60,lamps?'#010405':'#657a79');
  for(let i=0;i<9;i++){
    const x=5+i*27.5;
    const lit=i===2||i===5||i===6||i===7;
    box(x,195,25.6,55,lamps?lit?'#887356':'#0e2329':'#445f64');
    box(x+1,196,24,36,lamps?lit?'#b9a97c':'#1b3338':i<5?'#516971':'#395862');
    if(lamps&&lit){
      box(x+1,196,24,36,i===5?'#a49367':i===7?'#876e4c':'#958968');
      box(x+1,200,4.6,22,'#736448');
      box(x+8,204,1.27,25,'#756a4d');
      box(x+5,198,16,1.9,'#ffdd97');
      box(x+9,203,9,1.14,'#d8bd8c');
      box(x+1,213,24,14,'#796746');
      box(x+15,215,8,5,'#625e49');
    }
    if(!lamps){
      box(x+2,224,22,.9,'#819697');box(x+.4,196,.76,53,'#c5c9bc');
      box(x+2,247,22,1.25,'#99a6a1');box(x+(i%2?20:3),220,1.7,10,'#c7cfbd');
      if(i<4)box(x+4,200,16,4,'#617d80');
    }
    box(x,210,26,1.7,lamps?'#161a1c':'#293a3e');
  }
  return true;
}

// The same two botanical motifs appear on the exhibition forecourt and
// vertical street panels. No image data is copied into the atlas.
function paintArtsGate(g,lamps){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const oval=(x,y,a,b,r,c)=>{
    g.beginPath();g.ellipse(x,y,a,b,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const disk=(x,y,r,w,c)=>{
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  box(1,1,254,254,lamps?'#010304':'#f7f1df');
  if(!lamps)for(let j=0;j<2;j++){
    const u=64+128*j;
    box(u-61,3,122,61,j?'#ecf2f4':'#e2eeef');
    box(u-59,43,118,19,j?'#edf2eb':'#e8efea');
    for(const s of [-1,1])for(let i=0;i<4;i++){
      const x=u+s*(10+8*i),y=56-i*1.6,t=-s*(1.06-.24*i);
      oval(x,y,16-i*1.2,3.1+i*.44,t,i%2?'#2f694b':'#507c45');
      line(x-Math.cos(t)*12,y-Math.sin(t)*12,x+Math.cos(t)*12,y+Math.sin(t)*12,.64,'#88a764');
    }
    if(!j){
      line(u-5,60,u-10,34,1.7,'#436531');line(u-10,35,u+9,19,1.5,'#63863f');
      line(u-7,46,u+24,27,1.34,'#354831');line(u-9,33,u-32,23,1.6,'#587843');
      for(const [x,y,r]of [[-32,23,9],[-13,24,10.9],[8,17,10.6],[25,30,9.7],[3,35,12.4],[-16,38,10.2]]){
        for(let k=0;k<5;k++){
          const a=k*Math.PI*.4-1.45;
          oval(u+x+r*.49*Math.cos(a),y+r*.47*Math.sin(a),r*.61,r*.4,a,['#974187','#b14b9e','#d05eaf','#af448d','#cf6cb6'][k]);
          oval(u+x+r*.4*Math.cos(a),y+r*.4*Math.sin(a),r*.4,r*.08,a,'#ea90c9');
        }
        oval(u+x,y+3,3,3.2,0,'#761550');oval(u+x,y+.1,1.9,1.4,0,'#ffd77d');
      }
    }else{
      for(const [x,y,r]of [[-35,35,10.6],[34,34,11.3],[-24,22,14],[25,21,14.2],[4,22,17],[-10,35,15],[12,36,12]]){
        for(let k=0;k<7;k++){
          const a=k*Math.PI*2/7;
          oval(u+x+r*.48*Math.cos(a),y+r*.47*Math.sin(a),r*.63,r*.49,a,k%2?'#b11e28':'#cc2732');
        }
        for(let k=0;k<6;k++){
          const a=k*Math.PI/3+.25;
          oval(u+x+r*.35*Math.cos(a),y+r*.35*Math.sin(a),r*.38,r*.45,a,k%2?'#f63941':'#dc2437');
          oval(u+x+r*.42*Math.cos(a),y+r*.42*Math.sin(a),r*.21,r*.05,a,'#fa8071');
        }
        oval(u+x,y,r*.29,r*.24,0,'#ad1921');oval(u+x+1,y-1,r*.15,r*.13,0,'#e74834');
      }
    }
  }else box(3,4,250,58,'#1b2223');
  // Five hand-stroked letter blocks on the entrance canopy.
  box(1,67,254,47,lamps?'#1a1e18':'#efece4');
  for(const [dx,dy,c]of lamps?[[0,0,'#5c899b']]:[[.85,1.1,'#a9b0ae'],[0,0,'#235474']]){
    for(let i=0;i<5;i++){
      const x=11+49*i+dx,y=72.5+dy;
      const l=(a,b,u,v)=>line(x+a,y+b,x+u,y+v,2.98,c);
      switch(i){
        case 0: // 옥
          disk(x+18,y+7.2,6.4,2.9,c);l(18,14.1,18,20.5);l(1,20.5,35,20.5);
          l(4,26,31,26);l(29.5,25.8,29.5,36);break;
        case 1: // 류
          l(5,2.5,31,2.5);l(30,2.1,30,11.1);l(5.2,9.7,31,9.7);l(6.4,9.6,6.4,18.7);l(5.2,17.3,31,17.3);
          l(1,23,35,23);l(12,23,12,36);l(24,23,24,36);break;
        case 2: // 전
          l(2,3,21,3);l(11.5,3,10.8,10);l(11,9,2,21);l(11,9,20,20);
          l(20,11,29,11);l(29,0,29,25);l(7.5,23,7.5,35);l(6,34,31.3,34);break;
        case 3: // 시
          l(13.4,2,12.5,15);l(12.7,13,2.5,30);l(12.7,13,23,30);l(30.5,.75,30.5,35.5);break;
        case 4: // 관
          l(1,3,19.3,3);l(18,2.5,18,14);l(9,10.2,9,18.5);l(0,18.5,22,18.5);
          l(26,.5,26,26);l(26,11.6,34,11.6);l(6,23.4,6,35.5);l(4.5,34,28.2,34);break;
      }
    }
  }
  // Strip glazing and pale ribs for the greenhouse bays and roof lights.
  for(let j=0;j<2;j++)for(let i=0;i<8;i++){
    const x=4+31*i,y=j?174:117;
    const glass=j?'#9ac2b1':i%3===1?'#52626e':'#455662';
    box(x-2,y,32,54,lamps?'#04060a':j?'#b7cabd':'#b3ad99');
    box(x,y+1,29.5,52,lamps?j?'#193736':i%4===1?'#584638':'#122333':glass);
    box(x+1,y+10,27.5,17,lamps?j?'#315049':'#19252b':j?'#a0cabb':'#53636d');
    box(x,y+28,29,1,lamps?'#040509':j?'#4d7e70':'#293c48');
    if(!lamps){
      box(x+.5,y+.7,28,.8,j?'#51796c':'#2f393f');
      box(x+1,y+50,28,1,j?'#73a397':'#485f6c');
      box(x-1.8,y,1,54,j?'#e5ede1':'#dcd2bc');
      line(x+2,y+24,x+27,y+14,.9,j?'#a6d1c7':'#5d707e');
    }
  }
  // Two pavement modules and one lamp lens.
  box(1,231,254,24,lamps?'#010202':'#918b86');
  if(!lamps)for(let i=0;i<9;i++)for(let j=0;j<2;j++){
    const x=4+22*i,y=232+10.4*j;
    box(x,y,21.16,9.68,['#ded9cd','#e3ded2','#dad6ce','#e7dfd1'][(i+j*3)%4]);
    box(x,y,21,.74,'#ede8de');
  }
  box(207,232,44,20,lamps?'#e7cc8e':'#e7dabe');
  box(210,234,38,16,lamps?'#fff5ce':'#fff5d3');
  return true;
}

// The gallery pictures and the small flower stamps are original drawings.
function atelierBrush(g,s){
  const rnd=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();};
  function line(p,c,w,closed=false){
    g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.lineTo(...p[i]);
    if(closed){g.closePath();g.fillStyle=c;g.fill();}
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
  }
  function inscription(text,x,y,h,max,c,font='"Noto Serif CJK KR", "Noto Serif CJK JP", "Malgun Gothic", "Apple SD Gothic Neo", serif' ){
    g.fillStyle=c;g.font='bold '+h+'px '+font;g.textBaseline='middle';g.textAlign='center';
    g.fillText(text,x,y,max);
  }
  function grit(x,y,w,h,n){
    for(let i=0;i<n;i++)rect(x+rnd()*w,y+rnd()*h,.6+rnd()*.72,.5+rnd(),rnd()>.52?'rgba(35,28,31,.16)':'rgba(255,255,244,.24)');
  }
  return {rnd,rect,dot,line,inscription,grit};
}

function paintAtelier(g,lamps){
  if(lamps)return;
  const {rnd,rect,dot,line,inscription,grit}=atelierBrush(g,603);
  const gold='#f1c164',green='#18463f',cream='#faf0d6';
  rect(0,0,256,256,'#e1dccc');grit(2,1,252,41,2100);
  line([[3,21],[27,2],[51,21],[27,40]],green,1,true);
  for(const s of [-1,1])for(let i=1;i<5;i++){
    dot(27+s*i*5,2+i*4,1.36,'#e5e0d1');
    dot(27+s*i*5,40-i*4,1.36,'#e5e0d1');
  }
  line([[15,18],[24,16],[22,8],[29,14],[39,12],[32,18],[34,20],[23,18]],gold,0,true);
  inscription('개성',27,24.6,10,24,gold);
  inscription('조선우표전시관',155,23,30,184,'#66452d');
  inscription('조선우표전시관',154,21.6,30,184,'#c29448');
  // Blue-grey mountain ink, cloud banks and pines on an unbleached ground.
  rect(2,46,132,112,'#eff0e5');
  for(let j=0;j<3;j++){
    const p=[[3,119],[3,76+j*12]];
    for(let i=0;i<=43;i++){
      const x=3+i*3,t=.16*i+j*2.08;
      p.push([x,69+j*16+10*Math.cos(t)+6*Math.sin(t*2.2)+rnd()*5]);
    }
    p.push([132,127],[3,127]);
    line(p,['#b2c1c0','#809a9f','#56767c'][j],0,true);
    for(let i=2;i<45;i++){
      const [x,y]=p[i];if(rnd()<.52)line([[x,y+1],[x+1,y+6],[x-3,y+12]],'rgba(25,41,61,.28)',.6);
    }
  }
  rect(2,118,132,40,'#d0dfd8');
  for(let i=0;i<51;i++)rect(3+rnd()*118,119+rnd()*34,3+rnd()*8,.6,'#9eb4af');
  for(let i=0;i<13;i++){
    const x=i>6?13+rnd()*30:107+rnd()*18,y=151-rnd()*26,h=10+rnd()*29;
    line([[x+2,y],[x-3,y-h*.56],[x,y-h]],'#3a4b46',1.7);
    for(let j=0;j<10;j++){
      const u=x+(rnd()-.5)*15,v=y-h+rnd()*h*.38;
      dot(u,v,2+rnd()*3,j%3?'#325657':'#45665d');
    }
  }
  dot(97,67,6.4,'#c65442');
  line([[61,139],[82,139],[75,142],[64,141]],'#67442f',0,true);
  line([[68,139],[68,126],[76,137]],'#fdf6dc',0,true);
  rect(12,63,5.8,7.6,'#ba4637');rect(13,65,3,2,'#f1d9c1');
  // Wild plum sprays.
  rect(138,46,117,113,'#f7f0d8');
  line([[152,158],[177,130],[182,105],[199,82],[213,67]],'#534537',5.4);
  for(const p of [[[180,110],[159,101],[147,82]],[[181,107],[211,107],[240,86]],[[195,88],[190,64],[178,55]],[[176,132],[202,127],[211,115],[238,121]]]){
    line(p,'#654c37',2.6);
    for(let i=0;i<19;i++){
      const [a,b]=p[1+i%(p.length-1)],x=a+18*rnd()-9,y=b+18*rnd()-9;
      const c=['#b73747','#ed8888','#b65151','#d86662'][i%4];
      if(i%7===0)line([[x-2,y+5],[x,y-9],[x+4,y-8],[x+3,y]],'#517356',0,true);
      else{
        for(let r=0;r<5;r++)dot(x+1.95*Math.cos(r*1.257),y+1.95*Math.sin(r*1.257),1.65,c);
        dot(x,y,.79,'#fbd48f');
      }
    }
  }
  rect(229,137,6.7,8,'#bc503a');dot(233,141,1.38,cream);grit(3,50,246,101,1800);
  // Perforated albums use only landscapes and plant motifs.
  rect(0,161,99,67,'#44352b');
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const x=5+i*31,y=165+j*30;
    rect(x,y,26,26,cream);
    for(let k=2;k<26;k+=4)for(const d of [0,26]){
      dot(x+k,y+d,1,'#44352b');dot(x+d,y+k,1,'#44352b');
    }
    rect(x+3,y+3,20,20,['#617d95','#6fa6a1','#a66455','#748257','#ce9b65','#86596e'][3*j+i]);
    for(let k=0;k<5;k++)dot(x+13+4*Math.sin(k*1.257),y+13+4*Math.cos(k*1.257),3.1,cream);
    dot(x+13,y+13,1.96,'#cb7528');
  }
  rect(102,163,59,64,'#d5e3d3');
  for(let i=0;i<3;i++){
    const x=111+i*20;
    line([[x,217],[x-3,204],[x+1,183],[x+3,175]],'#285169',1.4);
    line([[x-2,199],[x-6,197],[x-8,186],[x-5,189]],'#346375',0,true);
    line([[x,204],[x+5,201],[x+8,193],[x+4,194]],'#346375',0,true);
    dot(x+2,181,2.1,'#4e7b8a');
  }
  for(const y of [166,170,219,223])rect(102,y,59,1.6,'#3b6370');
  rect(165,161,91,68,'#314047');
  for(let i=0;i<55;i++){
    const x=178+rnd()*62,y=173+rnd()*24;
    dot(x,y,1+rnd()*8,i%3?'#424f49':'#566457');
  }
  line([[166,191],[212,199],[254,190],[254,195],[213,204],[166,195]],'#a9bdba',0,true);
  rect(0,230,256,26,'#f7e5c3');
  for(let i=0;i<32;i++){
    rect(3+8*i,232,5,22,'#784e34');rect(3+8*i,232,2,22,'#b68956');
  }
  rect(2,239,252,2,'#8a6346');
}


function paintAtelierEdge(g,lamps){
  const {rect,dot,line,inscription,grit}=atelierBrush(g,1972);
  if(lamps){
    rect(146,3,34,35,'#f9d88f');
    // A few occupied rooms and a glow above the glazed vestibule doors.
    for(const [x,w]of [[163,58],[224,24]]){
      rect(x,48,w,82,'#a58156');
      rect(x+2,48,w-5,58,'#cfad79');
      if(w<30)rect(x,78,w,3,'#20201a');
    }
    for(const x of [179,216]){
      rect(x,144,33,23,'#a78f6d');
      rect(x,170,33,36,'#52483b');
    }
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){
      if((i*5+j*3)%7===1)rect(94+i*19.5,147+j*20,11,10,'#a38256');
    }
    return;
  }
  rect(0,0,256,256,'#d1cfc3');
  rect(2,2,142,38,'#252624');
  inscription('자남산려관',73,15,20,123,'#debc76');
  inscription('JANAMSAN  HOTEL',73,31,8,112,'#c7b584');
  grit(183,2,70,38,1187);rect(146,3,34,35,'#fff8e3');
  // Aluminium, sheer drapes, a vent and a strip of reflected sky.
  for(let i=0;i<2;i++){
    const x=2+i*128;
    rect(x,43,124,93,'#5a6260');rect(x+2,45,120,89,'#ecece5');
    for(let j=0;j<3;j++){
      const l=x+[5,33,94][j],w=[25,58,24][j],a=g.createLinearGradient(l,48,l+12,131);
      a.addColorStop(0,'#8299ab');a.addColorStop(.25,i?'#608093':'#839aa1');a.addColorStop(1,i?'#394b54':'#596967');
      rect(l,48,w,83,a);
      if(i===1&&j===0){
        rect(l,49,w,82,'#172730');
        line([[l,48],[l+15,61],[l+15,129],[l,131]],'#51646c',1,true);
        line([[l+1,48],[l+16,59],[l+16,130],[l+1,131]],'#d4d5d1',2);
      }else{
        for(let k=1;k<w-1;k+=3){
          const a=Math.sin(k*2.95+i*1.9),left=j<=1?k<w*(i?.45:.66):true;
          if(!left)continue;
          rect(l+k,50,2.7,80,'rgba(218,226,214,'+(.24+a*.146)+')');
        }
        line([[l,83],[l+w,64],[l+w,76],[l,95]],'rgba(249,251,252,.13)',0,true);
        if(j!==1)rect(l,78,w,2.8,'#e3e5df');
      }
    }
    rect(x+1,133,121,1.6,'#a0a29e');
  }
  for(const i of [0,2]){
    const x=3+i*86,w=i===2?78:80;
    rect(x,140,w,86,'#aea99e');rect(x+1,141,w-2,84,'#dbdcd6');
    for(let j=0;j<2;j++){
      const l=x+4+(w*.5-2.5)*j;
      rect(l,144,w*.5-5,78,['#4f626c','#71818a','#3f554d'][i]);
      rect(l,144,w*.5-5,23,['#617281','#93a2aa','#6a7d7b'][i]);
      rect(l,167,w*.5-5,2.8,'#ccd1d0');
      rect(l+1,171,3,49,'rgba(234,235,223,.3)');
      line([[l+2,193],[l+w*.5-7,180],[l+w*.5-7,186],[l+2,200]],'rgba(232,238,237,.19)',0,true);
      if(i===2)rect(l,207,w*.5-5,2.1,'#c2cec0');
    }
  }
  // A separate four by four repeat keeps the number and scale of
  // the openings in distant views even on very long walls.
  rect(88,139,81,88,'#ede9df');
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    const x=90+i*19.5,y=143+j*20;
    rect(x,y+.25,19.5,1.24,'#d9d6ce');
    rect(x+3.4,y+3.92,12.8,11.64,'#cac8c1');
    rect(x+4,y+4.4,11.4,10.13,(i+j*3)%3?'#65747b':'#819096');
    rect(x+9.36,y+4.23,.86,10.34,'#d9d7d2');
    rect(x+4,y+7.32,11.4,.84,'#c5c3bd');
    rect(x+3.1,y+15.61,13.3,.76,'#fffef5');
  }
  rect(0,230,256,26,'#c6c5bc');
  for(let i=0;i<8;i++){
    const x=17+i*31.8;
    line([[x-14,233],[x-7,239],[x+7,239],[x+14,233],[x+9,244],[x+3,245],[x+2,252],[x-2,252],[x-3,245],[x-9,244]],'#969891',0,true);
    line([[x-13,232],[x-6,237],[x+6,237],[x+13,232],[x+8,241],[x+1,242],[x,250],[x-1,242],[x-8,241]],'#f6f4ea',0,true);
    dot(x,236,4.14,'#eeece3');dot(x+1,236,1.77,'#b3b2a8');
  }
}

function paintAtelierGate(g,lamps){
  if(lamps)return;
  const {rect,dot,line,grit}=atelierBrush(g,2012);
  rect(0,0,256,256,'#f2efe4');
  // Sixteen glazed round rolls over staggered pans. Direction is down the fall.
  for(let i=0;i<16;i++){
    const x=4+i*15.5;
    for(let j=0;j<6;j++){
      const y=2+j*21;
      const tone=183+(i*17+j*7)%31;
      rect(x,y,15.8,21,'rgb('+tone+','+(tone+3)+','+(tone+4)+')');
      rect(x,y+17.6,15.8,2.8,'#a6aba9');
      rect(x,y+17,15.8,1.1,'#f3f8f8');
      rect(x,y,1,21,'#818e8d');
      rect(x+1,y,4.5,21,'#74807f');
      rect(x+3.2,y,5.6,21,'#d5dcdc');
      rect(x+5.1,y,2.47,19,'#ffffff');
      rect(x+3,y+19,5.7,1.9,'#a1adaa');
    }
  }
  grit(5,5,245,118,2300);
  rect(2,131,252,27,'#bdb8ab');
  for(let i=0;i<16;i++){
    const x=12+i*15.5;
    rect(x-6,138,12.5,18,'#f4f2e7');rect(x-6,152,12,3,'#d7d7cc');
    rect(x-7,132,15,6,'#577373');
    dot(x,136.4,4.95,'#3e6166');dot(x,136,3.67,'#749496');dot(x,136,1.32,'#adc1bd');
  }
  rect(0,161,256,32,'#8f928b');
  for(let i=0;i<16;i++){
    const x=4+i*15.56;
    rect(x,163,11.5,29,'#c1c1b8');
    rect(x+1.75,163,8.2,29,'#ebeae0');
  }
  rect(0,197,136,59,'#d8d3c4');grit(3,198,131,56,347);
  for(const s of [-1,1]){
    dot(68+s*28,237,3.3,'#4f514a');dot(68+s*28,236.3,2.54,'#323731');
    line([[68,220],[68+s*18,232],[68+s*12,231],[68,237]],'#61767f',0,true);
    line([[68,226],[68+s*13,232],[68,233]],'#bcc9c3',0,true);
  }
  dot(68,231,4.1,'#879998');
  // Soft grey veining for the entrance lintel and porch.
  rect(140,197,116,59,'#ddd8cf');
  for(let i=0;i<15;i++){
    const x=143+i*7;
    line([[x,197],[x+3,213],[x-1,221],[x+7,230],[x+5,253]],'rgba(127,113,91,.23)',.69);
  }
  grit(143,199,110,52,790);
}
