// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintWestern:cell===8?paintWesternEdge:cell===9?paintWesternGate
    :cell===10?paintSonghwa:cell===11?paintSonghwaBays:cell===12?paintSonghwaRoad
    :cell===13?paintHeritageStone:cell===14?paintHeritageEdge:cell===15?paintHeritageGate:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// The two roof boards at Kumgwang read from the right. Only the title
// strokes are redrawn. Faint marks on the post boards suggest missing ink.
function paintWestern(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#4c3e32');
  if(lamps)return;
  let s=1849;
  const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  const brush=(pts,c,w)=>{
    g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);
    g.lineCap='round';g.lineJoin='round';g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const dot=(x,y,r,c,ry=r)=>{
    g.beginPath();g.ellipse(x,y,r,ry,0,0,2*Math.PI);g.fillStyle=c;g.fill();
  };
  function flower(x,y,r) {
    g.save();g.translate(x,y);g.scale(r/27,r/27);
    dot(0,0,27,'#3e4338');dot(0,0,26,'#c9a966');dot(0,0,24,'#336361');
    for(let i=0;i<8;i++){
      g.rotate(Math.PI/4);
      dot(0,-15,6.4,'#252e2b',9);dot(0,-15,5.6,'#d4b275',7.7);
      dot(0,-14.8,4.1,'#9b453a',7.2);dot(0,-14.8,2.81,'#ae6855',4.7);
      brush([[-2,-15],[0,-20],[2,-15]],'#ebc798',1.2);
      dot(8,-19,1.5,'#a1b497');
    }
    dot(0,0,10.2,'#e5c07a');dot(0,0,8,'#30504c');
    for(let i=0;i<8;i++){dot(0,5.7,.95,'#e1c38e');g.rotate(Math.PI/4);}
    dot(0,0,3,'#cd9564');g.restore();
  }

  // 大雄寶殿
  rect(2,2,156,46,'#654536');rect(4,4,152,42,'#c1aa7a');
  rect(5,5,150,40,'#413831');rect(6,6,148,38,'#625746');rect(7,7,146,36,'#262722');
  const words=[
    [
      [[4,4],[19,3],[18,10],[4,10]],[[5,5],[5,16],[4,25],[1,32]],
      [[8,12],[9,23]],[[15,12],[15,22]],[[6,17],[18,16]],[[5,23],[19,22]],
      [[11,25],[6,30]],[[14,25],[17,29]],[[22,4],[28,3],[28,10],[31,11],[33,8]],
      [[23,3],[22,10],[19,14]],[[21,15],[31,14],[29,21],[24,28],[18,31]],
      [[22,17],[25,22],[30,27],[35,29]]
    ],
    [
      [[15,1],[18,4]],[[4,4],[2,10]],[[4,6],[32,5],[30,9]],
      [[5,10],[14,9]],[[10,10],[10,18]],[[5,14],[14,13]],[[4,19],[15,17]],
      [[21,8],[17,12]],[[20,10],[29,10]],[[17,14],[31,13]],[[24,10],[24,17]],
      [[19,15],[19,18],[29,17],[29,15]],[[9,21],[9,28],[26,27],[26,20],[9,21]],
      [[11,23],[25,22]],[[11,25],[25,24]],[[14,29],[5,32]],[[21,29],[30,32]]
    ],
    [
      [[1,9],[13,8]],[[9,3],[7,15],[1,26]],[[11,16],[6,27],[13,24]],[[11,21],[15,28]],
      [[20,2],[17,11],[13,16]],[[17,10],[17,33]],[[24,2],[27,7]],
      [[17,10],[33,9]],[[25,9],[25,29]],[[18,16],[31,15]],[[17,22],[31,21]],[[17,29],[34,28]]
    ],
    [[[2,14],[31,11]],[[17,1],[16,14],[12,23],[6,28],[1,31]],[[17,14],[22,20],[27,26],[34,29]]]
  ];
  for(const [i,traces]of words.entries()){
    g.save();g.translate(9.7+35.4*i,9);g.transform(.93,-.018,-.032,.96,0,0);
    for(const pts of traces){
      const w=i===3?3.38:i===1?1.5:2.06;
      brush(pts,'#dfd5b8',w);
      brush(pts.slice(0,2),'#e2d5b3',w+.38);
    }
    g.restore();
  }
  rect(160,3,23,112,'#694634');rect(162,4,19,109,'#242129');
  for(let i=0;i<5;i++){
    const y=9+i*20;
    for(let j=0;j<9;j++){
      const x=167+rand()*6,v=y+rand()*10;
      dot(x,v,.45+rand(),j%2?'#a29b90':'#c5c0b3',.85+rand()*2.3);
    }
  }
  rect(185,3,66,66,'#3b594d');flower(218,36,30.6);
  rect(184,71,68,43,'#56382b');
  for(let i=0;i<3;i++){
    const x=197+21*i;
    dot(x,82,9.5,'#362a22');dot(x,82,8.2,'#af9d79');dot(x,82,6.9,'#574836');
    dot(x,82,4.3,'#85735e');dot(x,82,1.64,'#cdbd95');
    flower(x,101,9.3);
  }

  for(const [x,w,n]of [[4,68,2],[77,79,2]]){
    const dark=x===4;
    rect(x-1,50,w+2,122,'#4b3022');
    rect(x,52,w,118,dark?'#503835':'#94563e');
    const step=w/n;
    for(let j=0;j<n;j++){
      const u=x+j*step;
      rect(u+1,54,step-2,114,dark?'#70483b':'#816047');
      rect(u+3,57,step-6,88,dark?'#ab7751':'#dcc49a');
      for(let i=0;i<(dark?8:9);i++){
        const v=u+3+i*(step-6)/(dark?8:9);
        rect(v,57,1.22,87,dark?'#5a3a32':'#493f33');
        rect(v+1.13,57,.68,87,dark?'#c38b57':'#a3906f');
      }
      for(let i=0;i<(dark?9:18);i++){
        const v=57+87*i/(dark?9:18);
        rect(u+3,v,step-6,.77,dark?'#835438':'#655744');
      }
      for(let i=0;i<4;i++)rect(u+2,56+29.3*i,step-4,2,dark?'#4e3631':'#765539');
      rect(u+3,147,step-6,17,dark?'#323b35':'#653e31');
      if(dark)flower(u+step/2,155,6.5);
      else rect(u+6,150,step-12,10,'#875745');
      for(const v of [57,139]){
        rect(j?u+step-8:u,v,8,3.15,'#352c2c');
        dot(j?u+step-5:u+5,v+1.5,.72,'#ab9273');
      }
      dot(j?u+4:u+step-4,117,2.59,'#382f29',3.42);
      dot(j?u+4:u+step-4,117.65,1.31,'#a2734e',1.71);
    }
  }
  rect(160,118,94,54,'#995143');
  for(let i=0;i<334;i++){
    const x=161+rand()*90,y=120+rand()*48;
    rect(x,y,rand()*1.28,Math.min(169-y,rand()*18+.8),i%4?'#582c2d4b':'#ece1c55a');
  }
  for(const [y,h]of [[176,33],[214,36]]){
    rect(2,y-1,156,h+2,'#332b22');rect(4,y,152,h,y===176?'#42544c':'#924938');
    const v=y+h*.5;
    for(const s of [-1,1]){
      rect(4,v+s*(h*.5-3),152,1.26,'#d4aa69');
      rect(4,v+s*(h*.5-6),152,1.26,'#92a17f');
      g.save();g.translate(80,v);g.scale(s,s);
      for(let k=0;k<3;k++){
        const a=8-k*4;
        brush([[14,1],[22,a],[37,1],[49,-a],[63,1],[56,a],[48,0],[55,-3.5]],
          ['#d3b06d','#452c22','#ac6855'][k],k===0?3.2:2);
      }
      for(let k=0;k<3;k++)dot(27+k*4,-5,1.38,'#ecd09a');
      g.restore();
    }
    flower(80,v,h*.46);
  }
  rect(160,174,94,78,'#315b54');
  for(let k=0;k<5;k++){
    const x=173+k*17;
    const y=k%2?224:206;
    brush([[x,244],[x-7,233],[x-7,220],[x,y]],'#d2bf87',2);
    dot(x,y,10,'#333e34',21);dot(x,y,8,'#b59760',19);
    dot(x,y,6,'#994935',16);dot(x,y,3.5,'#d4ad79',10);
    dot(x,y,1.68,'#803a31',6.25);
  }
  for(const [x,y]of [[181,193],[216,193],[207,238]])flower(x,y,9.6);
  for(let i=0;i<2260;i++)rect(3+rand()*248,4+rand()*246,rand()*1.23,.26+rand(),i%3?'#38211626':'#fff0ca28');
}

// Six courses of charcoal tile, random rubble, the earthen court, weathered
// pine and limewash. Every patch has at least two pixels of painted gutter.
function paintWesternEdge(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#746354');
  if(lamps)return;
  let s=1848;
  const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  const row=(pts,c,w)=>{
    g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  rect(1,1,131,130,'#777571');
  for(let i=0;i<6;i++){
    const x=4+i*21;
    const h=g.createLinearGradient(x,0,x+21,0);
    for(const [u,c]of [[0,'#555656'],[.23,'#8b8c86'],[.37,'#7c7c76'],[.45,'#424543'],
      [.52,'#555651'],[.65,'#b0aea1'],[.72,'#c9c6b5'],[.88,'#6c6c65'],[1,'#41433e']])h.addColorStop(u,c);
    rect(x,1,21.4,130,h);
    for(let j=0;j<5;j++){
      const y=4+j*24.8;
      rect(x,y,21,24.6,j%2?'#48291919':'#41452b09');
      if(rand()>.59)rect(x,y,21,24.7,'#63764e28');
      row([[x,y+17],[x+5,y+19],[x+9.2,y+17]],'#39393298',1.3);
      row([[x,y+16],[x+5,y+18],[x+9.2,y+16]],'#cac7ae7c',.9);
      row([[x+10,y+8],[x+15,y+7],[x+20.4,y+8]],'#292a2bc3',1.66);
      row([[x+11,y+7],[x+15,y+5.9],[x+20.4,y+7]],'#d1cdbb9f',1.2);
    }
  }
  rect(133,2,120,128,'#695e51');
  g.save();g.beginPath();g.rect(133,2,120,128);g.clip();
  for(let j=0;j<6;j++){
    const y=4+j*20.7;
    let x=135-rand()*19;
    while(x<252) {
      const w=14+rand()*29,h=18.6+rand()*1.93;
      const a=x+w,b=y+h;
      const pts=[[x+1,y+h*.41],[x+2,y+2],[x+w*.29,y+.3],[a-4,y+1.2],
        [a-.2,y+rand()*8+5],[a-1,b-2],[a-w*.27,b],[x+3,b-1],[x+1,y+h*.41]];
      row(pts,'#504537',1.12);
      g.fillStyle=['#ab9b88','#b4a898','#cabba6','#a5967e','#998e7b','#b0a38e'][Math.floor(rand()*6)];
      g.fill();
      row(pts.slice(1,4),'#e5dccc96',1.42);
      row(pts.slice(5,8),'#716453',1.55);
      if(rand()>.49)row([[x+w*.48,y+.8],[x+w*.65,y+5],[x+w*.51,y+8]],'#65554676',1.12);
      x=a+.2;
    }
  }
  g.restore();
  rect(2,132,130,121,'#ddc49d');
  for(let i=0;i<4970;i++){
    const x=4+rand()*123,y=134+rand()*114;
    rect(x,y,rand()*2.56+.3,rand()*1.7+.16,['#604a303e','#faf0c445','#7154353c','#c5a47f5c'][i%4]);
  }
  for(let i=0;i<51;i++){
    const x=6+rand()*118,y=137+rand()*105;
    g.beginPath();g.ellipse(x,y,rand()*1.83+.5,.8,rand()*1.4,0,2*Math.PI);
    g.fillStyle='#73644ba0';g.fill();
  }
  rect(133,132,120,60,'#c6ae90');
  for(let j=0;j<5;j++){
    const y=134+j*11;
    rect(133,y,120,1.04,'#6f5744');rect(133,y+1.12,120,.88,'#dac9ae');
    if(j%2)rect(133,y+2,120,8,'#9e735329');
    for(let i=0;i<30;i++){
      const x=135+rand()*109;
      rect(x,y+1+rand()*9,Math.min(251-x,rand()*76),rand()*1.03,i%2?'#58382442':'#f7eacd57');
    }
    const x=152+rand()*82;
    for(let i=0;i<2;i++){
      g.beginPath();g.ellipse(x,y+6,4+i*7,1.2+i*1.35,.05,0,Math.PI*2);
      g.strokeStyle='#655445a6';g.lineWidth=.91;g.stroke();
    }
  }
  rect(133,193,120,60,'#e4dac1');
  for(let i=0;i<213;i++){
    const x=135+rand()*115,y=195+rand()*53;
    rect(x,y,rand()*1.17,Math.min(250-y,rand()*14),i%2?'#8d72634a':'#fffbe050');
  }
  for(let i=0;i<4500;i++){
    const x=3+rand()*246,y=4+rand()*246;
    rect(x,y,.28+rand()*1.64,.2+rand()*1.39,i%3?'#4d372533':'#fbf2df66');
  }
}

// Manse Pavilion. The dragon and instrumentalist on the ceiling are small
// new interpretations of the subjects recorded in the architectural text.
function paintWesternGate(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#633d32');
  if(lamps)return;
  let s=1851;
  const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
  const line=(pts,c,w)=>{
    g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);
    g.lineCap='round';g.lineJoin='round';g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const dot=(x,y,r,c,ry=r)=>{
    g.beginPath();g.ellipse(x,y,r,ry,0,0,2*Math.PI);g.fillStyle=c;g.fill();
  };
  // 石崇山金剛寺
  rect(2,2,252,48,'#7c3e2e');rect(4,4,247,44,'#c6a461');rect(5,5,245,42,'#47372d');
  rect(6,6,243,40,'#816347');rect(7,7,241,38,'#202c36');
  const words=[
    [[[16,2],[16,13]],[[6,8],[28,6]],[[2,15],[33,12]],[[4,21],[32,19]],
      [[23,15],[23,30],[17,28]],[[10,24],[14,28]]],
    [[[3,5],[3,31]],[[3,5],[22,4],[22,30],[17,28]],
      [[8,8],[11,13]],[[17,7],[14,13]],[[5,15],[20,14]],
      [[12,15],[12,25]],[[7,18],[7,25],[17,24],[17,18]],
      [[26,10],[26,23]],[[31,2],[31,30],[27,28]]],
    [[[17,1],[9,10],[1,14]],[[18,3],[25,8],[34,11]],[[10,13],[24,12]],
      [[17,13],[17,30]],[[6,19],[29,17]],[[8,23],[12,27]],[[26,21],[22,27]],[[3,31],[31,29]]],
    [[[4,12],[4,28],[29,26]],[[17,3],[16,27]],[[30,10],[30,30]]],
    [[[7,4],[7,10],[26,9],[26,4]],[[16,1],[16,9]],[[5,13],[3,18]],[[4,14],[30,13],[28,16]],
      [[10,18],[24,17]],[[5,23],[30,21]],[[17,22],[17,31],[13,29]],[[10,25],[4,30]],[[23,24],[30,29]]],
    [[[3,7],[31,4]],[[15,6],[10,17],[2,25]],[[11,16],[11,31]],
      [[11,17],[29,15],[28,30]],[[11,29],[27,28]]]
  ];
  for(const [i,traces]of words.entries()){
    g.save();g.translate(11+39.7*i,9);g.transform(1.03,-.012,-.074,1,0,0);
    for(const p of traces){
      const w=i===3||i===5?3.35:i===1||i===4?2.06:2.66;
      line(p,'#8c7452',w+.96);line(p,'#dec491',w);
      line(p.slice(0,2),'#e7cba0',w+.19);
    }
    g.restore();
  }
  rect(2,52,121,57,'#8a5244');rect(4,54,117,53,'#71817c');
  for(let i=0;i<11;i++){
    const x=4+10.64*i;
    rect(x,54,10,53,['#8d9d94','#a1aba2','#95a39e','#a2a99d'][i%4]);
    rect(x+1,54,.74,53,'#babaaa');
    for(let j=0;j<20;j++){
      const y=55+rand()*49;
      rect(x+1+rand()*8,y,.56+rand(),Math.min(106-y,rand()*16),j%2?'#5b594646':'#e1dac94f');
    }
  }
  rect(124,52,129,57,'#863d33');rect(126,54,125,53,'#9a4b40');
  for(let i=0;i<11;i++)rect(127+i*11,55,1,51,'#63372b66');
  for(const x of [158,219]){
    dot(x,80,17.5,'#54342e');dot(x,80,16.4,'#c5a878');dot(x,80,14.3,'#987e56');
    g.save();g.translate(x,80);
    for(let i=0;i<8;i++){
      g.rotate(Math.PI/4);dot(0,8,3.42,'#4c614d',5);dot(0,9,2.46,'#d8c189',4);
    }
    dot(0,0,5.3,'#794736');dot(0,0,3.44,'#e6d4a8');g.restore();
  }
  rect(2,111,134,141,'#432d25');rect(4,113,130,137,'#c39856');
  rect(6,115,126,133,'#944536');rect(9,118,120,127,'#736444');rect(11,120,116,123,'#385752');
  for(let i=0;i<21;i++){
    const x=23+rand()*90,y=129+rand()*102;
    const a=Array.from({length:22},(_,k)=>[x+k*.39*Math.cos(k*.38),y+k*.24*Math.sin(k*.38)]);
    line(a,i%2?'#789d86':'#bd915a',1.4);
  }
  const spine=[];
  for(let i=0;i<=86;i++){
    const t=i*.119-.12,r=17+.382*i;
    spine.push([66+Math.cos(t)*r,180+Math.sin(t)*r]);
  }
  const tail=[[32,149],[39,140],[48,127],[36,133],[23,128],[30,141],[22,151]];
  line(tail,'#422920',4);line(tail,'#bd6942',2.8);
  for(const [w,c]of [[17,'#342e26'],[15,'#9b5531'],[12,'#d0a656'],[7,'#dbae64']])line(spine,c,w);
  for(let i=2;i<85;i++){
    const [x,y]=spine[i];
    const t=i*.119-.12;
    line([[x-4*Math.cos(t),y-4*Math.sin(t)],[x+2*Math.cos(t-.8),y+2*Math.sin(t-.8)],[x+5*Math.cos(t),y+5*Math.sin(t)]],i%2?'#856636':'#f2d78a',1.3);
  }
  line([[85,184],[98,177],[96,165],[108,156]],'#ddba64',4);
  for(const [u,v]of [[117,149],[118,158],[112,164]])line([[107,157],[u,v]],'#f1d181',1.82);
  const shape=(a,c)=>{
    g.beginPath();g.moveTo(...a[0]);for(const p of a.slice(1))g.lineTo(...p);
    g.closePath();g.fillStyle=c;g.fill();g.strokeStyle='#49352b';g.lineWidth=1.16;g.stroke();
  };
  const fire=[[77,180],[91,178],[87,170],[98,163],[82,165],[89,154],
    [73,161],[64,145],[60,157],[49,152],[55,164],[47,167],[62,179]];
  shape(fire,'#a44735');
  line([[67,171],[76,166],[86,168],[79,171],[86,174]],'#d08e4c',2.21);
  for(const pts of [
    [[68,168],[75,157],[76,149],[85,143]],
    [[63,165],[56,157],[54,149],[44,144]],
    [[76,152],[73,147]],[[55,154],[49,154]]
  ]){
    line(pts,'#403429',3.8);line(pts,'#e5c478',1.88);
  }
  shape([[41,194],[54,193],[65,181],[71,178],[68,189],[57,198],[46,198]],'#c6974c');
  shape([[48,187],[53,190],[69,177],[54,190],[52,194],[51,192],[49,194]],'#f4d29c');
  shape([[49,183],[53,191],[58,183]],'#fff0b8');
  shape([[58,174],[62,165],[76,164],[76,173],[87,177],[78,182],
    [80,190],[69,182],[61,182],[50,187],[43,183],[45,176],[51,176]],'#d9a654');
  line([[47,181],[56,182],[68,176],[77,178]],'#793323',2.26);
  shape([[58,169],[63,177],[69,176],[73,169],[66,172]],'#f9e0a1');
  dot(64,174,2.2,'#251d15');dot(63.6,173.7,.76,'#cee2ca');
  line([[56,166],[62,169],[74,164]],'#833329',2.54);
  dot(48,179,1.66,'#502e23',1.16);
  line([[50,178],[38,171],[42,164],[31,163],[29,170]],'#f0d28e',1.48);
  line([[58,189],[44,198],[38,210],[25,206],[28,201]],'#eacc8e',1.46);
  for(let i=0;i<3;i++)line([[56+i*3,195],[58+i*4,201],[55+i*5,206]],'#bf603b',1.89);
  dot(34,187,6.16,'#a54534');dot(33,186,3.92,'#ecca87');

  rect(137,111,117,75,'#533322');rect(139,113,112,71,'#b98444');
  rect(141,115,108,67,'#934031');rect(144,118,102,61,'#6d8272');
  for(let i=0;i<3;i++){
    const y=139+i*8;
    line([[147,y-3],[163,y],[173,y-5],[181,y+2],[197,y+4],[214,y+18],[232,y+9],[243,y+12]],
      ['#e5cb92','#a55035','#50615a'][i],2.65);
  }
  dot(197,129,6.3,'#292721',6.9);dot(194,133,5,'#e0bc90',5.72);
  line([[196,140],[209,146],[205,158],[214,167],[189,166],[180,173]],'#4a3730',11.8);
  line([[196,140],[209,146],[205,158],[214,167],[189,166],[180,173]],'#b0523b',9.76);
  line([[201,145],[186,146],[180,156]],'#d2b36e',7.43);
  dot(192,156,10.3,'#55402c',8.7);dot(192,156,8.76,'#e0b270',7);
  line([[192,156],[222,128]],'#4e3425',4.5);line([[187,161],[223,128]],'#ecc673',1.8);
  line([[212,143],[214,154],[202,161]],'#dbbc83',5.76);
  dot(211,141,3.6,'#ddb88c');dot(190,155,2.92,'#ba855d');
  shape([[203,161],[214,159],[225,167],[216,169],[232,174],
    [218,175],[205,168],[186,170],[179,174],[176,169],[189,162]],'#ae503b');
  line([[216,167],[211,165],[199,167],[188,166]],'#e3bd78',1.7);
  line([[216,171],[208,168],[192,169]],'#5b583e',1.43);
  line([[198,140],[203,143],[210,151]],'#e6c787',1.97);
  line([[195,132],[189,131]],'#46372d',.91);dot(191,135,1,'#88342c',.42);
  line([[197,126],[201,122],[206,125]],'#322723',2.61);
  rect(137,189,116,63,'#a2805d');
  for(let i=0;i<480;i++){
    const x=139+rand()*110,y=191+rand()*57;
    rect(x,y,Math.min(251-x,rand()*89),.26+rand()*1.45,['#4a322637','#ffdfa430','#3b352e20'][i%3]);
  }
  for(let i=0;i<2300;i++)rect(4+rand()*247,4+rand()*244,rand()*1.16,.37+rand(),i%3?'#37271d37':'#f4e4c639');
}

// The leaf-shaped crown, rounded balconies and the stepped block use
// different window rhythms. Only small clusters light up after dark.
function paintSonghwa(g,lamps){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,a,b,w,c)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();};
  let seed=4989;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const warm=()=>['#ffdfa1','#ffc875','#f5bf86','#ffebbe','#ffe9c6'][Math.floor(5*rand())];
  if(!lamps)box(1,1,254,254,'#deded7');
  for(let j=0;j<8;j++){
    const y=4+j*16;
    if(!lamps){
      box(2,y,148,16,'#dee7e7');box(2,y,148,1.2,'#afbfc6');
      box(2,y+1.45,148,10.77,'#192c43');
      box(2,y+11.8,148,1.15,'#f3f7f4');
    }
    for(let i=0;i<8;i++){
      const x=4+i*18;
      const shine=rand()<.186,glow=warm();
      if(!lamps){
        box(x,y+2.29,17,8.8,['#425d78','#324c68','#31455e','#3d5165'][Math.floor(rand()*4)]);
        box(x+.8,y+2.9,15.5,6.6,['#2f435d','#2c4663','#547185','#40586e'][Math.floor(rand()*4)]);
        box(x+10,y+2.79,1.1,7.1,'#798fa1');
        box(x,y+6.86,18,4.21,'#1c365692');box(x,y+6.39,18,.77,'#93a7b9');
        box(x+.5,y+7.1,.69,4.0,'#8496a966');
      }else{
        rand();rand();
        if(shine)box(x+1,y+3.13,i%3?7:14,5.19,glow);
      }
    }
    for(let i=0;i<3;i++){
      const x=152+i*17;
      if(!lamps){
        box(x,y,17,16,i===1?'#84b5c9':'#a2cedc');
        box(x,y,2.5,16,'#c8e2e8');box(x+3,y,1,16,'#648ca8');
        box(x+5.3,y+2.69,9.74,9.21,'#60829a');
        box(x+5.56,y+3.09,9.13,7.74,'#293f55');
        box(x+11.02,y+3.18,.95,7.4,'#8aa4b7');
        box(x+5.39,y+11.91,10,1,'#bcd9df');
      }else if((i*7+j*3)%11<3)box(x+6,y+3,8,7.14,'#f5c287');
    }
    if(!lamps){
      box(207,y,22,16,'#e4e4df');box(210,y+2.9,15.8,9.14,'#879eaa');
      box(210.6,y+3.7,14.6,7.33,'#32465e');box(217,y+3.7,1,7.42,'#90a2a8');
    }else if(j===1||j===6)box(211,y+3.7,13,6.7,'#fbe1ac');
  }
  if(!lamps){
    box(232,2,22,132,'#fcf8f0');
    box(234,3,3,130,'#dee2df');box(249,3,3,130,'#d0d3d2');
  }else for(let i=0;i<128;i++){
    const t=i/128,v=.07+.93*t*t;
    box(233,4+i,20,1.31,'rgba(255,210,131,'+v+')');
  }
  for(let j=0;j<5;j++){
    const y=136+j*23;
    for(let i=0;i<5;i++){
      const x=4+29*i;const glowing=rand()<.277;
      if(!lamps){
        box(x,y,29,23,'#e7e5dc');
        box(x,y,1,23,'#d1d0c9');
        box(x+1,y+2.7,27,11.14,'#293845');box(x+2,y+2.05,25,13,'#1e3046');
        box(x+2.5,y+4.13,24,7,'#384e60');
        for(let p=0;p<3;p++)box(x+4+7.3*p,y+5,.97,6.1,'#6d8399');
        box(x+1,y+14.55,26.7,1.25,'#f8f8ed');
        box(x+1,y+21,27,.9,'#e0ded3');
      }else if(glowing)box(x+3.7,y+5.11,14,6.88,'#ffe0a8');
    }
  }
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){
    const x=152+i*25,y=136+j*29;
    if(!lamps){
      box(x,y,25,29,'#8796a1');box(x+1.5,y+2,22,22,'#2e4355');
      box(x+3,y+3,19,19,'#475d73');box(x+14,y+3,1.3,18,'#a1b6bf');
      box(x,y+18,25,9,'#406179');
      box(x,y+24.8,25,3.76,'#c5d0cc');
      line(x,y+(i+j)%2*20+4,x+25,y+24-(i+j)%2*20,3.93,'#aabcc9');
      line(x,y+6+(j+i)%2*19,x+25,y+25-(j+i)%2*19,.97,'#ced1ce');
    }else if((5*i+j*3)%13<5){
      box(x+3,y+4,18,15,'#ebbc88');
      line(x,y+(i+j)%2*20+4,x+25,y+24-(i+j)%2*20,3.9,'#221d22');
    }
  }
  return true;
}

// Storefront glazing, entrance leaves, copper screens, lamps and paving.
function paintSonghwaBays(g,lamps){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  let seed=118009;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  if(!lamps)box(1,1,254,254,'#b0b7b1');
  for(let j=0;j<2;j++){
    const l=4+j*127;
    for(let i=0;i<4;i++){
      const x=l+i*30;
      if(!lamps){
        box(x,3,30,93,'#34494e');
        box(x+1,5,27.68,88,['#769399','#749398','#688a91','#698388'][i]);
        box(x+2,6,25,16,'#51696e');
        box(x+2,26,25,66,'#374c50');box(x+3,27,23,65,'#66838a');
        box(x+4,27,7,63,'#d9ece429');
        box(x+3,46,23,2.7,'#556b6d');
        box(x+3,49,23,39,'#3343477e');box(x+3,66,23,.91,'#b7c8bf');
        box(x+1,6,1.47,86,'#d9d6c8');box(x,23,30,1.34,'#ced8cb');
        box(x+3,89,24,3.21,'#2d403e');
      }else{
        box(x+2,6,26,15,i===0&&j?'#332b1e':'#d89c4f');
        box(x+3,27,23,63,j?'#c7b48b':'#fad294');
        box(x+3,45,23,3,'#49351e');box(x+3,60,23,31,'#4225104c');
      }
      if(!j&&i!==1){
        for(let r=0;r<2;r++){
          for(let k=0;k<4;k++){
            const h=3+8*rand();
            box(x+3.27+k*6,74-r*16-h,4.5,h,lamps?'#3e2d1a':['#bd763d','#b9b189','#b7b1a8','#80a7a4'][(k+2*i+r)%4]);
          }
          box(x+3.12,74-r*16,23,2.3,lamps?'#704526':'#93856f');
        }
        box(x+4,79,22,9.8,lamps?'#42321d':'#726957');
      }
      if(j&&(i===1||i===2)){
        const u=x+(i===1?20:6);
        box(u,50,1.72,21,lamps?'#41301c':'#f2ca93');
        box(u-1,50,3.72,2,'#ad7951');box(u-1,69,3.72,2,'#ad7951');
        box(x+1,80,28,9,'#344e56');
      }
    }
  }
  for(let i=0;i<8;i++){
    const x=4+14*i;
    if(!lamps){
      box(x,99,14,65,i%3===0?'#b27149':'#c28959');
      box(x,99,1.17,65,'#71462b');box(x+1.1,99,.84,65,'#e4bc8c');
      box(x+3,130,11,1.3,'#784f3475');
    }else if(i%3===1)box(x+1,100,1.95,63,'#9a6333');
  }
  for(let i=0;i<4;i++)for(let j=0;j<6;j++){
    const x=120+i*18,y=99+j*11;
    if(!lamps){
      box(x,y,18,11,'#496063');box(x+1,y+1,16,9,j>2?'#374846':'#617978');
      box(x+1,y+4,16,1,'#4e6565');box(x+1,y+7,16,1,'#516e6d');
      box(x,y,1,10,'#809594');box(x,y,17,1.33,'#9ea7a4');
    }
  }
  box(195,99,17,65,lamps?'#f8bd6e':'#efede2');
  box(216,99,36,29,lamps?'#ffe3ab':'#f4f1dc');
  box(216,132,36,32,lamps?'#c3ebff':'#ccd6da');
  if(lamps)return true;
  for(let i=0;i<5;i++)for(let j=0;j<4;j++){
    const x=4+25*i,y=168+21*j;
    box(x,y,25,21,'#9e9487');
    box(x+.51,y+.61,24.1,20.1,['#d9ccba','#e6d7c4','#e7d9c8','#e3d6c6'][Math.floor(rand()*4)]);
    box(x+.72,y+1,23.3,.84,'#eeead9');
  }
  for(let i=0;i<11;i++)for(let j=0;j<8;j++){
    const x=132+10.91*i,y=168+10.5*j;
    box(x,y,10.91,10.5,'#74716a');
    box(x+.38,y+.46,10.23,9.9,i%5===0?'#a99e8e':j%3?'#b4aca2':'#aea69b');
  }
  for(let i=0;i<1428;i++)box(3+rand()*248,168+rand()*82,1,1.19,rand()>.5?'#5d463c1f':'#ffffff28');
  return true;
}

function paintSonghwaRoad(g,lamps){
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  let s=15956496;
  const rand=()=>((s=Math.imul(s,1103515245)+12345)>>>0)/4294967296;
  if(!lamps)box(1,1,254,254,'#dad9d0');
  for(let j=0;j<8;j++)for(let i=0;i<10;i++){
    const x=i<6?4+25*i:160+(i-6)*23,y=4+j*18;
    const w=i<6?25:23,c=i<6?'#dedbd6':'#96b6c7';
    const warm=rand()<.42;
    if(!lamps){
      box(x,y,w,18,c);
      box(x,y,1.43,18,'#c3c5c1');box(x,y+13,w,2.76,'#efeee8');
      box(x+3,y+2,w-6,10.72,'#53697b');box(x+4,y+3,w-8,9.65,i%3?'#2d4359':'#3e596d');
      box(x+4,y+4,w-8,5,i%2?'#627b90':'#8192a7');
      box(x+9,y+3,1,9,'#a4b3bf');
      box(x+3,y+12,w-6,.77,'#b3c2cb');
    }else if(warm)box(x+4,y+3,w-8,8.2,j%3?'#f5c691':'#ffedc8');
  }
  for(let j=0;j<5;j++)for(let i=0;i<8;i++){
    const x=i<4?4+i*35:148+(i-4)*26,y=152+20*j;
    const w=i<4?35:26;
    if(!lamps){
      box(x,y,w,20,i<4?'#dbcab8':'#37546c');
      box(x,y,w,2.22,i<4?'#bdb5a5':'#283b49');
      box(x+.7,y+2.6,w-1.58,11.89,j%3?'#40576e':'#526d80');
      box(x+4,y+3.4,w-6.7,9.72,i%3?'#54748a':'#6d8297');
      box(x+w*.5,y+2,1.6,12,'#9cabb5');
      box(x+1,y+11.4,w-1,3,'#2b4152');
      box(x,y+14.55,w,1.52,'#eee8dd');
      box(x,y+15,w,4.18,i<4?'#f3eee2':'#adbcc1');
    }else if(rand()<.317){
      box(x+1.54,y+3,w-4,8.2,i%2?'#ffe1a2':'#f8c077');
      box(x+w*.5,y+3,2,8.3,'#2f241e');
    }
  }
  return true;
}

// Original drawing. No letterforms or photographs are sampled from the site.
function paintHeritageStone(g,lamps){
  if(lamps)return;
  let seed=137;
  const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function rect(x,y,w,h,c){
    g.fillStyle=c;g.fillRect(x,y,w,h);
  }
  function flecks(x,y,w,h,n){
    for(let i=0;i<n;i++){
      const a=noise()>.46;
      rect(x+w*noise(),y+h*noise(),.51+noise()*1.2,.61+noise(),a?'rgba(60,50,39,.19)':'rgba(255,255,241,.28)');
    }
  }
  rect(0,0,256,256,'#d3c7b3');
  const grain=g.createLinearGradient(0,0,6,259);
  for(const [u,c]of [[0,'#afa394'],[.13,'#cdbfa4'],[.43,'#bfb4a0'],[.76,'#c9bca0'],[.91,'#b1a283'],[1,'#847860']])grain.addColorStop(u,c);
  rect(1,1,61,254,grain);
  flecks(1,1,60,252,7200);
  for(let i=0;i<23;i++){
    const y=22+noise()*188,x=noise()*44;
    g.strokeStyle='rgba(58,42,29,.17)';g.lineWidth=i===2?1.46:.66;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+9,y+.65);g.lineTo(x+18,y-.58);g.stroke();
  }
  for(const [i,c]of ['#cec2b3','#d5d1c9','#bcb7ab'].entries()){
    const a=65+i*63;
    rect(a,1,61,164,c);
    flecks(a+1,1,58,162,1912);
    for(let j=0;j<11;j++){
      const x=a+3+j*5.25;
      for(let y=21;y<153-7*(j%5===0);y+=4.18){
        const shade=noise()*(i===1?.197:.385);
        if(shade<.034)continue;
        g.fillStyle='rgba(72,53,36,'+shade+')';
        g.fillRect(x+.8,y,.83,2.82);
        g.fillRect(x+.25,y+.63,3.26,.64);
        g.fillRect(x+2.16,y+1.63,.9,1.53);
        if(noise()<.56)g.fillRect(x,y+2,3.2,.65);
      }
    }
    for(let j=0;j<7;j++){
      const x=a+5.5+j*7.53;
      const s=i===1?'rgba(71,62,49,.27)':'rgba(59,53,37,.62)';
      rect(x,12,5.6,.96,s);
      rect(x+1,10,.89,6.88,s);
      rect(x+3,13,2,1,s);
      rect(x+2+(j%2),9,1,7,s);
      if(j===0||j===3||j===5)rect(x+5,11,1,5.7,s);
    }
    for(let j=0;j<9;j++)rect(a+3+noise()*55,9+noise()*16,.93,16+noise()*40,'rgba(60,55,49,.067)');
  }
  rect(64,168,93,86,'#e5dece');rect(160,168,95,85,'#756b56');
  flecks(65,170,185,82,6175);
}

function paintHeritageEdge(g,lamps){
  if(lamps)return;
  let seed=194;
  const r=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  box(0,0,256,256,'#b89b77');
  box(0,0,256,94,'#614839');
  for(let j=0;j<5;j++)for(let i=-1;i<9;i++){
    const x=i*32+16*(j%2),y=1+j*18;
    const c=['#a07853','#a77456','#ad8769','#92644c','#b98464'][Math.floor(r()*5)];
    box(x,y,30.3,16.9,c);
    box(x+1,y,27-r()*4,1.96,'rgba(255,210,162,.35)');
    box(x,y+14.5,30,2,'rgba(67,46,32,.235)');
  }
  for(let i=0;i<370;i++){
    const x=235*r(),y=96+r()*116;
    box(x,y,3+18*r(),1.6+7*r(),i%2?'rgba(88,57,37,.093)':'rgba(250,219,172,.099)');
  }
  for(let i=0;i<10447;i++)box(254*r(),228*r(),.54+r()*1.7,.61+r(),i%2?'rgba(53,40,30,.178)':'rgba(241,206,171,.257)');
  box(2,230,252,25,'#759887');
  for(let i=0;i<1221;i++)box(250*r(),231+22*r(),.55+r()*1.46,.48+r()*.72,i%2?'rgba(36,63,61,.099)':'rgba(198,239,209,.18)');
  box(3,233,250,2,'#aec1a1');box(3,246,250,1.66,'#47756f');
  for(let i=0;i<7;i++)box(i*36+7,235,4,8,'rgba(214,247,230,.38)');
}

function paintHeritageGate(g,lamps){
  if(lamps)return;
  // Pale concrete frames, shadowed panes, curled eave tiles and the
  // pierced white gable below the two-storey roofs.
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function stroke(a,b,c,d,col,r=1){
    g.lineWidth=r;g.strokeStyle=col;
    g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke();
  }
  box(0,0,256,256,'#e7dfcc');
  box(1,2,126,114,'#e6e0cf');
  for(let i=0;i<4;i++){
    const x=6+30.2*i;
    box(x,6,26.2,105,'#615346');
    const bg=g.createLinearGradient(0,7,0,108);
    bg.addColorStop(0,'#242426');bg.addColorStop(.48,'#41474e');bg.addColorStop(.76,'#475357');bg.addColorStop(1,'#343a3f');
    box(x+1,8,22.7,100,bg);
    box(x+2,11,3,97,'#6e7471');
    box(x+1,65-i*5,22,33+i*5,'rgba(148,189,185,.13)');
    for(let j=0;j<3;j++)box(x+5.7*j+4,9,1,18,'#bcb4a3');
    box(x,23,25,3.7,'#ebe4d7');
    box(x,78,25,2.6,'#c5beab');
    box(x+12,22,2.1,86,'#978c79');
  }
  box(130,0,126,34,'#4f4543');
  box(130,2,126,3,'#d7c9ad');
  box(130,25,126,6,'#92816b');
  for(let i=0;i<7;i++){
    const x=134+i*18;
    box(x,6,14,18,'#39373e');
    for(const [r,c]of [[8,'#dfd1b9'],[6,'#6d5850'],[4.1,'#ac9d80'],[2,'#493c38']]){
      g.fillStyle=c;g.beginPath();g.arc(x+7,15,r,0,Math.PI*2);g.fill();
    }
  }
  box(130,34,125,27,'#625348');
  box(130,35,125,2,'#dcceac');box(130,55,125,3,'#bfa88e');
  box(130,64,125,52,'#727577');
  for(let i=-7;i<18;i++){
    const x=130+i*10;
    if(i>=0&&i<12){
      stroke(x+1,39,x+8,45,'#c3b99e',2);stroke(x+8,45,x+1,52,'#c3b99e',2);
    }
    for(const s of [-1,1]){
      for(let j=0;j<11;j++){
        const u=x+s*4.5*j;
        if(u<133||u>248)continue;
        stroke(u,64+j*4.5,u+s*4.5,68.5+j*4.5,'#f5eee0',2.7);
      }
    }
  }
  // Handmade silk studies. A thread runs from the central vein to each
  // side of the leaf or petal, alternating shadow and pale stitches.
  const flower=(x,y,scale)=>{
    for(let j=0;j<3;j++)for(let i=0;i<8-j;i++){
      const a=i*2*Math.PI/(8-j)+.483*j;
      g.save();g.translate(x,y);g.rotate(a);g.scale(scale,scale);
      const size=21-j*5;
      for(let k=-6;k<=6;k++){
        const r=Math.sqrt(Math.max(0,1-k*k/45));
        stroke(k*.55,3+j*.5,k*1.33,size*(.72+.274*r),k%2?
          ['#8e3748','#b9525f','#ed9988'][j]:['#a54155','#dd7d72','#ffd4ac'][j],1.59);
      }
      g.restore();
    }
    for(let i=0;i<9;i++)box(x+2*Math.cos(i*2.4),y+2*Math.sin(i*2.4),1.8,1.9,'#efc15e');
  };
  for(const i of [0,1]){
    g.save();g.beginPath();g.rect(i*128,120,128,136);g.clip();
    g.translate(i*128,121);
    box(0,0,128,136,i?'#3d6063':'#efe4cb');
    for(let j=1;j<131;j+=2)box(0,j,126,.57,'rgba(233,222,191,.25)');
    for(let j=0;j<9;j++){
      const x=30+8*j,y=114-6.99*j;
      const s=j%2===1?1:-1;
      stroke(18,135,x,y,'#725b35',1.6);
      g.save();g.translate(x,y);g.rotate(s*(.752+Math.sin(j)*.57));
      for(let k=0;k<17;k++){
        const r=7*Math.sin(Math.PI*k/17);
        stroke(0,-k*1.78,r,-k*1.78-7,k%2?'#6f884d':'#648151',1.94);
        stroke(0,-k*1.78,-r,-k*1.78-7,k%2?'#42604a':'#385f4e',1.94);
      }
      g.restore();
    }
    if(!i){
      flower(36,72,1.041);flower(85,47,1.28);flower(84,100,.711);
      flower(53,21,.524);
    }else{
      // Long white pinions over ripples and a line of gold reeds.
      for(let k=0;k<6;k++)stroke(55+k*2,98+k*4,101+k*4,98+k*4,'#c5ab65',1.16);
      for(let k=0;k<2;k++){
        const x=50+35*k,y=29+33*k;
        const c=k?'#e6d6b2':'#fff5d8';
        for(let j=0;j<14;j++){
          const a=j*.114;
          stroke(x-10,y,x-19-18*Math.cos(a),y-19*Math.sin(a),c,2.32);
          stroke(x-14,y+1,x-21-15*Math.cos(a),y+12*Math.sin(a),j<5?'#37302b':c,2.43);
        }
        stroke(x-16,y+2,x+6,y,c,5.6);
        stroke(x+3,y,x+17,y-3,c,2.82);
        stroke(x+16,y-4,x+20,y-4,'#b74933',2.52);
        stroke(x+19,y-3,x+33,y-1,'#e8b965',1.51);
      }
    }
    g.restore();
  }
}
