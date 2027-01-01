// Shared atlas for nearby sites. All the patterns, panels and lettering are
// drawn here, without shipping photographs, fonts or fetching images at play time.
export function paintHeritage(g,cell,lamps) {
  if(cell===12){paintPass(g,lamps);paintFalls(g,lamps);return true;}
  const draw=cell===7?paintPyGates:cell===9?paintEast:
    cell===11?paintTemples:cell===13?paintPanel:cell===14?paintHwang:cell===15?paintHanok:null;
  if(!draw)return false;
  draw(g,lamps);
  if(cell===11)paintKumgang(g,lamps);
  return true;
}

// Three consecutive strips form one long mountain mosaic. The lower rows
// are separate relief letters for the outer band of the three-tool monument.
function paintPanel(g,lamps) {
  if(lamps)return;
  const peaks=[[0,35],[28,28],[46,31],[84,24],[112,27],[145,21],[164,24],[187,20],
    [199,18],[213,20],[225,13],[242,20],[257,16],[282,23],[296,21],[313,26],
    [329,22],[361,24],[372,21],[388,23],[410,22],[440,18],[458,21],[477,16],
    [493,21],[514,19],[530,25],[553,24],[581,28],[604,23],[622,27],[652,26],
    [678,29],[704,25],[731,28],[750,28]];
  const poly=(color,points)=>{
    g.fillStyle=color;g.beginPath();g.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
    g.closePath();g.fill();
  };
  for(let j=0;j<3;j++){
    g.save();
    g.beginPath();g.rect(2,2+60*j,252,60);g.clip();
    g.translate(3-j*250,3+j*60);
    let seed=23533;
    const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const colors=['#c58568','#d29472','#dfa37b','#ebb58a','#ebc393','#f3cfa2','#f8d8b2'];
    for(let k=0;k<7;k++){
      g.fillStyle=colors[k];g.fillRect(-2,k*4-2,754,6);
    }
    poly('#736960',[[0,62],...peaks,[753,27],[753,61]]);
    poly('#d6dbd5',[[0,62],...peaks.map(([x,y])=>[x,y+1.5]),[752,30],[752,65]]);
    for(let i=1;i<peaks.length-1;i++){
      const [x,y]=peaks[i],dir=x<182?1:x<356?-1:1;
      if(y>=peaks[i-1][1])continue;
      const b=dir*(17+rnd()*43);
      poly('#7f8886',[[x,y+1],[x+b*.19,y+4],[x+b*.85,33],[x+b*1.36,46],
        [x+b*.43,37],[x+b*.21,27],[x+b*.14,27]]);
      poly('#f6f5df',[[x,y+2],[x-b*.38,y+7],[x-b*1.34,37],[x-b*.32,y+11],[x-b*.05,y+6]]);
      for(let l=0;l<4;l++){
        const u=x+(rnd()-.5)*21,v=y+5+rnd()*6;
        poly(l%2?'#b6bcb6':'#eaede0',[[u,v],[u+b*.51,v+6],[u+b*.91,v+13],[u+b*.47,v+9]]);
      }
    }
    for(let l=0;l<5;l++){
      const dots=[];
      for(let k=-1;k<=51;k++)dots.push([k*15,35+l*4.2+3*Math.sin(k*.52+l*.43)+rnd()*4]);
      poly(['#939991','#bdbfb0','#7d8682','#686d68','#505956'][l],[[-3,64],...dots,[754,64]]);
    }
    for(let i=0;i<15000;i++){
      const x=rnd()*750,y=rnd()*60;
      if(x<j*250-1||x>j*250+251)continue;
      g.fillStyle=rnd()>.48?'#f8edd335':'#76534832';
      g.fillRect(x,y,1.9,.8);
    }
    g.fillStyle='#3a3b3c40';
    for(let x=0;x<750;x+=12)g.fillRect(x,0,.61,60);
    for(let y=0;y<60;y+=6)g.fillRect(0,y,750,.36);
    g.restore();
  }
  g.fillStyle='#ccc0ad';g.fillRect(0,183,256,73);
  g.font='bold 14px sans-serif';
  g.textAlign='center';g.textBaseline='middle';
  const words='조선인민의모든승리의조직자이며향도자인조선로동당만세!';
  for(let i=0;i<words.length;i++){
    const x=8+16*(i%16),y=201+Math.floor(i/16)*35;
    g.fillStyle='#694634';g.fillText(words[i],x+1.5,y+1.6,15);
    g.fillStyle='#fce0a3';g.fillText(words[i],x-.6,y-.7,15);
    g.fillStyle='#d6a351';g.fillText(words[i],x,y,15);
  }
}

// Site artwork
// Cell 7 in the Pyongyang heritage pack. Original paint, no baked photographs.
function paintPyGates(g,lamps) {
  if(lamps)return;
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const oval=(x,y,w,h,c,a=0)=>{
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fill();
  };
  fill(0,0,256,256,'#253d35');
  // Physically right-to-left. The two upper boards of Taedong Gate differ.
  ['門同大','樓灝挹','門同大','臺密乙','臺勝最','亭光練','樓碧浮','山江一第下天'].forEach((s,i)=>{
    const x=128*(i%2), y=40*(i>>1), paper=i===2||i===3;
    fill(x,y,128,40,paper?'#f2e3ce':'#211f1c');
    fill(x+3,y+2,122,1,'#c8a672'); fill(x+3,y+37,122,1,'#c8a672');
    g.fillStyle=paper?'#211915':'#fff1cc';
    g.font='bold 32px "Noto Serif CJK KR","Batang",serif';
    g.textAlign='center';g.textBaseline='middle';
    for(let j=0;j<s.length;j++)g.fillText(s[j],x+6+(j+.5)*116/s.length,y+20,110/s.length);
  });
  // Hinged lotus petals, nested bands and ochre centres on the tie beams.
  fill(0,160,256,42,'#214b49');
  for(const s of [-1,1]){
    ['#ae4130','#e2ad5d','#3e907a','#9fc9ae'].forEach((c,i)=>fill(0,180+s*(18-i*2),256,2,c));
    for(let j=0;j<4;j++){
      const x=33+63*j;
      oval(x+s*18,181,11,5,'#e7c886');
      oval(x+s*18,181,10,4,'#4c876b');
      oval(x+s*15,181,8,2,'#202d39');
      for(const a of [-.8,0,.8])oval(x+Math.cos(a)*s*7,181+Math.sin(a)*7,6,3.5,'#eab775',a*s);
      oval(x,181,6,6,'#b94435');oval(x,181,3,3,'#ffcc73');
    }
  }
  // Alternating tile ends and rafter ends at the edge of the double eaves.
  fill(0,202,256,54,'#283936');
  for(let x=16;x<256;x+=32){
    oval(x,211,10,10,'#262e35');oval(x,211,8,8,'#586066');oval(x,211,5,5,'#3a4143');
    oval(x,211,3,3,'#98968a');
    fill(x-11,222,22,12,'#58836c');fill(x-9,223,18,9,'#422f29');
    oval(x,227,3,3,'#eebd75');
    fill(x-6,236,12,20,'#775743');fill(x-5,236,8,20,'#b89b6e');
    fill(x-3,236,3,20,'#d1b78c');
  }
}

// Temple timber, carved doors, rafter ends, ceramic glazes and right-to-left plaques.
// Pixel rectangles are inset in scripts/north/temples.mjs to keep adjoining colours apart.
function paintTemples(g,lamps) {
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  box(0,0,256,256,lamps?'#000':'#38251e');
  if(lamps)return;
  const dot=(x,y,r,c)=>{
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();
  };
  const line=(x,y,u,v,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const flower=(x,y,r)=>{
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      dot(x+r*.62*Math.cos(a),y+r*.62*Math.sin(a),r*.39,'#f2bd86');
      dot(x+r*.56*Math.cos(a),y+r*.56*Math.sin(a),r*.27,'#bf523b');
    }
    dot(x,y,r*.35,'#ffdc86');
    dot(x,y,r*.17,'#3f5142');
  };
  for(const green of [false,true]){
    const x=green?61:3,c=green?'#476961':'#ddae5b',trim=green?'#8e9a78':'#fce193';
    box(x,3,54,131,c);box(x+3,7,48,81,'#261d22');
    box(x+5,9,44,77,green?'#273838':'#342437');
    // Geometric muntins over the upper panel with two painted lower boards.
    for(const d of [-1,1])for(let k=-44;k<121;k+=8){
      const lo=Math.max(0,-k),hi=Math.min(44,76-k),u=t=>x+(d>0?5+t:49-t);
      if(lo<hi)line(u(lo),9+k+lo,u(hi),9+k+hi,1.15,green?'#a3a88d':'#ae8959');
    }
    if(!green)for(let j=0;j<7;j++)for(let i=0;i<3;i++)flower(x+12+i*15,16+j*10.5,3.4);
    for(const y of [91,111]){
      box(x+3,y,48,17,'#261b22');box(x+5,y+2,44,13,green?'#493832':'#602725');
      for(const sign of [-1,1]){
        dot(x+27+sign*11,y+8,6,trim);dot(x+27+sign*9,y+8,5,'#492327');
        dot(x+27+sign*16,y+8,2,'#7caa80');
      }
      flower(x+27,y+8,6);
    }
    dot(x+4,74,2.3,'#50301d');dot(x+4,74,1.4,'#f6c980');
    box(x,3,54,1.4,trim);box(x,3,1.5,131,trim);
  }
  // Lotus blossoms on alternating green and cinnabar blocks.
  box(118,2,136,36,'#6c3129');box(118,5,136,30,'#2b625b');box(118,7,136,26,'#8ba987');
  box(118,9,136,22,'#315056');
  for(let i=0;i<4;i++){
    const x=137+i*32;
    dot(x,20,11,'#4e8b76');dot(x,20,9,'#2e4245');flower(x,20,8);
    for(const d of [-1,1]){
      dot(x+11*d,15,4,'#e2b775');dot(x+11*d,15,2.4,'#9e442c');dot(x+13*d,24,3,'#91b98b');
    }
  }
  box(118,40,136,24,'#402626');
  for(let i=0;i<8;i++){
    const x=129+i*16;
    box(x-7,41,14,21,'#795042');dot(x,51,8,'#e8c79c');dot(x,51,6.7,'#366458');flower(x,51,5.3);
  }
  box(118,66,50,66,'#3e6964');
  for(let i=0;i<5;i++){
    const y=67+12*i,r=23-3*i;
    box(143-r,y,2*r,11,'#efd29b');box(144-r,y+1,2*r-2,9,'#8d3229');
    box(146-r,y+3,2*r-6,6,'#367366');flower(143,y+5.5,5);
  }
  // The Daeung hall's glazed roof has irregular brown and bluish-grey tiles.
  const glaze=['#8d554d','#9c6654','#69525a','#925f53','#695d68','#724d48','#566176'];
  for(let i=0;i<8;i++)for(let j=0;j<5;j++){
    const x=171+10*i,y=67+13*j;
    box(x,y,10,13,glaze[(i*5+j*7+i*j*3+j*j)%7]);box(x,y+11,10,2,'#361b2bac');
    box(x,y,1.8,13,'#472f39');box(x+1.8,y,1.5,13,'#eac4b7ac');box(x+4,y,1,13,'#513e4b');
  }
  const boards=['殿雄大','樓歲萬','門王天','門脫解','殿音觀','殿山靈','殿府冥','門溪曹','樓經藏','樓波凌','閣室御','寶般殿若'];
  g.textAlign='center';g.textBaseline='middle';
  boards.forEach((s,i)=>{
    const x=4+63*(i%4),y=140+38*Math.floor(i/4);
    box(x-2,y-2,62,38,'#be9259');box(x,y,58,34,i===0?'#552622':i===5?'#e7ceb1':'#29201f');
    g.fillStyle=i===5?'#35201e':'#fff3da';
    g.font='bold '+(i===11?16:18)+'px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';
    if(i===11)for(let j=0;j<4;j++)g.fillText(s[j],x+20+18*(j%2),y+9+16*Math.floor(j/2));
    else g.fillText(s,x+29,y+17);
  });
}

// Cell 9 in the heritage atlas. Two original bronze panels, lattice leaves,
// dancheong and the two right-to-left name boards in Hamhung.
function paintEast(g, lamps) {
  const fill=(x,y,w,h,c)=>{ g.fillStyle=c; g.fillRect(x,y,w,h); };
  if(lamps) {
    fill(2,2,154,194,'#35200e');
    return;
  }
  const path=(c,...p)=>{
    g.beginPath(); g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.fillStyle=c; g.fill();
  };
  const circle=(x,y,r,c)=>{
    g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fillStyle=c; g.fill();
  };
  for(const i of [0,1]) {
    g.save();
    g.translate(i?80:0,0);
    fill(0,0,80,198,'#d3a46b');
    fill(5,4,70,183,'#e9c78a');
    path('#b3865a',4,158,25,134,62,108,76,114,76,195,4,195);
    if(!i){g.translate(80,0);g.scale(-1,1);}
    const dark='#392622', bronze='#825339', light='#bb8251';
    path(dark,6,42,32,26,72,9,75,11,39,31,9,49);
    path(dark,36,78,22,64,15,42,21,32,26,54,39,63,58,61,73,80,69,103,
      63,105,60,82,56,79,54,109,64,146,71,176,62,177,47,142,39,124,
      29,142,20,169,6,176,6,161,11,155,14,132,27,105);
    circle(44,53,11,dark);
    path(bronze,33,49,37,43,49,43,55,50,49,49,48,58,43,60,38,55,39,50);
    path(bronze,17,43,23,37,26,59,48,66,54,63,70,79,66,82,55,75,51,94,33,97,36,75,24,66);
    path(light,20,46,26,57,40,65,30,65,23,61);
    path(light,42,69,53,65,49,71,39,82);
    path(bronze,32,100,52,99,60,143,49,137,41,112,24,137,15,137);
    if(!i)path(bronze,29,94,53,92,74,152,47,156,19,156,7,147);
    path(light,35,103,45,101,20,136);
    path(dark,3,180,19,165,31,171,44,163,72,175,76,192,4,192);
    path(bronze,14,178,42,166,70,179,46,176);
    g.restore();
  }
  fill(160,0,96,114,'#322b23');
  // Folded leaves and transom glazing occupy the top two thirds.
  // Keep the shared rosette and both existing boards in their old slots.
  for(const x of [163,209]){
    fill(x,3,42,66,x===163?'#3c645b':'#605444');
    fill(x+2,5,38,62,x===163?'#c9ccb9':'#e0d5b8');
    for(let i=0;i<9;i++)fill(x+4+i*4.15,5,1.44,62,x===163?'#335c54':'#4c5145');
    for(const v of [8,12,34,37,40,57,60,64])fill(x+1,v,40,1.44,x===163?'#395c50':'#574836');
    fill(x+20,4,2.3,64,x===163?'#315447':'#634734');
  }
  // The outer gate at the royal villa reads right to left.
  fill(161,73,94,40,'#512918');
  fill(163,75,90,36,'#b08c52');
  fill(164,76,88,34,'#252125');
  g.textAlign='center';g.textBaseline='middle';
  g.font='bold 21px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';
  g.fillStyle='#fae8c5';g.fillText('宮本興咸',208,93);
  fill(160,115,96,84,'#205950');
  for(const [r,c] of [[34,'#172e36'],[31,'#cb7a51'],[27,'#6b211c'],[23,'#4e9482']])
    path(c,208-r,156,208,156-r,208+r,156,208,156+r);
  for(let i=0;i<8;i++)circle(208+Math.cos(i*.7854)*11,156+Math.sin(i*.7854)*11,6,'#e6c57f');
  circle(208,156,9,'#a33d28');
  for(const [x,text] of [[0,'樓沛豊'],[128,'堂化宣']]) {
    fill(x,200,128,56,'#352720');
    fill(x+4,203,120,50,'#d3ad66');
    fill(x+6,205,116,46,'#171f2b');
    g.textAlign='center'; g.textBaseline='middle';
    g.font='bold 34px "Noto Serif CJK KR",Batang,AppleMyungjo,serif'; g.fillStyle='#edd995'; g.fillText(text,x+64,228);
  }
}

// Hwanghae. Traditional right-to-left plaques, lotus brackets, painted
// balustrades and the side panel of the Sariwon hall. No luminous signs.
function paintHwang(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(0,0,256,256,lamps?'#000':'#302720');
  if(lamps)return;
  const stroke=(x,y,u,v,c,w=1)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();};
  const leaf=(x,y,rx,ry,a,c)=>{
    g.beginPath();g.ellipse(x,y,rx,ry,a,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const flower=(x,y,r)=>{
    for(let i=0;i<8;i++) {
      const a=i*Math.PI/4;
      for(const [s,t,c] of [[.64,.49,'#efb85f'],[.54,.36,'#bd4c35']])
        leaf(x+Math.cos(a)*r*s,y+Math.sin(a)*r*s,r*t,r*t*.46,a,c);
    }
    dot(x,y,r*.37,'#326766');dot(x,y,r*.2,'#ffe28c');
  };
  g.textAlign='center';g.textBaseline='middle';
  // The inner and outer signs on Chongphung Pavilion are different.
  // The shared screen and rafter samples below row 96 stay in place.
  const boards=[
    [4,4,119,32,'堂蓉芙','#753626'],[131,4,119,32,'殿眞應','#315147'],
    [4,39,119,32,'樓風淸','#bea053'],[131,39,119,32,'殿樂極','#436051'],
    [4,74,132,22,'寺佛成山方正','#5b412d'],[139,74,55,22,'殿府冥','#5d4b37'],
    [197,74,55,22,'堂霞雲','#624633']
  ];
  for(const [i,[x,y,w,h,text,c]] of boards.entries()){
    const dark=i>=4;
    fill(x,y,w,h,'#201d18');
    fill(x+1,y+1,w-2,h-2,c);
    fill(x+3,y+3,w-6,h-6,dark?'#31241e':i===0?'#eee7d7':'#decfaf');
    if(!dark)for(let k=0;k<7;k++)for(const v of [1.8,h-1.8]){
      leaf(x+12+k*16,y+v,2.44,.44,.09,'#e2be7b');
      dot(x+8+k*16,y+v,.59,'#bba179');
    }
    g.font='bold '+(dark?16:25)+'px "Noto Serif CJK KR", serif';
    g.fillStyle=dark?'#e8c894':'#141d29';
    g.fillText(text,x+w*.5,y+h*.5+.75,w-8);
  }
  // Blue-grey diamond lattice with two lower boards and a small brass pull.
  fill(4,100,66,151,'#582b20');fill(8,103,58,104,'#19282b');
  fill(10,105,54,100,'#496474');
  for(const s of [-1,1])for(let i=-54;i<100;i+=8) {
    const a=Math.max(0,-i),b=Math.min(54,100-i),u=t=>s<0?64-t:10+t;
    if(a<b)stroke(u(a),105+i+a,u(b),105+i+b,'#1d3337',1.7);
  }
  for(const y of [211,230]){
    fill(8,y,58,17,'#271f23');fill(10,y+2,54,13,'#663d32');fill(12,y+4,50,10,'#402828');
  }
  dot(63,195,2.9,'#aa8649');dot(63,195,1.6,'#362d25');
  // Two figures at the edges of Eungjin Hall. They have different
  // gestures, garments and ribbon colours. Draw both at the local scale.
  const curve=(p,c,w)=>{
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=6)g.bezierCurveTo(...p.slice(i,i+6));
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  for(const side of [0,1]){
    g.save();
    g.translate(76,100+side*47);
    fill(0,0,60,45,'#23444d');fill(1.5,1.5,57,42,'#ad8071');
    fill(2.6,2.6,54.8,39.8,'#d1baac');
    const c=side?'#4e836d':'#315475',body=side?'#b75c3e':'#355651';
    const ribbon=p=>{curve(p,'#443f45',2.1);curve(p,c,1.38);curve(p,'#86b5ac',.43);};
    ribbon(side?[26,12,26,1,43,4,32,8,26,11,32,22,43,9,48,4,45,16,54,13]:
      [22,12,6,7,20,2,20,6,22,10,11,6,8,15,6,23,15,14,22,17]);
    ribbon(side?[33,16,45,17,24,20,27,25,32,30,16,29,13,20,10,15,8,25,7,27]:
      [30,17,35,24,39,3,46,12,52,25,40,14,47,24,53,30,37,35,43,25,46,21,35,24,37,39]);
    const robe=side?'#2c536c':'#8d4231';
    leaf(side?34:29,29,5,11,side?-1.0:.31,robe);
    curve([24,23,28,28,38,20,37,31],'#69453a',4.3);
    stroke(29,26,side?24:19,35,'#70463b',4.4);
    stroke(37,29,side?43:36,37,'#634035',3.8);
    stroke(29,26,side?24:19,35,'#be7b45',2.3);
    stroke(37,29,side?43:36,37,'#ac7047',1.8);
    leaf(29,19,6.5,8,-.21,body);
    for(const h of [23,24.5,28])curve([23,h,26,h+2,35,h-2,36,h],'#d2a95a',.79);
    const line=side?[22,15,9,8,15,17,13,20]:[25,16,19,12,12,13,16,22];
    const arm=side?[33,16,37,23,40,23,44,21]:[33,18,38,16,39,8,43,10];
    for(const p of [line,arm]){
      curve(p,'#57372c',4.44);curve(p,side?'#a66242':'#c39136',3.33);curve(p,'#e1bd72',.77);
    }
    leaf(23,10,5,4.8,0,'#633831');
    leaf(22.5,11,3.5,3.4,-.47,'#d6a44b');
    stroke(20,10,23,10.5,'#2e2420',1);stroke(22.5,10.3,24.5,9.8,'#2e2420',1.1);
    stroke(20.6,12.5,23.5,13,'#82311d',.89);
    stroke(side?12:16,side?14:22,45,39,'#634235',2.11);
    stroke(side?12:16,side?14:22,45,39,'#bbbfb4',1.33);
    curve([7,37,16,47,10,34,22,39,29,42,31,35,38,39],'#eef0d8',1.48);
    g.restore();
  }
  // The seated figures fill alternating lintel spaces. The floral
  // screen beside them belongs to the hall facing the pagoda.
  for(let i=0;i<2;i++){
    const x=84+i*16;
    fill(x-8,194,16,20,'#293631');
    leaf(x,204,5.2,7.6,0,'#856642');dot(x,199,3.1,'#cba96e');dot(x,199,1.76,'#593d32');
    leaf(x,205,3.4,4.88,-.23,i?'#c49957':'#ab472d');
    leaf(x,210,6,1.85,0,i?'#cd9953':'#8b3926');dot(x,205,1.55,'#e3bd72');
    fill(x-6,212,12,1.08,'#b3814b');
  }
  fill(109,194,27,20,'#284449');
  for(let u=0;u<2;u++)for(let v=0;v<2;v++){
    const x=115+u*13,y=199+v*10;
    for(const sign of [-1,1])stroke(x-6,y+sign*4.4,x+6,y-sign*4.4,'#82734e',1);
    flower(x,y,3.53);
  }
  // Deck boards. The fine lines run with the grain along the long axis.
  fill(76,218,60,33,'#76412d');
  for(let i=0;i<5;i++){
    fill(76,218+i*6.6,60,1,'#4c3026');fill(76,219+i*6.6,60,.7,'#b8794b');
    stroke(78,221+i*6.6,115,220.3+i*6.6,'#8a5035');
  }
  // Branches, lotus buds and painted rings on the brackets.
  fill(141,100,111,37,'#324840');
  for(const s of [-1,1]){
    const x=196+s*37;
    for(let j=0;j<7;j++){
      const a=x-s*j*3.1;
      fill(a,102,2.3,33,['#bf7938','#f5d77c','#8a3b28','#4b9597','#273d49','#a14730','#e0b676'][j]);
    }
    flower(x+s*4,118,11);
  }
  fill(182,108,30,20,'#b58b47');fill(184,110,26,16,'#dcba76');
  flower(197,118,8.4);
  // Low red rail panels, carved rhombuses and the exposed ends of rafters.
  fill(141,141,111,24,'#732a22');
  for(let i=0;i<4;i++){
    const x=142+i*27.6;
    fill(x,143,25,20,'#b37643');fill(x+1.7,145,22,16,'#d6a957');
    leaf(x+12.5,153,8,2.9,0,'#382929');dot(x+12.5,153,4.2,'#322829');
  }
  fill(141,170,111,24,'#293632');fill(141,172,111,2,'#bb9144');
  for(let i=0;i<8;i++){
    const x=148+13.85*i;
    fill(x-3,175,6,11,'#754134');fill(x-3,177,6,6,'#f0c56c');
    dot(x,189,3.9,'#665845');dot(x,189,2.1,'#e1b259');
  }
  fill(141,200,111,52,'#704834');
  for(let i=0;i<8;i++){
    const x=143+13.7*i;
    fill(x,200,8,52,'#3a2b23');fill(x+1,200,5.5,52,'#605841');
    fill(x+2,200,2,52,'#827864');fill(x+3,200,1,12,'#3f5741');
  }
}

// Dark exposed timber, limewashed joints and red brick on the O stream.
function paintHanok(g,lamps){
  if(lamps)return;
  const wood='#44332c',edge='#2b2420',clay='#a57052',cream='#dfd7c6';
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function dot(x,y,r,c){g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();}
  rect(0,0,256,256,wood);
  rect(0,0,128,75,'#e7dfcf');
  for(let j=0;j<8;j++)for(let i=0;i<9;i++){
    const lower=j>3,x=i*16-(j%2?8:0),y=lower?28+(j-4)*12:j*7;
    if(x<0||x>=128)continue;
    rect(x+.7,y+.6,14.7,lower?10.8:5.7,lower?['#89887d','#949188','#9f9b92'][(j+2*i)%3]:['#773e31','#925144','#844939'][(i+2*j)%3]);
  }
  rect(129,0,127,39,'#372921');rect(131,2,123,35,'#b7a477');rect(133,4,119,31,'#283132');
  g.fillStyle='#f0e2ba';g.font='bold 18px "Noto Serif CJK KR",serif';
  g.textAlign='center';g.textBaseline='middle';g.fillText('개성민속려관',192,20);
  // Repeating tile ends and the pale end grain of joists.
  rect(129,40,127,35,edge);
  for(let j=0;j<7;j++){
    const x=j*18+138;
    dot(x,52,9,'#908e81');dot(x,52,7,'#454545');dot(x,52,5,'#68655e');dot(x,52,4,'#434442');
    dot(x,68,4,cream);
  }
  for(let i=0;i<2;i++){
    const x=i*52;
    rect(x,77,51,91,edge);rect(x+3,79,45,86,wood);
    rect(x+7,83,37,78,i?'#566765':'#d4c6af');
    for(let j=0;j<6;j++)rect(x+10+6*j,83,1.4,78,edge);
    for(let j=0;j<10;j++)rect(x+7,86+8*j,37,1.2,edge);
    rect(x+24,80,3.8,83,wood);rect(x+5,137,41,3.2,edge);
  }
  for(let i=0;i<6;i++)rect(106+i*9,78,8,90,i%2?'#704934':'#6a4432');
  for(let i=0;i<2;i++){
    rect(106,92+i*55,53,4,edge);
    for(let k=0;k<5;k++)dot(110+k*11,94+i*55,1.2,'#8a795c');
  }
  dot(151,122,5,edge);dot(151,122,3,clay);
  // Stone setts and dark checks in the brick promenade.
  rect(162,77,94,92,'#716960');
  for(let j=0;j<7;j++)for(let i=0;i<7;i++){
    const x=162+i*14,y=77+j*13;
    rect(x+1,y+1,13,12,(j+i)%3?'#b3ac9f':'#a59f94');
    rect(x+1,y+1,13,1,'#cac2b3');
  }
  rect(0,170,126,86,'#354737');
  for(let i=0;i<308;i++){
    const x=i*59%122,y=173+(i*31+i*i)%80;
    dot(x,y,4+i%4,['#42613d','#50764a','#495f35','#354b30','#657c46'][i%5]);
  }
  rect(127,170,129,86,cream);
  for(let j=0;j<8;j++){
    const x=127+j*16;
    rect(x,170,10,86,edge);rect(x+1,170,8,86,wood);
  }
}

// Additional plaques in the lower 42 pixels of the temple glaze patch, cell 11.
function paintKumgang(g,lamps) {
  if(lamps)return;
  g.fillStyle='#2c2220';
  g.fillRect(170,94,83,42);
  g.textAlign='center';
  g.textBaseline='middle';
  g.font='bold 16px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';
  g.fillStyle='#fff8e5';
  // Right-to-left horizontal names and the square plaque of Taeungbo Hall.
  for(let j=0;j<2;j++){
    const row=j?'殿師藥殿雄':'庵德普寶大';
    for(let i=0;i<5;i++)g.fillText(row[i],179+16*i,104+20*j,15.5);
  }
}

// The upper half of cell 12 belongs to the Pakyon valley.
function paintPass(g,lamps){
  const red='#793a2b',jade='#345e55',gold='#d9ae68',umber='#4c3027',dark='#201e1c',bone='#e5dbbe';
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function dot(x,y,r,c){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();}
  function text(s,x,y,h,c){
    g.fillStyle=c;g.font='bold '+h+'px "Noto Serif CJK KR",serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);
  }
  if(lamps){rect(245,114,10,11,'#ffac44');return;}
  rect(1,2,254,123,umber);
  // A carved floral leaf and a quieter paper grille.
  for(const x of [2,44]){
    rect(x,3,40,120,'#784532');rect(x+3,6,34,114,umber);
    rect(x+5,8,30,85,x===2?'#252622':'#c0c3a2');
    for(let i=0;i<5;i++)rect(x+6.5+i*6,8,1.5,85,'#674532');
    for(let j=0;j<12;j++)rect(x+5,10+j*7.3,30,1.4,'#744c32');
    rect(x+5,98,30,20,x===2?'#693b2b':'#794733');
    rect(x+5,98,30,1.4,'#b48454');
  }
  for(let j=0;j<6;j++)for(let i=0;i<2;i++){
    const x=14+i*15,y=14.6+j*14.3;
    for(let k=0;k<4;k++){
      const a=(k+j*.5)*Math.PI/2;
      dot(x+4*Math.cos(a),y+4*Math.sin(a),2.8,j%2?'#638677':'#b08656');
      dot(x+3*Math.cos(a),y+3*Math.sin(a),1.5,j%2?'#306258':'#8a4333');
    }
    dot(x,y,2.1,gold);
  }
  for(const x of [14,22,30]){dot(x,109,5,jade);dot(x,107,3.5,gold);dot(x,107,2,red);}
  rect(86,3,80,29,'#261f1c');rect(88,5,76,25,'#3c2d29');
  text('殿雄大',126,17,21,bone);
  rect(86,33,80,21,jade);rect(86,36,80,15,'#214840');
  for(const x of [96,156]){
    for(const [k,c] of [gold,red,bone,jade].entries())dot(x,43,9-2*k,c);
    for(let j=0;j<6;j++)dot(x+6*Math.cos(j*1.047),43+6*Math.sin(j*1.047),1.18,bone);
  }
  for(const x of [109,139])for(const [i,c] of [gold,red,bone].entries())rect(x+i*2,34,2,19,c);
  rect(86,55,80,21,dark);rect(86,77,80,47,'#58392a');
  for(let i=0;i<5;i++){
    const x=94+16*i;
    dot(x,62,7,'#9b998a');dot(x,62,5,'#404442');dot(x,62,3.4,'#686962');
    dot(x,72,3.2,bone);dot(x,72,1.8,'#976842');
    rect(x-5,77,10,47,'#254037');rect(x-4,77,8,47,'#427667');
    for(const y of [78,106]){rect(x-4,y,8,2,gold);rect(x-4,y+2,8,6,red);}
  }
  // The two classical lines recorded on the western shore.
  rect(168,3,34,121,'#aaa18f');
  for(let i=0;i<7;i++){
    text('飛流直下三千尺'[i],193,14+16*i,15,'#493f35');
    text('疑是銀河落九天'[i],177,14+16*i,15,'#493f35');
  }
  rect(204,3,50,121,'#c9dee0');
  for(let j=0;j<180;j++){
    const x=204+j*17%48,y=4+j*59%116;
    rect(x,y,.8+j%3,Math.min(123-y,6+(j*23)%28),['#e5f2f3','#a6bec5','#eff9f4','#dbe5e3','#fbffff'][j%5]);
  }
  rect(245,114,10,11,'#fff4c0');
}

// Lower half of the waterfalls cell. Granite, water, rock carving and painted eaves.
function paintFalls(g, lamps) {
  if(lamps)return;
  let seed=223;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const stroke=(c,w,...p)=>{
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const panel=(x,y,w,h,c,paint)=>{
    g.save();g.translate(x,y);
    g.beginPath();g.rect(0,0,w,h);g.clip();fill(0,0,w,h,c);
    paint();g.restore();
  };
  panel(2,130,96,124,'#eadfd0',()=>{
    for(let i=0;i<85;i++){
      const x=rand()*113,y=rand()*138;
      stroke(i%2?'#5b413015':'#ffffff39',2+rand()*10,x,y,x-4,y+19,x-17,y+62);
    }
    for(let i=0;i<1250;i++)fill(96*rand(),124*rand(),.9,1.8,i%3?'#3f372626':'#ffffff9e');
    for(let i=0;i<12;i++){
      let x=rand()*103,y=rand()*125;
      const dx=i%4?-.32:1,dy=i%4?1:-.23;
      for(let j=0;j<7;j++){
        const u=x+6*dx+rand()*4-2,v=y+6*dy+rand()*5-2.5;
        stroke('#fff5d67d',1.2,x+1,y,u+1,v);stroke('#40332170',.9,x,y,u,v);
        x=u;y=v;
      }
    }
  });
  panel(100,130,35,124,'#b5d8e4',()=>{
    for(let i=0;i<81;i++){
      const x=rand()*35,y=rand()*165-59;
      stroke(i%4?'#ffffff8c':'#608fac52',.6+rand()*1.4,x,y,x+.6,y+19,x-.9,y+57);
    }
    for(let i=0;i<285;i++)fill(rand()*34,rand()*122,1,2,'#ffffff96');
  });
  panel(137,130,45,124,'#d4c6b4',()=>{
    for(let i=0;i<540;i++)fill(45*rand(),124*rand(),.9,1.6,i%3?'#4b3e322e':'#ffffff97');
    for(let i=0;i<9;i++){
      const x=35*rand(),y=128*rand();
      stroke('#7a664755',.79,x+12,y-7,x+9,y+6,x+6,y+10,x,y+28);
    }
    g.font='bold 35px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';g.textAlign='center';g.textBaseline='middle';
    for(const [i,ch] of Array.from('彌勒佛').entries()){
      const y=21+39*i;
      g.fillStyle='#f0e4cd';g.fillText(ch,23,y+1,40);
      g.fillStyle='#988572';g.fillText(ch,22,y,40);
    }
    stroke('#988572',1.6,29,108,29,121);
  });
  panel(184,130,70,46,'#c2e3da',()=>{
    for(let i=0;i<135;i++){
      const x=rand()*76-5,y=rand()*46;
      stroke(i%2?'#ffffff68':'#14606349',.4+rand(),x,y,x+4,y-.45,x+rand()*12+3,y+.48);
    }
  });
  panel(184,178,70,22,'#94a5a1',()=>{
    for(const s of [-1,1]){
      const curve=[35,11,35+9*s,6,35+18*s,15,35+23*s,14,35+30*s,7];
      stroke('#763729',6,...curve);stroke('#ecd5a2',4,...curve);stroke('#356a65',2,...curve);
      for(let j=1;j<9;j++)fill(35+3.5*j*s,4+3*(j%4),1.6,1.6,'#ead09d');
      fill(32+4*s,9,4,4,'#763729');fill(33+4*s,9,1.5,1.5,'#ffda75');
    }
  });
  for(const [y,name]of [[202,'殿光普'],[229,'亭瀑觀']])panel(184,y,70,25,'#b68b55',()=>{
    fill(1,1,68,23,'#173032');
    g.font='bold 19px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';g.fillStyle='#ffdfa1';g.textAlign='center';g.textBaseline='middle';
    g.fillText(name,35,13,64);
  });
}
