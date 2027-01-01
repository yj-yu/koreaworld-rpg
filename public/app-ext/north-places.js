import { orbitParts } from './north-orbit.js';

// Decorative surfaces used only at individual northern sites.
export function paintHeritage(g,cell,lamps,art) {
  const draw=cell===7?paintRetail:cell===8?paintAntiquity:cell===9?paintLeisure
    :cell===11?paintSouthwest:cell===12?paintInland:cell===13?paintEasttown:null;
  if(!draw)return false;
  draw(g,lamps,art);
  return true;
}

// Three photographed shopfronts. All lettering, metalwork and reflections
// are painted locally. The screen carries a generic skyline, without adverts.
function paintRetail(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,c,w=1)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const type=(word,x,y,step,size,c,edge,shadow)=>{
    g.font='bold '+size+'px "Noto Serif CJK KR","Noto Sans CJK KR",serif';
    g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
    for(let i=0;i<word.length;i++){
      const u=x+step*(i+.5),w=step*.843;
      if(!lamps){
        g.strokeStyle=shadow;g.lineWidth=3.1;g.strokeText(word[i],u+1.2,y+1.5,w);
        g.strokeStyle=edge;g.lineWidth=2.1;g.strokeText(word[i],u,y,w);
      }
      g.fillStyle=c;g.fillText(word[i],u,y,w);
    }
  };
  fill(2,2,252,42,lamps?'#080707':'#e4e1dc');
  type('광복지구상업중심',4,22.4,31,29,lamps?'#c6503f':'#962123','#faf8ec','#8b8682');
  fill(2,47,154,46,lamps?'#050605':'#6ec8c8');
  type('원산백화점',4,69,30,30,lamps?'#943c27':'#9e1c17','#edd6b9','#5a7c7a');
  // The small cast emblem on the dark horizontal courses has a boar
  // profile above and a tapered ribbon below the shop name.
  if(!lamps) {
    fill(160,47,94,47,'#d6d1c5');
    for(let i=0;i<5;i++)fill(160,50.4+i*9.47,94,2.84,'#68765c');
    for(const [k,ink] of [[1.35,'#39372d'],[0,'#95866b']]){
      g.beginPath();
      g.moveTo(186,67+k);g.lineTo(193,64+k);g.lineTo(191,61+k);
      g.lineTo(198,59+k);g.lineTo(199,54+k);g.lineTo(203,56+k);
      g.bezierCurveTo(211,47+k,225,54+k,225,67+k);
      g.strokeStyle=ink;g.lineWidth=2.2;g.stroke();
      line(191,65+k,198,65+k,ink,1.7);
      line(167,80+k,208,86+k,ink,1.8);
      line(208,86+k,246,80+k,ink,1.8);
    }
    type('만수교고기상점',162,72.1,12.8,12,'#655d49','#a69980','#443e34');
  }
  // Broad blue bands reflect the staggered floors of the apartment blocks.
  fill(2,97,126,61,lamps?'#0c151a':'#557b97');
  for(let i=0;i<6;i++) {
    const x=3+20.5*i;
    fill(x,99,20.5,56,lamps?(i===1||i===4?'#ac9669':'#0c161b'):['#496b84','#81a1b2','#87a8ae','#9ab5b9','#7893a7','#48647c'][i]);
    if(!lamps&&i>0&&i<5) {
      for(let j=0;j<5;j++) {
        const y=100+j*11+i;
        line(x,y,x+19,y-4,'#ced5ce',3.6);
        line(x+4,y+4,x+14,y+2,'#344a5b',3.5);
      }
    }
    fill(x,98,1.6,58,lamps?'#010203':'#33444d');
  }
  fill(3,108,124,1.8,lamps?'#010101':'#233b4a');
  // A six-light bay in the shop on the corner in Wonsan.
  fill(132,97,122,61,lamps?'#080a0c':'#b5c0c0');
  for(let i=0;i<6;i++) {
    const x=134+i*19.78,lit=i===1||i===3;
    fill(x,99,18,56,lamps?(lit?'#83705b':'#020506'):['#2f424e','#425864','#30454d'][i%3]);
    fill(x,99,18,12,lamps?'#101114':'#60727b');
    fill(x,111,18,1.62,lamps?'#050505':'#bbbbb4');
    if(!lamps)fill(x+3,116,2,24,'#c0d4d023');
  }
  // Original stylised image at the scale of the outdoor display.
  fill(2,162,104,48,lamps?'#263542':'#62819b');
  for(let i=0;i<20;i++) {
    const h=5+(i*19)%17;
    fill(3+i*5,202-h,5,h,lamps?'#1e262e':'#738795');
    fill(3+i*5,202-h,5,2,lamps?'#b5ab79':'#b7c4bb');
  }
  fill(31,179,46,24,lamps?'#242932':'#3e4d54');
  for(let i=0;i<3;i++) {
    const x=31+i*6,y=191-i*8,w=46-i*12;
    fill(x,y,w,5,lamps?'#9c9988':'#afc2c4');
    fill(x-3,y-2,w+6,2,lamps?'#142433':'#283e4e');
  }
  fill(3,202,102,7,lamps?'#682423':'#813a47');
  // Entry glazing, a kiosk display and a residential bay with curtains.
  fill(2,214,104,39,lamps?'#151514':'#263d43');
  for(let i=0;i<5;i++) {
    const x=4+20*i;
    fill(x,219,17,29,lamps?i%2?'#a9945b':'#51473d':i%2?'#476572':'#3a4b54');
    fill(x,222,17,1.7,lamps?'#d2bd89':'#a2b2a7');
    for(let j=0;j<4;j++)fill(x+1+4*j,241-j%3,2.9,6+j%3,lamps?'#1d2226':['#96715d','#6a8790','#b0996d','#60786f'][(i+j)%4]);
  }
  fill(110,162,70,91,lamps?'#050708':'#c2c2b7');
  for(let j=0;j<3;j++) {
    fill(112+j*22,164,20,86,lamps?(j?'#090d10':'#b4915d'):'#3f4d58');
    fill(112+j*22,165,j?7:14,84,lamps?'#493a28':'#a69c8b');
  }
  fill(111,183,67,3,lamps?'#020304':'#b2b0a6');
  fill(184,162,70,91,lamps?'#000':'#d7d4cf');
  if(lamps)return;
  for(let j=0;j<12;j++){
    fill(184,163+j*8,70,.7,'#b8b5af');
    for(let i=0;i<5;i++)fill(184+i*16,163+j*8,.6,8,'#c1beb9');
  }
}

// Cell 8. Interrupted veins of gneiss, the stone case and weathered tilework.
function paintAntiquity(g,lamps){
  if(lamps)return;
  let seed=376144;
  const r=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function line(x,y,a,b,w,c){
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  rect(0,0,256,256,'#e4dfce');
  // Coarse crystals and quartz threads, crossing seams and oxide flecks.
  for(let i=0;i<25;i++){
    let x=3+r()*42,y=4+94*r();
    for(let j=0;j<12;j++){
      const a=x+3+r()*5,b=Math.max(4,Math.min(98,y-3+r()*5.6));
      line(x,y,a,b,r()*3.8+.84,i%3?'#736a5725':'#ffffff98');
      line(x,y+1.95,a,b+1.95,.84,'#ffffffa9');x=a;y=b;
    }
  }
  for(let i=0;i<3400;i++){
    rect(2+137*r(),1+98*r(),.43+1.87*r(),.48+1.59*r(),
      ['#ffffffef','#81685883','#fffcebdf','#31261e50','#79775354'][i%5]);
  }
  for(let i=0;i<22;i++){
    const x=8+r()*123,y=5+r()*89;
    for(let j=0;j<14;j++)
      rect(x+7*r()-4,y+r()*6-3,.68+3.4*r(),.64+2.24*r(),i%2?'#9354253f':'#7b8e3937');
  }
  // Interior detail is intentionally obscured behind reflective glass.
  rect(144,0,112,96,'#252c29');
  for(const [y,d,c] of [[2,19,'#363e33'],[23,37,'#52594b'],[62,31,'#424d4b']]){
    rect(147,y,106,d,c);
    line(152,y+2,251,y+1,1.75,'#c0bbb040');
    line(149,y+d-3,250,y+d-1,2.54,'#0b100e81');
  }
  for(let i=0;i<63;i++){
    const x=147+r()*100,y=67+r()*21;line(x,y,x+2,y-r()*7,1.2,'#9ba8943d');
    const u=147+r()*87,v=3+r()*14;rect(u,v,2+r()*14,1+r()*3,'#b4b4812a');
  }
  line(152,82,158,10,3,'#19292868');
  line(198,82,211,8,4.74,'#283f3c40');
  line(178,57,182,9,5.42,'#fffdf21d');
  line(210,59,222,11,10.87,'#bdd6d31d');
  rect(167,8,12,7,'#a7d1d338');
  for(let i=0;i<1340;i++)rect(146+104*r(),2+88*r(),.52+1.81*r(),1.33*r()+.48,i%3?'#dbe0d122':'#261d1a4b');
  // Ground cover and vine leaves. Vary blade direction in short runs.
  rect(0,104,96,72,'#e5ead2');
  rect(96,104,48,72,'#b8be91');
  for(let i=0;i<460;i++){
    const x=6+82*r(),y=112+60*r(),u=x+1.4*Math.sin(.22*x+.07*y);
    line(x,y,u+2*r()-1,y-1-6*r(),.65+r(),i%2?'#64644063':'#fffdebc2');
    if(i%4)continue;
    const a=101+36*r(),b=118+54*r();
    line(a,b,a+3,b-9,1,'#4654329e');
    for(let j=0;j<4;j++){
      const p=a+j*.71,q=b-2*j,s=j%2?-1:1;
      line(p,q,p+s*(2*r()+1.7),q-1.9,1.38+2.42*r(),j<2?'#4a5a3185':'#fcffcfca');
    }
  }
  // Eight rows of overlapping concave tiles between the raised seams.
  rect(144,96,112,80,'#525554');
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const x=144+14*i,y=96+10*j;
    rect(x+1,y,12,9,i%2?'#757a79':'#6d7373');
    rect(x+2,y,3,9,'#535656');
    rect(x+9,y,2,9,'#8a8c87');
    rect(x+1,y+8,12,1,'#9c9f99');
    rect(x+11,y,3,10,'#404141');
    rect(x+12,y,1.55,9,'#acaeaa');
  }
  g.textAlign='center';g.textBaseline='middle';
  // Retain the clearly visible name on the rounded field marker.
  rect(0,176,24,80,'#d7e1dd');
  g.fillStyle='#393128';g.font='bold 10px "Noto Serif CJK KR",Batang,serif';
  for(const [i,ch] of [...'룡동리고인돌떼'].entries())g.fillText(ch,12,185+i*10.4,10);
  rect(24,176,72,80,'#c6b8a4');
  // Only the opening date is legible here. Suggest the other weathered cuts.
  g.font='bold 11px "Noto Serif CJK KR",Batang,serif';
  for(const [i,ch] of [...'崇禎後三庚寅二月'].entries()){
    const x=87-9*Math.floor(i/5),y=188+i%5*13.6;
    g.fillStyle='#ece3ce';g.fillText(ch,x+.76,y+.91,8.55);
    g.fillStyle='#60493a';g.fillText(ch,x,y,8.55);
  }
  for(let i=0;i<5;i++)for(let j=0;j<(i===4?2:5);j++){
    const x=69-9*i,y=188+j*13.6;
    for(let k=0;k<5;k++){
      const a=x+6*r()-3,b=y+6*r()-3;
      line(a,b,x+r()*6-3,y+r()*8-4,.54+r()*.75,'#5b422d83');
    }
  }
  rect(96,176,70,80,'#eee6d0');
  for(let i=0;i<1800;i++){
    const x=28+132*r(),y=177+75*r();
    rect(x,y,.3+r()*2.4,.56+r()*2.1,i%2?'#67594746':'#fffcf2a9');
  }
  // Outer wall courses. The blocks next to the passage are individual solids.
  rect(96,214,70,42,'#928676');
  for(let i=0;i<4;i++){
    let x=98,y=218+8.5*i,n=0;
    while(x<160){
      const w=Math.min(164-x,10+9*r());
      const c=['#d5ccbb','#f2e9da','#ded4be','#e4d8c4'][(n+3*i)%4];
      rect(x+.64,y+.54,w-.86,7.68,c);
      rect(x+1,y+.61,w-1.83,1,'#fffaf1b0');
      rect(x+.79,y+6.32,w-.93,1.71,'#75655459');
      rect(x+.47,y+1,1.3,6.87,'#88755c73');
      x+=w;n++;
    }
  }
  for(let i=0;i<496;i++)rect(98+r()*64,218+r()*32,1.64,.77+r()*.93,i%2?'#6558495d':'#fffef987');
  rect(166,176,90,40,'#ece8dc');
  rect(171,180,80,1,'#73634e');
  rect(171,195,80,.88,'#73634e');
  g.font='bold 11px "Noto Serif CJK KR",Batang,serif';
  g.fillStyle='#35291b';g.fillText('태백산성 서문',211,188,79);
  g.font='9px "Noto Sans CJK KR","Malgun Gothic",sans-serif';
  g.fillText('황해북도 평산군',211,203,79);
  rect(171,211,80,1,'#73634e');
  // Layered paint on the beams and bracket ends under the west eaves.
  rect(166,216,90,40,'#74443a');
  for(const [y,h,color] of [[220,32,'#d7a16e'],[222,28,'#1f413d'],[224,24,'#3d806b'],[227,18,'#254b42']])
    rect(166,y,90,h,color);
  for(let i=0;i<4;i++){
    const x=178+22*i;
    for(const s of [-1,1]){
      line(x-10,236,x,236+7*s,2.8,'#63a58b');
      line(x,236+7*s,x+10,236,2.8,'#abc795');
    }
    rect(x-4,232,8,8,'#7e312a');rect(x-2,234,4,4,'#e8bc69');
  }
}

// Small painted details for the three sites. One 256px cell.
function paintLeisure(g,lamps){
  const {PI,cos,sin}=Math;
  function fill(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function ellipse(c,x,y,w,h,a=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,2*PI);g.fill();
  }
  function draw(c,w,x,y,...points){
    g.beginPath();g.moveTo(x,y);
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  }
  function type(t,x,y,size,w,c,font='Noto Sans CJK KR'){
    g.textAlign='center';g.textBaseline='middle';g.font='bold '+size+'px "'+font+'",sans-serif';
    g.fillStyle=c;g.fillText(t,x,y,w);
  }
  const cream='#fbf3dc',silver='#e3e5dd',gold='#e0b557',dark='#573924',cyan='#46c6d8';
  if(!lamps){
    fill('#f9f2dd',0,0,256,256);
    fill('#d4cdb7',0,0,124,53);
    // Leaf ornament at both ends of the sign over the park entrance.
    for(const s of [-1,1]){
      for(let i=0;i<4;i++){
        ellipse('#a79574',62+s*(53-1.18*i),19+6.426*i,5.345,1.832,s*.777);
        ellipse(cream,62+s*(52-1.218*i),18+6.224*i,4.251,.724,s*.827);
      }
      draw('#886945',1.139,62+s*56.393,15.81,62+s*46.559,44.731);
    }
    fill('#437b9e',125,0,131,31);
    for(let i=0;i<9;i++)fill('#5b91ac',125,3.624*i,131,.931);
    fill('#74b7cf',125,32,131,25);
    const wave=(x,y,k)=>{
      const list=[];
      for(let i=0;i<34;i++)list.push(x+3.922*i,y+4.597*sin(.191*i+k));
      draw(silver,2.871,...list);
    };
    wave(125,43.131,.415);
    for(let i=0;i<5;i++)ellipse('#daeee6',138+24.46*i,42.61+6.311*cos(i*.947),1.717,1.41);
  }
  for(let pass=lamps?1:0;pass<2;pass++){
    const c=lamps?'#edbe6c':pass?'#bd8636':dark,off=1.131*(1-pass);
    type('개선청년',57.211+off,17.112+off,21.16,78.741,c,'Noto Serif CJK KR');
    type('공원',80.316+off,36.361+off,19.331,33.96,c,'Noto Serif CJK KR');
    type('문수물놀이장',190.511+off,15.362+off,19.6,121.163,pass?(lamps?'#bf8550':'#f7d482'):dark);
  }
  // Eight short strips. The centre of a strip is a single luminous bead.
  const hues=['#ff633c','#ff992f','#ffde43','#5cdb71','#29babd','#4a82fd','#bd7ee2','#fff0b8'];
  const cores=['#ffbc8a','#ffe294','#fff1a0','#bdf99a','#abf4fc','#a2d2ff','#f8c9ff','#fff7da'];
  for(let i=0;i<8;i++){
    const x=i*32;
    fill(lamps?'#000':'#333533',x,58,32,28);
    fill(lamps?hues[i]:'#908366',x+1.731,59.726,28.6,4.877);
    for(let j=0;j<3;j++){
      const u=x+5.977+9.912*j;
      ellipse(hues[i],u,75.247,4.563,7.14);
      ellipse(cores[i],u-.304,74.027,2.969,4.945);
    }
  }
  if(!lamps){
    fill('#624035',0,87,99,39);
    fill('#903f31',2.014,89.104,94.945,34.728);
    for(const h of [91,121])fill(gold,2.71,h,94,.923);
    fill('#e4d3ad',100,87,53,39);
    for(let k=0;k<10;k++){
      const t=k*PI/5,x=126.45+11.123*cos(t),y=106.27+8.332*sin(t);
      ellipse('#b88338',x,y,10.9,2.657,t);
      ellipse(cream,x-.551,y-.517,8,1.224,t);
    }
    ellipse('#af6a33',126.4,106.25,4.498,4.452);
    fill('#037f95',154,87,102,39);
    for(let i=0;i<6;i++){
      const x=153+i*17.083;
      draw(i%2?'#0d96a2':'#13879b',0,x,88,x+17.2,88,x+31.217,125,x+13.847,125);
    }
    for(const y of [91,120])fill('#78d7b6',155,y,99.271,1.917);
  }else{
    fill('#075644',157,91,97,31);
    for(const y of [91,120])fill('#47e4aa',157,y,97,2.889);
  }
  type('배그네',48.739,106.672,26.417,86.879,lamps?'#ffdf81':cream);
  if(!lamps){
    // Broken reflection lines and small crossing wakes for shallow pools.
    fill('#489eb6',0,127,128,76);
    for(let i=0;i<46;i++){
      const x=4+(i*57.347)%117,y=130.666+(i*31.219)%69,r=3+3.862*(1.037+sin(11.78*i));
      draw(i%2?'#3e92ac':'#56adc3',1.764,x-r,y+.491,x,y-1.045,x+r,y+.506);
      if(i%3===0)draw('#75c7cf',1.059,x-r,y+.343,x,y-1.884,x+r*.443,y-.507);
    }
    fill('#c5b9a3',129,127,72,76);
    for(let i=0;i<6;i++)for(let j=0;j<6;j++){
      const x=129.881+11.918*i,y=128.487+12.151*j;
      fill(i%3&&j%3?'#e1d5be':'#bea994',x,y,10.963,11.267);
      if(!(i%3||j%3))fill('#ece8d8',x,y,10.994,11.281);
    }
    fill('#546f7f',202,127,54,76);
    for(let i=0;i<3;i++)for(let j=0;j<4;j++){
      const x=203+i*17.263,y=128+j*18.212;
      draw('#88a5af',0,x,y,x+16.371,y,x+8.192,y+8.863);
      draw('#425b67',0,x,y,x+8.192,y+8.863,x,y+17.691);
      draw('#6e8793',0,x+16.371,y,x+8.192,y+8.863,x+16.371,y+17.693);
      draw('#8a9fa3',.776,x+16.207,y+.317,x+.345,y+17.589);
    }
  }
  for(let i=0;i<5;i++){
    const x=51.2*i;
    if(!lamps){
      fill('#37484a',x,204,51.2,52);
      fill(['#46616d','#656d71','#39595b','#3a7393','#87a4ac'][i],x+1.843,205.881,47.367,48.293);
      draw('#ffffff23',0,x+15.287,206,x+34.338,206,x+17.71,254,x+1.84,254);
      for(const v of [1.5,25.35,49.33])fill('#abb7ae',x+v,205.187,1.623,49.382);
      fill('#9caa9e',x+1.535,219.861,48.915,1.556);
      fill('#dee4db',x+1.564,252.165,48.6,1.624);
    }else if(i===1||i===3){
      fill(i===1?'#b29668':'#366e83',x+2.125,206.186,46.124,46.964);
      fill('#182128',x+24.578,206.19,3.342,46.91);
      fill('#182128',x+2.125,218.797,46.124,3.57);
    }
  }
}

function paintSouthwest(g,lamps) {
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function line(c,w,...points) {
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.stroke();
  }
  function circle(c,x,y,r) {
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  if(lamps) {
    fill('#291d16',4,91,76,74);
    for(const x of [10,35,60])fill('#826843',x,98,15,3);
    return;
  }
  const gold='#ddb05e',rust='#904736',jade='#335e54',mint='#92b698';
  function board(x,y,w,h,t,size,c,b,trim) {
    fill(trim,x,y,w,h);fill(b,x+3,y+3,w-6,h-6);
    g.textAlign='center';g.textBaseline='middle';g.font='bold '+size+'px "Noto Serif CJK KR",Batang,serif';g.fillStyle=c;
    Array.from(t).forEach((s,i)=>g.fillText(s,x+w/2+(i-(t.length-1)*.5)*(w-13)/t.length,y+h*.5));
  }
  board(2,2,126,41,'송림경기장',21,'#9c4432','#f1ead8','#b89f7b');
  board(130,2,124,41,'樓波月',30,'#edd196','#23302c',gold);
  board(2,46,122,39,'은정휴계소',21,'#25545b','#eeeaca','#527877');

  // Interlocking diamond band and lotus roundels under the pavilion roof.
  fill(jade,127,46,127,39);
  for(const y of [49,79]){fill(gold,127,y,127,3);fill(rust,127,y+1,127,1);}
  for(let i=0;i<5;i++) {
    const a=129+24.5*i;
    line(mint,2,a,65,a+12,53,a+24,65,a+12,77,a,65);
    line('#59907a',2,a+4,65,a+12,57,a+20,65,a+12,73,a+4,65);
    circle(rust,a+12,65,5);circle(gold,a+12,65,2.7);
  }
  fill('#3c725f',176,172,78,82);
  for(const a of [195,233])for(const b of [193,232]) {
    circle(jade,a,b,18);
    for(let i=0;i<8;i++) {
      const phi=i*Math.PI/4,u=a+Math.cos(phi)*12,v=b+Math.sin(phi)*12;
      circle(mint,u,v,4.1);circle('#467767',u,v,2.5);
      line('#a3c5a0',1,u,v,a,b);
    }
    circle(rust,a,b,8);circle(gold,a,b,5);circle('#6f3527',a,b,2);
  }

  // Cool reflections with a distant tree line, drawn entirely in the cell.
  fill('#213b48',2,88,80,81);
  fill('#39637a',4,90,76,30);fill('#50798e',4,120,76,16);fill('#476b73',4,136,76,25);
  for(let i=0;i<37;i++) {
    const h=9+6*Math.sin(i*.382)+3*Math.sin(i*1.48);
    fill('#2e5359',4+2.05*i,163-h,2.4,h);
  }
  for(const x of [5,31,57]) {
    line('#7697a2',1.9,x,136,x+19,108);
    line('#6b8b99',1,x,146,x+16,122);
    fill('#1b343d',x-2,89,3,78);
    fill('#89a29c',x+1,90,1,76);
  }
  for(const y of [92,107,161])fill('#203a43',3,y,77,3);
  fill('#cad0b6',4,106,75,1);

  // Grass, dry earth, concrete and split stones. Stable seed in both LODs.
  let seed=76;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  function flecks(x,y,w,h,c,colors,n,spread) {
    fill(c,x,y,w,h);
    for(let i=0;i<n;i++) {
      const a=x+rand()*(w-2*spread),b=y+rand()*(h-spread);
      fill(colors[i%colors.length],a,b,spread*(.4+1.6*rand()),spread*(.27+.65*rand()));
    }
  }
  flecks(85,88,83,81,'#879054',['#959b65','#848747','#7f874f','#a29969'],650,2.6);
  flecks(88,172,85,82,'#bcaa83',['#c4b48c','#ac9a74','#c9b599','#a89b77'],690,2.4);
  flecks(2,172,83,82,'#c1bfba',['#bab8b1','#d0cdc8','#b0afa9'],350,1.65);
  for(const x of [4,83])fill('#a5a3a0',x,173,1,79);
  for(const y of [173,251])fill('#aaa9a6',4,y,79,1.5);
  fill('#565649',171,88,83,81);
  for(let j=0;j<6;j++) {
    let x=171;
    while(x<252) {
      const w=Math.min(254-x,11+Math.floor(rand()*19)),y=88+j*13.5;
      if(w>3) {
        fill(['#8e8878','#8c897d','#968f7e','#9f9785'][Math.floor(rand()*4)],x,y+.6,w-1,12.4);
        fill('#b2ab98',x+1,y+1,w-3,1.2);
        if(w>11)line('#746e63',1.15,x+w*.22,y+2,x+w*.31,y+6,x+w*.62,y+10.4);
      }
      x+=w;
    }
  }
}

// Inland limestone, turf, mound fragments and the eaves at Wonmyong.
// Interior pixels alternate warm and cool tones so the marks survive mipmapping.
function paintInland(g,lamps){
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000000':'#c3ba9d');
  if(lamps)return;
  const dot=(x,y,r,c)=>{g.beginPath();g.fillStyle=c;g.arc(x,y,r,0,2*Math.PI);g.fill();};
  const line=(x,y,a,b,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const ink=(pts,w,c)=>{for(let i=1;i<pts.length;i++)line(...pts[i-1],...pts[i],w,c);};
  let seed=38726;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grain=(x,y,w,h,colors,n,max)=>{
    for(let j=0;j<n;j++)dot(x+random()*w,y+random()*h,.18+max*random(),colors[j%colors.length]);
  };
  rect(0,0,125,86,'#cfccc5');
  for(let i=0;i<83;i++){
    const x=3+109*random(),y=72*random();
    line(x,y,Math.min(122,x+random()*18),Math.min(83,y+8+27*random()),.7+4*random(),
      ['#d7d3c6','#aba99f','#b4b2a6','#e1d8c4','#dbd8cc','#bdbaaf'][i%6]);
  }
  for(const a of [[[3,13],[20,17],[41,24],[53,26],[71,34],[87,49],[120,62]],
    [[53,26],[57,43],[66,56],[66,69],[72,84]],[[57,43],[47,58],[24,75]],[[73,4],[88,16],[92,36],[97,53]]]){
    ink(a.map(([x,y])=>[x,y+1.5]),1.92,'#ece9dd');
    ink(a,1.1,'#756f66');
  }
  for(let j=0;j<17;j++){
    const u=7+random()*108,v=6+random()*71;
    grain(u-4,v-3,8,7,['#a3a186','#999876','#b8b592','#8d8667','#baaf88'],19,1.26);
  }
  grain(2,2,120,81,['#9c9991','#e6ddd0','#b4ab9c','#ecdfd4','#e2d9c8'],1008,.7);
  rect(126,0,130,86,'#a3ac64');
  grain(128,1,125,82,['#85954b','#a5b36c','#c0bb74','#9a9f55','#afb964','#a2b378'],394,3.4);
  for(let i=0;i<1040;i++){
    const x=130+random()*120,y=3+random()*75;
    line(x,y,x+random()*4-1.8,y+1+random()*4,.38+random()*.76,['#d1c575','#818e4f','#6f7c48','#849246','#b1b981'][i%5]);
  }
  rect(0,87,85,55,'#dbcca8');
  for(let i=0;i<30;i++){
    const x=3+54*random(),y=90+44*random();
    line(x,y,x+10+13*random(),y+4*random(),random()*3,['#d0bea3','#ceba98','#e5d3b1','#cec09b'][i%4]);
  }
  grain(2,90,80,49,['#a09371','#f2e3c4','#b8a076','#c5ab85','#e4cfaa'],424,.75);
  rect(86,87,84,55,'#e7e5e0');
  grain(88,89,80,50,['#c8c3bc','#d8d3c7','#fbfaf8','#bcb7ae','#ded7c8'],690,.59);
  rect(171,87,85,55,'#695e4e');
  for(let j=0;j<4;j++){
    for(let x=171;x<253;){
      const w=13+random()*16,y=88+j*13.35;
      rect(x+.7,y,Math.min(w-1.3,255-x),12.05,['#b1aa9c','#b4b2ac','#b0a998','#c4b9a4','#a89f91'][Math.floor(random()*5)]);
      line(x+1,y+.6,Math.min(254,x+w-1),y+.6,1.2,'#ddd3c2');
      x+=w;
    }
  }
  grain(173,89,80,51,['#bcb2a8','#846e5f','#d0c9b8','#e1d9c7'],257,.81);

  rect(0,142,80,65,'#55575a');
  for(let i=0;i<6;i++){
    const x=4+i*14.6;
    for(const [j,c]of ['#333335','#515052','#797c77','#9b9b95','#757772','#575959','#42464a'].entries()){
      rect(x-3.2+j,143,1.2,65,c);
    }
    for(let j=0;j<5;j++){
      const y=144+13*j;
      line(x-2.8,y,x+2.7,y,.82,'#b4b2a5');
      line(x+4.3,y+4,x+11,y+4,.82,'#393d40');
    }
  }
  rect(81,142,89,66,'#77513a');
  for(let j=0;j<2;j++){
    const y=158+33*j;
    for(const s of [-1,1]){
      for(const [i,c]of ['#e8cf96','#482c26','#b57847','#72443a','#372e29'].entries())line(82,y+s*(13-i*1.39),169,y+s*(13-i*1.39),1.57,c);
      const end=124+s*38;
      for(let k=0;k<4;k++){
        const x=end-s*k*4.3;
        ink([[x,y-8],[x-5*s,y-6],[x-8*s,y],[x-5*s,y+6],[x,y+8]],2.15,['#9e442d','#c4a982','#413e30','#8c9a78'][k]);
      }
    }
    const flower=(x,r,c)=>{
      for(let i=0;i<7;i++)dot(x+r*Math.cos(2*i*Math.PI/7),y+r*Math.sin(2*i*Math.PI/7),r*.61,c);
      dot(x,y,r*.71,'#f2c466');dot(x,y,r*.33,'#83392a');
    };
    flower(124,5.2,j?'#adc196':'#d18455');
    for(const s of [-1,1])flower(124+s*12.3,3,j?'#cd9a6d':'#87a089');
  }
  rect(171,142,36,66,'#9e5834');
  rect(175,146,28,58,'#eeddb9');
  for(let x=176;x<204;x+=4)line(x,145,x,205,.94,'#84502a');
  for(let y=147;y<206;y+=4)line(174,y,204,y,.91,'#90572e');
  for(const x of [175,189,203])line(x,144,x,205,1.83,'#754026');
  for(const y of [145,154,195,205])line(174,y,205,y,2.08,'#64341d');

  // A diagram of surviving red pigment on broken white plaster.
  rect(209,142,47,66,'#555045');
  const chips=[[[214,149],[233,148],[227,162],[218,166]],[[241,149],[250,154],[246,163],[232,174],[228,164]],
    [[211,177],[220,167],[228,179],[226,189],[216,191]],[[232,177],[243,168],[249,175],[245,187],[231,188]],
    [[219,196],[230,189],[244,194],[240,203],[223,203]]];
  for(const p of chips){
    const lo=Math.min(...p.map(q=>q[1])),hi=Math.max(...p.map(q=>q[1]));
    for(let y=lo;y<hi;y++){
      const xs=[];
      p.forEach(([x,z],i)=>{
        const [u,v]=p[(i+1)%p.length];if((z>y)!==(v>y))xs.push(x+(y-z)*(u-x)/(v-z));
      });
      if(xs.length===2)rect(Math.min(...xs),y,Math.abs(xs[0]-xs[1]),1.25,'#cfbca5');
    }
  }
  for(let i=0;i<7;i++)for(let j=0;j<3;j++){
    const x=215+i*4,y=168+i*3+j*3;
    if(i===3)continue;
    dot(x,y,1.18,(i+j)%2?'#995039':'#e3d5b3');
  }
  ink([[220,153],[224,156],[222,162]],2.4,'#844431');
  ink([[235,166],[238,158],[246,151]],1.95,'#973d29');
  grain(212,146,38,56,['#916857','#d3bfa8','#7b5a49','#c78867'],91,.73);
  rect(0,208,123,48,'#dedbd5');
  const text=(t,x,y,n,c)=>{
    g.textBaseline='middle';g.textAlign='center';g.fillStyle=c;
    g.font='700 '+n+'px "Noto Serif CJK KR",serif';g.fillText(t,x,y);
  };
  for(const [i,c]of [...'송암동굴'].entries()){
    text(c,18+i*28,232,24,'#705b31');text(c,17+i*28,230,24,'#dfb743');
  }
  rect(124,208,132,19,'#514633');text('동암리벽화무덤',188,217,14,'#ebe3c6');
  rect(124,228,132,28,'#d5d9cf');text('원 명 사',188,240,17,'#305454');
}

// Station joinery, openwork and temple woodwork. The temple plaque reads right to left.
function paintEasttown(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const spot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const line=(c,w,...a)=>{
    g.beginPath();g.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const label=(s,x,y,dx,h,c,font)=>{
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.font='bold '+h+'px '+font;
    Array.from(s).forEach((ch,i)=>g.fillText(ch,x+i*dx,y));
  };
  let seed=372;
  const rand=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  rect(0,0,256,256,lamps?'#000':'#d8d2c6');
  // Different lights for the tall waiting room, low side doors and the blue tower.
  for(const [x,y,w,h,n,t] of [[148,39,46,82,3,0],[200,39,52,82,2,1],[133,192,54,60,2,2]]){
    if(!lamps){
      rect(x-1,y-1,w+2,h+2,'#676964');rect(x,y,w,h,t===2?'#bcc7c9':'#e9e6dc');
      rect(x+3,y+2,w-6,h-4,'#2b373b');
    }
    const step=(w-5)/n;
    for(let j=0;j<n;j++){
      const a=x+4+step*j,b=step-2.7,c=t===2?'#aac2cd':'#e5bb80';
      const rows=t===1?[[3,12],[19,h-34]]:[[3,12],[18,h-39],[42,13]];
      if(!t)rows[2]=[65,12];
      for(const [k,[v,d]] of rows.entries()){
        if(lamps){
          if((t===2||k===0||t===1&&j===1)&&k!==2)rect(a,y+v,b,d,c);
          continue;
        }
        rect(a,y+v,b,d,['#46545d','#3e4c50','#5d7481'][t]);
        rect(a,y+v,b,3,'#2c373d');
        rect(a,y+v+5,b,1.5,'#829294');
        line('#687b80',1.3,a,y+v+d*.76,a+b,y+v+d*.55);
        rect(a-1.6,y+v-1.6,b+2,1.6,'#c5c5bc');
      }
      if(lamps)continue;
      rect(a-2,y+2,1.7,h-4,'#cfcec5');
      if(t===1){
        rect(a,y+h-13,b,9,'#a1a5a2');rect(a+1,y+h-12,b-2,7,'#c3c5bd');
        rect(a+(j?1:b-3),y+45,2,13,'#d0b388');
      }
    }
  }
  if(lamps)return;
  rect(1,1,115,35,'#453428');rect(4,4,109,29,'#211f1b');
  label('殿雄大',24,18,34,25,'#ead8ae','serif');
  for(const [x,y,w,s,d] of [[119,3,133,'회령청년',31],[3,39,60,'풍어',28]]){
    rect(x-1,y-1,w+2,33,'#afa79b');rect(x,y,w,30,'#fff8e9');
    label(s,x+(w-d*(s.length-1))*.5,y+14.8,d,25,'#923029','sans-serif');
  }
  // Pier screens of the smaller station. A repeated pierced diamond inside a scallop.
  rect(1,73,64,50,'#e1ded4');rect(4,74,58,47,'#737674');
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const x=13.8+i*19.2,y=85.8+j*23.4;
    for(const c of [-1,1])for(const d of [-1,1]){
      line('#edebe3',1.6,x,y+11.9*d,x+4*c,y+7*d,x+7.3*c,y+7*d,x+7.3*c,y+3.4*d,x+9.4*c,y);
      line('#d0cfc9',1.1,x,y+d*7,x+5*c,y,x,y-d*7);
    }
    spot(x,y,1.9,'#f2efe2');
  }
  // Teal shutters and timber lattice. The bottom rail is a solid panel.
  for(const [x,y,w,h,n,k] of [[68,39,74,82,3,1],[193,192,60,60,2,0]]){
    const wood=k?'#468279':'#8a553c',lit=k?'#6dafa4':'#bb815b';
    rect(x-1,y-1,w+2,h+2,k?'#48786d':'#633823');
    for(let i=0;i<n;i++){
      const a=x+w*i/n,b=a+w/n;
      rect(a+.5,y+1,b-a-1,h-2,wood);
      rect(a+2,y+3,b-a-4,h*.68,k?'#244344':'#3c2d26');
      for(let j=0;j<6;j++)rect(a+3+j*(b-a-7)/5,y+3,1.2,h*.68,k?'#4c857b':'#996546');
      for(let v=7;v<h*.68;v+=5)rect(a+2,y+v,b-a-4,1,k?'#4e817b':'#88573e');
      rect(a+2,y+h*.78,b-a-4,h*.18,k?'#375a50':'#513121');
      rect(a+3,y+h*.78+1,b-a-6,h*.18-2,k?'#518b82':'#965739');
      rect(a+1,y+1,1.1,h-2,lit);rect(a,y+h*.73,b-a,1.4,lit);
      rect(b-1,y,1,h,k?'#1e4644':'#51261a');
    }
  }
  // Weathered coloured bracket ends, rafter tips and exposed joinery.
  rect(1,126,128,87,'#553b2b');
  for(const [y,c]of [[128,'#89633b'],[131,'#674130'],[134,'#3e665a'],[148,'#774438'],[153,'#c39a62']])rect(3,y,124,3,c);
  for(let j=0;j<3;j++){
    const x=23.6+j*41.4;
    for(const s of [-1,1])for(let k=0;k<3;k++)line(['#af6843','#a78355','#537367'][k],2,x+s*(15+k*2),133,x+s*(11+k*2),141,x+s*(15+k*2),151);
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4;
      spot(x+7*Math.cos(a),141+7*Math.sin(a),2.86,k%2?'#cb9f66':'#bc764c');
    }
    spot(x,141,5,'#315647');spot(x,141,2.85,'#dbb66a');
  }
  rect(2,163,126,25,'#422c21');
  for(let i=0;i<6;i++){
    const x=13.3+i*20.66;
    for(const [r,c] of [[9.7,'#816041'],[8,'#a79068'],[6.3,'#544937'],[4.4,'#916849'],[2.6,'#775034']])spot(x,175,r,c);
  }
  for(let i=0;i<36;i++)rect(3+rand()*85,192+rand()*19,4+rand()*36,1,i%3?'#73513a':'#38281e');
  // The lower wall uses irregular split stones in staggered courses.
  rect(131,125,124,64,'#665643');
  for(let row=0;row<5;row++){
    const y=127+12*row;
    let a=132;
    while(a<251){
      const b=Math.min(252,a+10+rand()*24);
      const color=['#ae967b','#bcab8f','#a18c74','#97836b'][Math.floor(rand()*4)];
      rect(a,y,b-a,11,color);rect(a+2,y,b-a-3,1.7,'#d2bca0');
      rect(a,y+9,b-a,1.6,'#827260');rect(a,y+1,1,3,'#766352');
      a=b+1.4;
    }
  }
  for(let i=0;i<410;i++)rect(132+rand()*118,127+rand()*58,.52+rand()*2.2,1,i%3?'#a99881':'#907b60');
  rect(2,216,126,38,'#465258');
  for(let j=0;j<4;j++){
    const y=217+j*9;
    rect(3,y,124,4.9,'#b7b9b5');rect(3,y,124,1.8,'#eeece4');
    rect(3,y+5.5,124,2,'#626765');
  }
  for(let i=0;i<=4;i++)rect(3+30.5*i,217,2.4,35,'#dbdcd7');
}

// One lift and three rotating platforms. Keep the opaque position, colour,
// normal and UV buffers shared by all four, including in the shadow pass.
// An illustrative cycle with a smooth lift, hold, gravity and magnetic brake.
export function towerHeight(time) {
  const t=time%32;
  if(t<5)return 7;
  if(t<24) {
    const f=(t-5)/19;
    return 7+37*f*f*(3-2*f);
  }
  if(t<27)return 44;
  const fall=2.07,g=9.81,v=g*fall;
  const brake=2*(37-.5*g*fall*fall)/v;
  const d=t-27;
  if(d<fall)return 44-.5*g*d*d;
  if(d<fall+brake)return 7+.5*v/brake*(fall+brake-d)**2;
  return 7;
}
export function animateRides(T,base,motion) {
  return orbitParts(T,base,motion,'Kaeson platform',towerHeight);
}
