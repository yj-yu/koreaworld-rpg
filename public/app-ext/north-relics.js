// Separate finishes for stations, stonework and temple ornament.
export function paintHeritage(g,cell,lamps,art) {
  const draw=cell===7?paintHamgyong3:cell===8?paintKoguryo3:cell===9?paintHalls
    :cell===11?paintHwang:cell===12?paintDiamond:cell===13?paintArts:null;
  if(!draw)return false;
  draw(g,lamps,art);
  return true;
}

// The raised white cap and branches are modelled separately from the rubbed stone.
function paintHamgyong3(g,lamps) {
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const spot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const draw=(c,w,...p)=>{
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  };
  const text=(s,x,y,h,c)=>{
    g.fillStyle=c;g.font='bold '+h+'px "Noto Serif CJK KR",Batang,serif';
    g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y);
  };
  let seed=82732;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  box(0,0,256,256,lamps?'#000':'#e3ded0');
  if(!lamps) {
    // Only the five title characters. Flecks indicate the worn vertical
    // inscription below, avoiding a fictitious transcription.
    box(0,0,74,177,'#afaea5');
    for(let i=0;i<44;i++){
      const x=rand()*65,y=rand()*149;
      box(x,y,rand()*8,rand()*27,i%3?'rgba(213,210,179,0.35)':'rgba(81,87,91,0.17)');
    }
    for(let i=0;i<1250;i++)box(2+rand()*70,2+rand()*171,rand()*2,.4+rand(),i%3?'#cbc8b8':'#918f84');
    Array.from('碑捷大關北').forEach((c,j)=>text(c,11+j*13,13,12,'#807866'));
    for(let i=0;i<17;i++)for(let j=0;j<36;j++) {
      const x=5+3.78*i,y=24+3.9*j;
      if(rand()>.1) {
        const c=rand()>.29?'#a39f8f':'#a2a195';
        box(x+.5,y,1.65,.57,c);box(x+1,y-.4,.54,2.8,c);
        box(x+rand(),y+1.36,1.62,.65,c);
      }
    }
    for(let j=0;j<2;j++) {
      const y=j*33,c=j?'#2b221b':'#f3e6c1';
      box(75,y,108,30,j?'#ebd9a8':'#2c2721');
      for(const v of [1,28])box(76,y+v,106,1,j?'#c49754':'#94704a');
      Array.from(j?'殿寶樂極':'殿雄大').forEach((s,i)=>text(s,(j?94:102)+(j?23:27)*i,y+15.5,j?21:22,c));
    }
    // Paired striped ends on the beams, interlocking floral rings, painted rafters.
    box(75,65,108,28,'#174335');
    for(const y of [66,89]) {
      box(75,y,108,2,'#dcb05c');box(75,y+1,108,.7,'#f4eac0');
    }
    for(const s of [-1,1]) {
      const x=129+s*53;
      ['#7b2824','#eda94d','#296a73','#e0cd7d','#852720','#438466','#f3ca60'].forEach((c,i)=>{
        const a=x-s*(2.3+2.95*i);
        draw(c,2.7,a,69,a-2*s,73,a+s,79,a-2*s,84,a,88);
      });
    }
    for(let x=105;x<161;x+=12){
      spot(x,78.5,5.7,'#6ea18e');spot(x,78.5,4.6,'#3e5955');
      for(let i=0;i<4;i++)spot(x+2.46*Math.cos(i*1.5708),78.5+2.46*Math.sin(i*1.5708),2.1,'#d17b58');
      spot(x,78.5,1.9,'#f0ce78');
    }
    box(75,94,108,20,'#382d28');
    for(let j=0;j<9;j++){
      const x=81+j*12;
      spot(x,99,5.9,'#d4ccc0');spot(x,99,4.4,'#67615a');spot(x,99,2.9,'#948c7c');
      spot(x,99,1.45,'#d4cebd');box(x-2.9,107,6,5,'#ecbf7c');box(x-1,108,2,3,'#71352a');
    }
    box(75,115,108,62,'#716b61');
    for(let k=-1;k<=3;k++)for(let i=-1;i<4;i++){
      const x=75+i*36+(k%2?14:0),y=116+k*15;
      if(y<115||x+35<76||x>181)continue;
      const u=Math.max(75,x),w=Math.min(182,x+35)-u;
      box(u,y,w,14,['#c1b9aa','#cec5b1','#b6ad9b','#c9c4b9'][Math.floor(rand()*4)]);
      box(u,y,w,1.3,'#e2dac7');
      for(let l=0;l<45;l++)box(u+w*rand(),y+2+10*rand(),1.4,.72,l%2?'#9c978a':'#dad2bf');
    }
    // The raised bosses and scrolls on the bronze bell.
    box(185,126,71,51,'#635f54');
    for(let y of [128,171])box(185,y,71,2,'#a8997a');
    for(let i=0;i<3;i++)for(let j=0;j<3;j++){
      const x=193+i*10,y=139+j*11;
      spot(x,y,4.8,'#918b77');spot(x,y,3.6,'#46473e');spot(x-.8,y-.7,2.8,'#837d6f');
    }
    for(let i=0;i<8;i++){
      const a=i*Math.PI*.25;
      spot(237+10*Math.cos(a),150+10*Math.sin(a),4.6,'#989284');
      spot(237+10*Math.cos(a),150+10*Math.sin(a),3.1,'#595d55');
    }
    spot(237,150,6.5,'#a59a7b');spot(237,150,4.5,'#6e6d60');
    // Long split bark, with a separate pale lower portion on the live tree.
    box(0,179,87,77,'#b1a597');
    for(let i=0;i<29;i++) {
      const x=2+i*2.84,d=4*(rand()-.5);
      draw(i%3?'#746c5f':'#ccc3ae',1+2*rand(),x,179,x+d,191,x-d,210,x+d*1.7,232,x+1,256);
    }
    for(let i=0;i<174;i++) {
      const x=3+80*rand(),y=180+67*rand();
      draw(i%2?'#685d53':'#d1cabc',.8+rand()*.8,x,y,x-.75,y+3,x+1,y+5+5*rand());
    }
    box(0,179,87,20,'#e1ddd0');
    for(let i=0;i<31;i++) {
      const x=2+i*2.7;
      draw(i%3?'#c0bbaa':'#ede8d9',1.24,x,179,x+.7,186,x-1,193,x,198);
    }
    box(89,179,88,77,'#7fa65a');
    const c=['#86aa60','#aed16a','#c9dc61','#90bd51','#5d9050','#a0c650'];
    for(let i=0;i<208;i++) {
      const x=94+78*rand(),y=185+68*rand(),r=3+2*rand();
      draw(c[Math.floor(rand()*c.length)],0,x,y,x-r,y-r*.76,x-r*.55,y-r,x,y-r*.8,x+r*.39,y-r*1.1,x+r,y-r*.64);
      if(i%3===0)draw('#d3d88a',.68,x,y,x+r*.51,y-r*.95);
    }
    // Coffered lotus above the pavilion floor.
    box(179,179,77,77,'#295445');
    for(let j=0;j<4;j++) {
      const y=181+18*j;
      for(let i=0;i<4;i++)spot(190+18*i,y+9,6.4,'#507767');
    }
    spot(217,217,33,'#d2a45a');spot(217,217,31,'#235658');
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,c=Math.cos(a),s=Math.sin(a);
      const p=(x,z)=>[217+c*x-s*z,217+s*x+c*z];
      draw('#eac58b',0,...p(5,0),...p(19,6),...p(30,0),...p(19,-6));
      draw('#b76146',0,...p(8,0),...p(19,4.5),...p(28,0),...p(19,-4.5));
      draw('#d99960',1,...p(12,0),...p(24,0));
    }
    spot(217,217,9.2,'#456b53');spot(217,217,6.5,'#eebd66');
  }
  // A little light through the patterned paper. The stone and tree stay unlit.
  for(let j=0;j<2;j++){
    const y=j*64;
    box(185,y,71,62,lamps?'#000':'#532820');
    box(189,y+3,63,56,lamps?'#22160b':j?'#617367':'#86a494');
    for(let i=0;i<5;i++)for(let k=0;k<4;k++) {
      const x=195+12.6*i,v=y+10+14*k,a=lamps?'#000':'#d3c196';
      draw(a,1.6,x-6,v,x,v-7,x+6,v,x,v+7,x-6,v);
      spot(x,v,2.4,lamps?'#080401':j?'#d2b362':'#d1c8a2');
    }
    if(j)for(const v of [15,43]){
      box(189,y+v,63,4,lamps?'#070302':'#748cb4');
      for(let i=0;i<5;i++)spot(195+i*12.6,y+v+2,1.6,lamps?'#0e0905':'#d3c28e');
    }
  }
}

// Cell 8. New artwork for the hedge, turf and granite of the enclosed plots.
function paintKoguryo3(g,lamps){
  if(lamps)return;
  let seed=301906;
  const r=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function stroke(x,y,u,v,w,c){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  const paper='#eeeade',ink='#322f26';
  rect(0,0,256,256,paper);
  rect(0,0,128,128,'#eef0da');
  // Patches of bent grass and dry stems. Keep the perimeter soft.
  for(let i=0;i<238;i++){
    const x=5+116*r(),y=11+111*r(),lean=Math.sin(x*.11+y*.036)*2.3;
    for(let j=0;j<6;j++){
      const u=x-2+r()*5,v=y+3*r(),t=u+lean+r()*2.56-1.1,h=v-2-r()*5.8;
      stroke(u,v,t,h,.52+r()*.71,j<3?'#67744a36':'#fffff4a6');
      if((i+j)%13===0)stroke(t,h,t+.44,h-1.75,1.27,'#eacf893c');
    }
  }
  // Branches beneath the small, paired leaves of a clipped hedge.
  rect(128,0,64,128,'#b0bd91');
  for(let i=0;i<129;i++){
    const x=136+48*r(),y=22+102*r(),s=r()<.5?1:-1;
    const h=5+10*r(),w=1+4*r();
    stroke(x,y,x+s*w,y-h,1.41,'#4b4835aa');
    for(let j=0;j<5;j++){
      const u=x+w*j*s/5,v=y-h*j/5;
      const a=u+(j%2?1:-1)*(1.4+r()*2.15),b=v-1-2.6*r();
      stroke(u,v,a,b,1.8+2*r(),j<2?'#5d7436ac':'#f2f3ceec');
      stroke(u,v+.46,a,b+.46,.57,'#69653164');
    }
  }
  // Granitic grit, compacted earth and thin laminae in the dressed slabs.
  rect(192,0,64,128,'#efe9d7');
  rect(0,128,96,128,'#e7e4db');
  for(let i=0;i<1600;i++){
    rect(194+57*r(),2+122*r(),.37+r()*2.41,.44+r()*1.57,
      ['#fffcedbd','#9e85664e','#7062433c','#fffef9ea'][i%4]);
    rect(1+92*r(),129+123*r(),.38+1.48*r(),.47+1.58*r(),
      ['#74655344','#564b383b','#ffffffbf','#7779743c'][i%4]);
  }
  for(let i=0;i<11;i++){
    let x=4+r()*23,y=141+r()*98;
    for(let j=0;j<9;j++){
      const u=x+3+r()*3.77,v=Math.max(131,Math.min(252,y-3+5.2*r()));
      stroke(x,y,u,v,1.2+1.7*r(),i%2?'#afa99138':'#ffffff61');
      x=u;y=v;
    }
  }
  // The nomination records both a notice and a small marker. These are new
  // place labels with the name and location of each site.
  g.textAlign='center';g.textBaseline='middle';
  g.font='bold 18px "Noto Serif CJK KR",Batang,serif';
  g.fillStyle='#6b4835';
  for(const [i,ch] of [...'국보유적'].entries())g.fillText(ch,79,149+i*28,11);
  function nameplate(s,x,y,w){
    g.save();g.scale(1.38,1);g.fillText(s,x/1.38,y,w/1.38);g.restore();
  }
  for(const [i,name] of ['안악1호무덤','안악2호무덤','덕화리무덤떼'].entries()){
    const y=128+42*i;
    rect(96,y,160,42,paper);
    rect(102,y+4,146,1,'#918775');
    rect(102,y+23,146,.85,'#918775');
    g.fillStyle=ink;g.font='bold 14px "Noto Serif CJK KR",Batang,serif';
    for(let j=0;j<name.length;j++)nameplate(name[j],122.5+21*j,y+13.15,19.2);
    g.fillStyle='#494739';g.font='9px "Noto Sans CJK KR","Malgun Gothic",sans-serif';
    nameplate(i===2?'평안남도 대동군 덕화리':'황해남도 안악군 대추리',175,y+30.25,123);
    rect(102,y+36.3,146,1,'#918775');
  }
}

// Station lettering, square clock, cast reliefs and the panels seen in station photographs.
function paintHalls(g,lamps,art) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const stroke=(x,y,u,v,c,w)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const board=(s,x,y,w,h,wall,ink)=>{
    fill(x,y,w,h,lamps?'#141311':wall);
    const n=s.length,step=(w-4)/n;
    g.fillStyle=lamps?'#733427':ink;g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+Math.min(h*.91,step*.98)+'px "Noto Sans CJK KR",sans-serif';
    for(let i=0;i<n;i++)g.fillText(s[i],x+2+step*(i+.5),y+h*.509,step*.94);
  };
  fill(2,2,141,94,lamps?'#030303':'#eee9db');
  if(art) {
    g.save();
    if(lamps)g.globalAlpha=.24;
    g.drawImage(art,3,3,139,92);
    g.restore();
  }
  board('정주',146,2,108,45,'#f5ede5','#8b2522');
  board('운전',146,50,108,45,'#faf9f4','#b33629');
  board('청진청년역',2,99,161,42,'#dccba8','#6f2e25');
  board('정주청년역',2,144,161,39,'#efe8db','#912923');
  board('운전역',2,186,98,32,'#f3f0e7','#9e3221');
  // Hands are driven by game time in the renderer.
  fill(166,99,88,84,lamps?'#171514':'#615e52');
  fill(169,102,82,78,lamps?'#ae966c':'#ede9d4');
  for(let i=0;i<60;i++){
    const a=i*Math.PI/30,d=35/Math.max(Math.abs(Math.sin(a)),Math.abs(Math.cos(a)));
    const u=Math.sin(a),v=-Math.cos(a),b=d-(i%5?2:6.5);
    stroke(210+d*u,141+d*v,210+b*u,141+b*v,'#282927',i%5?.85:2.9);
  }
  dot(210,141,4,'#262725');
  // Paired panes with a transom. Only occasional bays have light behind them.
  for(const [x,lit] of [[215,false],[236,true]]) {
    fill(x,187,18,67,lamps?(lit?'#ca9c65':'#000000'):'#31414a');
    for(const xx of [x,x+9]) {
      fill(xx+1,189,7,13,lamps?(lit?'#8b623d':'#000000'):'#4b616b');
      fill(xx+1,205,7,47,lamps?(lit?'#bfa07a':'#000000'):'#405563');
      fill(xx+1,207,7,6,lamps?'#070807':'#233444');
    }
  }
  if(lamps)return;
  // Raised floral frieze and pierced lozenges below the Unjon eave.
  fill(2,221,129,33,'#d8d6cc');
  for(const [dx,dy,c] of [[1,1.4,'#98958d'],[-.4,-.5,'#faf9ef']]){
    for(const x of [23,67,111]){
      for(let i=0;i<8;i++) {
        const a=i*Math.PI/4;
        const u=Math.sin(a),v=Math.cos(a);
        stroke(x+dx+2*u,237+dy+2*v,x+dx+10*u,237+dy+10*v,c,3.4);
      }
      dot(x+dx,237+dy,4,c);
    }
    for(const x of [7,43,86])for(const s of [-1,1]) {
      stroke(x+dx,237+dy,x+dx+6,237+dy+5*s,c,1.7);
      stroke(x+dx+6,237+dy+5*s,x+dx+12,237+dy,c,1.7);
    }
  }
  fill(103,186,73,32,'#e2dfd4');
  for(let x=105;x<=162;x+=17)for(const y of [189,203]){
    stroke(x,y,x+13,y+10,'#6b6661',2);
    stroke(x+13,y,x,y+10,'#6b6661',2);
    stroke(x+2,y+10,x+15,y,'#fbf9ef',1);
  }
  // The posted timetable is too small to read. Reproduce the ruled paper.
  fill(179,186,33,68,'#efebd8');fill(182,191,27,3,'#99594a');
  for(let j=0;j<13;j++)fill(182,198+j*4,19+(j*7)%9,1,'#999183');
  fill(193,198,2,51,'#c2b9a5');
  fill(134,221,42,33,'#d6d0c0');
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    dot(155+8*Math.cos(a),237+8*Math.sin(a),4.4,'#a4a197');
    dot(154+8*Math.cos(a),236+8*Math.sin(a),4.1,'#f4eede');
  }
  dot(155,237,5,'#c7bda7');
}

function paintHwang(g,lamps) {
  if(lamps)return;
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function line(c,w,...points) {
    g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.stroke();
  }
  function dot(c,x,y,r) {
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  // Right-to-left sign boards. Colour and calligraphy are interpretive.
  const jade='#26534c', turquoise='#548b79', honey='#dda753', red='#9e4536', dark='#222b29';
  for(const [x,label]of [[2,'樓風淸'],[130,'閣星七']]) {
    fill('#582f28',x,2,124,43);fill(honey,x+3,5,118,37);fill(dark,x+4,6,116,35);
    g.font='bold 30px "Noto Serif CJK KR",Batang,serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle='#f0da9b';
    Array.from(label).forEach((ch,i)=>g.fillText(ch,x+27+35*i,23.5));
    for(const u of [8,116])for(const v of [11,36])dot(honey,x+u,v,1.45);
  }

  // Two bands, one with lotus medallions and one with interlocked chevrons.
  for(const x of [2,130]) {
    fill(jade,x,48,124,40);
    for(const y of [51,82]){
      fill(honey,x,y,124,3);fill(red,x,y+1,124,1);
    }
    for(let i=0;i<6;i++){
      const a=x+2+i*20;
      line('#9cb598',2,a,68,a+10,56,a+20,68,a+10,80,a,68);
      line(turquoise,2,a+4,68,a+10,61,a+16,68,a+10,75,a+4,68);
      dot(honey,a+10,68,2.6);
    }
  }
  for(const x of [33,95]) {
    dot(dark,x,68,14);dot('#c5a76c',x,68,12.5);dot('#643f31',x,68,11.4);
    for(let i=0;i<8;i++) {
      const u=x+8*Math.cos(i*Math.PI/4),v=68+8*Math.sin(i*Math.PI/4);
      dot('#dfba89',u,v,3.38);dot('#aa4331',u,v,2.45);
    }
    dot(honey,x,68,4.4);dot(jade,x,68,1.85);
  }

  // Staggered rubble and joints beneath the surviving terraces.
  fill('#554e48',2,91,120,87);
  for(let j=0;j<7;j++){
    let x=3;
    for(let i=0;x<119;i++) {
      const a=1+j*32+i,b=92+j*12,w=Math.min(120-x,13+Math.round(6*Math.sin(4.65*a)+4));
      if(w<4)break;
      const c=['#99988b','#b4ae98','#908977','#a6a290','#87897f'][a%5];
      const o=1.4*Math.sin(a*4.14);
      fill(c,x+1,b+1,w-2,10);
      line(c,2.1,x+1,b+3,x+w*.28,b+1+o,x+w-1,b+1,x+w-.4,b+6,x+w-2,b+10,x+3,b+10-o,x+1,b+7,x+1,b+3);
      line('#cac2a9',1.1,x+1,b+6,x+2,b+2,x+w*.6,b+1.7+o*.4);
      line('#746e60',1.2,x+3,b+10-o,x+w-3,b+10,x+w-1,b+7);
      x+=w;
    }
  }
  // Grey-blue paper lattice at Hyonam, painted double leaves at Paeyop.
  fill('#53372c',125,91,71,87);fill('#567472',129,95,63,79);fill('#a9b4ab',133,99,55,71);
  for(let x=135;x<189;x+=6.4)fill('#5a7772',x,98,1.45,73);
  for(let y=101;y<171;y+=6.6)fill('#506966',132,y,57,1.3);
  for(const x of [139,159,179])fill('#34595a',x,95,2.7,78);
  for(const y of [111,149])fill('#456460',130,y,62,2.7);
  fill('#3c3528',199,91,55,87);fill('#4a6e55',201,93,51,83);
  for(const x of [203,228]){
    fill('#c0b592',x,96,22,56);
    for(let i=0;i<6;i++){
      const y=96+i*9;
      line('#77402a',1.35,x,y,x+10,y+9,x+21,y);
      line('#496848',1.55,x,y+9,x+10,y,x+21,y+9);
    }
    for(const u of [x+5,x+15])fill('#535c40',u,96,1.8,56);
    fill('#79382b',x,155,21,18);fill(turquoise,x+2,157,17,14);dot(honey,x+10.5,164,5);dot(red,x+10.5,164,3);
  }

  // Faint vertical traces of the 36 columns. No transcribed inscription.
  fill('#91938a',2,181,103,73);
  for(let i=0;i<36;i++){
    const x=6+i*2.63;
    for(let j=0;j<9;j++){
      const t=i*2.483+j*4.213;
      fill(Math.sin(t)>.05?'#7a8076':'#888b81',x,184+7.1*j,1,3.9+2.7*Math.sin(t+.61));
    }
  }
  for(let i=0;i<31;i++){
    const u=7+91*(.5+.48*Math.sin(3.59*i)),v=192+54*(.5+.5*Math.cos(6.7*i));
    line('#a4a59b',1,u-1,v+1,u,v,u+1,v+2);
  }
  line('#434b49',1.7,103,198,97,204,98,209,95,212,96,220,96,226,102,233);
  line('#b9b9af',1,102,198,96,204,97,209,94,212,95,220,95,226,101,233);

  // Nested hexagons scored into the stone tortoise shell.
  fill('#999787',108,181,69,73);
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    const x=119+i*20,y=194+j*23;
    for(let n=0;n<3;n++){
      const a=10-n*2,b=11.5-n*2.35;
      line(n===1?'#bdb6a8':'#696c62',1.3,x,y-b,x+a,y-b*.5,x+a,y+b*.5,x,y+b,x-a,y+b*.5,x-a,y-b*.5,x,y-b);
    }
  }
  // Sandy gravel breaking through the turf.
  fill('#b7a278',181,181,73,73);
  for(let i=0;i<136;i++){
    const x=184+(47*i%67),y=184+(13*i+i*i*3)%67;
    line(i%3?'#a4946d':'#cab58b',.65+i%2,x,y,x+1+i%3,y+.8*Math.sin(i));
  }
}

// Mineral streaks, line cuts and stone surfaces at the three Kumgang sites.
// These are painted here, including the verse marks and the small reliefs.
function paintDiamond(g,lamps){
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(0,0,256,256,lamps?'#000000':'#d8d3c7');
  if(lamps)return;
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const line=(x,y,u,v,w,c)=>{
    g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  function stroke(nodes,w,c){
    for(let i=1;i<nodes.length;i++)line(...nodes[i-1],...nodes[i],w,c);
  }
  let seed=199307;
  const random=()=>((seed=Math.imul(1103515245,seed)+12345>>>0)/4294967296);
  function granite(x,y,w,h,raw){
    fill(x,y,w,h,raw?'#d1c7bb':'#e8e5dc');
    const shades=raw?['#b4a795','#dacec2','#a4988f','#e4d7c2','#b9b1a6','#d8cfc2','#cac2b5']:
      ['#ece9e4','#d6d2c8','#dbd9d3','#eee7db','#e7e0d8','#ede9e4','#e9e8dd'];
    for(let j=0;j<104;j++){
      const u=x+2+random()*(w-7),v=y+random()*h*.67;
      line(u,v,u+3*(random()-.58),Math.min(y+h,v+12+random()*h*.66),.6+random()*4,shades[j%7]);
    }
    if(raw){
      for(let j=0;j<23;j++){
        const u=x+8+random()*(w-14),v=y+random()*h*.38+5;
        for(let i=0;i<16;i++){
          dot(u+random()*8-4,v+random()*11-5,.3+random()*1.6,['#93946f','#acac8c','#8a876d','#d1c6a8'][i%4]);
        }
      }
      for(const points of [[[3,36],[31,47],[39,56],[53,63],[57,81]],[[87,2],[85,15],[96,43],[106,48],[116,69],[138,87]],
        [[116,69],[115,79],[128,97]],[[53,63],[73,68],[85,77]]]){
        stroke(points.map(([a,b])=>[a,b+1.18]),1.01,'#e3d7c4');
        stroke(points,.88,'#827665');
      }
    }
    for(let j=0;j<(raw?2153:1621);j++){
      const tone=['#fffaf4','#faf6e9','#afa892','#756f64','#dcd9d0','#f1ebdd','#bfb8aa'][j%7];
      fill(x+random()*(w-1),y+random()*(h-1),.53+random()*.85,.42+random()*(raw?1.24:.68),tone);
    }
  }
  granite(1,1,139,106,true);
  granite(142,1,113,106,false);
  // Buff grit and exposed quartz along the foot of the gate stones.
  fill(1,109,139,77,'#e1d5b9');
  for(let i=0;i<1028;i++){
    const u=3+random()*131,v=111+random()*73;
    const c=['#a68f67','#ebdaa9','#dec899','#f4ead4','#c3aa84','#f5dfb9'][i%6];
    line(u,v,u+random()*(i%7===0?4.64:1.55),v+random()-.5,.47+random()*.9,c);
  }
  // A lotus, folded robe, linked hands and nimbus in the tablet with sixty seats.
  fill(141,109,55,65,'#c9bba7');
  dot(168.5,131,20,'#d2c6b5');dot(168.5,131,18,'#9f8f80');
  dot(168.5,131,16.4,'#b1a695');
  for(const d of [-1,1]){
    const arc=(p,w,c)=>stroke(p.map(([x,y])=>[168.5+d*x,y]),w,c);
    arc([[0,159],[15,158],[12,140],[7,136],[0,136]],12,'#8d806d');
    arc([[0,157],[14,156],[10,139],[6,138],[0,138]],10,'#d9cebd');
    arc([[2,157],[10,152],[6,139]],1.55,'#9c8f7c');
    arc([[4,146],[7,149],[2,150]],1.48,'#a4947f');
    arc([[14,156],[3,154],[0,152]],1.9,'#a39784');
    arc([[0,165],[9,165],[20,163]],4,'#786e62');
    for(let i=0;i<4;i++)arc([[i*5-1,162],[i*5+1,167],[i*5+4,162]],2.4,'#e7d9c1');
  }
  dot(168.5,127,10,'#7c7365');dot(168.5,117,4,'#61574d');
  dot(168.5,130,8,'#e2d8c4');dot(168.5,136,2,'#b6a993');
  line(162,129,167,129.5,1.4,'#6f6356');line(170,129.5,175,129,1.4,'#6f6356');
  line(166,133.8,171,133.8,1.4,'#816c58');
  // Coiled hair, in offset rows.
  fill(198,109,57,65,'#897e72');
  for(let i=0;i<8;i++)for(let j=0;j<8;j++){
    const u=201+i*6.65+(j%2)*2,v=113+j*7.9;
    dot(u,v,3.34,'#685f54');dot(u-.23,v-.81,2.97,'#b9ac98');
    dot(u-.63,v-1.22,2.06,'#efe3cf');dot(u+.28,v-.6,1.41,'#918678');
  }
  // Weathering has left interrupted rows of cuts. No speculative names.
  fill(142,176,113,43,'#c3b7a8');
  for(let i=0;i<12;i++){
    const u=146+9.12*i;
    if(i%5===1)continue;
    for(let j=0;j<4;j++){
      const v=179+j*9.69;
      if(random()<.209)continue;
      for(let k=0;k<7;k++){
        const x=u+random()*4,y=v+random()*5;
        const a=k<2?x+2.89:x+random()*1.78-1.17,b=k>=2?y+2.62:y+random()-1;
        line(x+.54,y+.47,a+.54,b+.47,.86,'#ede1cd');
        line(x,y,a,b,.86,k%3?'#958575':'#6b6254');
      }
    }
  }
  g.textAlign='center';g.textBaseline='middle';
  const text=(x,y,s,h,c)=>{
    g.font='bold '+h+'px "Noto Serif CJK KR","Noto Sans CJK KR",serif';
    g.fillStyle=c;g.fillText(s,x,y);
  };
  // The red vertical inventory number stands on a separate pale post.
  fill(225,176,30,43,'#e9e4d9');
  text(239.5,182.4,'제',11,'#883f34');
  text(239.5,196.3,'100',12,'#8b4339');
  text(239.5,210.1,'호',11,'#813f31');
  fill(1,188,139,31,'#ded4bf');
  for(let i=0;i<417;i++)dot(2+random()*136,189+random()*29,.4+random()*.57,i%2?'#b6a792':'#e9e2d2');
  for(const [x,s] of [[22,'三'],[69,'佛'],[116,'巖']]){
    text(x+1.2,204.6,s,27,'#f8edd7');text(x,203.14,s,27,'#716356');
  }
  fill(1,220,254,35,'#3e352c');
  for(const [x,w,s,h] of [[3,56,'삼불암',16],[62,89,'금장암 사자탑',13],[154,99,'장연사 삼층석탑',13]]){
    fill(x,222,w,30,'#9d8459');fill(x+1.3,223.3,w-2.6,27.4,'#374539');
    text(x+w*.5,236.45,s,h,'#f6e7c2');
  }
}

// Original small-scale artwork, confined to one 256 px atlas cell.
function paintArts(g,lamps){
  const tau=2*Math.PI,cos=Math.cos,sin=Math.sin;
  const white='#fbf4df',brass='#d3a963',dark='#61472f',sky='#7395a6',dust='#e6ddce';
  function box(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function oval(c,x,y,w,h,a=0){
    g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,tau);g.fill();
  }
  function path(c,width,x,y,...points){
    g.beginPath();g.moveTo(x,y);
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    if(width){g.lineWidth=width;g.strokeStyle=c;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  }
  function title(t,x,y,w,h,c,font='Noto Sans CJK KR'){
    g.font='bold '+h+'px "'+font+'",sans-serif';
    g.textBaseline='middle';g.textAlign='center';g.fillStyle=c;g.fillText(t,x,y,w);
  }
  function blossom(x,y,w,h,n,c,b){
    for(let i=0;i<n;i++){
      const a=i*tau/n;
      oval(b,x+cos(a)*w*.48,y+sin(a)*h*.48,w*.543,h*.186,a);
      oval(c,x-.54+cos(a)*w*.48,y-.67+sin(a)*h*.48,w*.46,h*.154,a);
    }
    oval(b,x,y,w*.29,h*.29);
    oval(c,x-.432,y-.631,w*.227,h*.226);
  }
  // Projection hall in Yanggakdo. The permanent title stays in place
  // between festivals. The separate motif depicts a strip of film.
  if(!lamps){
    box('#fff',0,0,256,256);
    box('#6c3932',0,0,182,51);
    box('#6c3932',182,0,74,73);
    title('평양국제영화회관',91.1,15.9,175,23,dark);
  }
  title('평양국제영화회관',90.2,14.1,175,23,lamps?'#975b27':'#f4d399');
  title('PYONGYANG INTERNATIONAL',90.221,31.6,166,10,lamps?'#835e42':'#e6cd9d','DejaVu Serif');
  title('CINEMA  HOUSE',90.441,42.6,107,10,lamps?'#966744':'#edd6a4','DejaVu Serif');
  {
    const glint=lamps?'#9e692d':'#e8c684',body=lamps?'#291d12':'#8c6442';
    oval(glint,213.667,48.871,18.012,17.938);
    oval(body,213.667,48.871,16.453,16.553);
    for(const k of [12,6]){
      oval(glint,213.667,48.871,k,16.314);
      oval(body,213.667,48.871,k-1.27,16.039);
    }
    for(const s of [-1,1]){
      path(glint,1.463,199.461,48.867+8*s,207,48.867+9.9*s,220,48.867+9.9*s,228.142,48.867+8*s);
    }
    path(glint,1.316,213.65,32.814,213.65,65.081);
    path(glint,1.403,197.481,48.867,230.103,48.867);
    for(let i=0;i<3;i++){
      const y=8.113+7*i;
      path(glint,0,199.41,y+8.142,204.34,y+3.51,236.614-i*5.244,y+3.51,240.421-i*5.244,y,237.554-i*5.244,y+6.673,229-i*5.244,y+9.018,210.012,y+9.018,205.174,32.621,199.28,26.448);
      path(body,1.013,204.61,y+4.352,232.34-i*5.244,y+4.351);
      for(let j=0;j<7-i;j++)box(body,206.71+j*4.028,y+6.116,2.17,1.434);
    }
  }
  // Nine original poster miniatures, with scenery and theatre props.
  box(lamps?'#221e20':'#282834',0,51,182,35);
  for(let i=0;i<9;i++){
    const x=2+i*20;
    if(lamps){
      box(i%2?'#2b302b':'#49342c',x,54,17.861,29);
      box('#6f5738',x+3.334,55.316,11,2.112);
      continue;
    }
    const c=['#315173','#dfbc80','#ad4435','#58788e','#557b65'][i%5];
    box(c,x,53,17.88,30);
    path('#203443',0,x,76,x+6.437,63+i%3,x+8.434,71,x+13.8,65,x+17.73,69.68,x+17.73,82,x,82);
    if(i%3===0){
      oval('#f6d48b',x+11.334,62.51,3.392,3.39);
      path(white,1.026,x+1.4,65,x+4.418,66.81,x+7.157,65);
    }else if(i%3===1){
      path('#b43730',0,x+4.134,60,x+14.019,61.946,x+4.134,66.686);
      path(white,.94,x+4.184,60,x+4.184,72.44);
    }else blossom(x+9.326,66.091,5.014,5.107,6,'#f0ba98','#922422');
    box(white,x+1.143,54.429,15.266,1.415);
    for(let k=0;k<4;k++)box(k===3?brass:white,x+2.528+3.396*k,75.969-k*.338,2.435,2.851);
    box(brass,x+2.191,80.449,13.061,1.061);
  }
  if(!lamps){
    // A scroll in the spandrel, a torch between the secondary passages,
    // and a cast-metal grille with a central relief medallion.
    box('#ded5c3',0,87,147,64);
    function scroll(x,y,k){
      const pts=[];
      for(let j=0;j<42;j++){
        const a=j*.251,r=(1-j/48)*k;
        pts.push(x-r*cos(a),y-r*sin(a));
      }
      path('#887058',2.692,...pts);
      path(white,1.27,...pts.map(v=>v-.87));
    }
    scroll(15.72,103.31,10.77);scroll(34.253,98.257,6.152);scroll(10.31,124.36,4.847);
    for(const s of [-1,1]){
      path(s<0?'#a18e70':white,2.124,4.584,142.46+s,14.559,116.71+s,40.774,102.715+s,91.771,91.411+s);
      for(let i=0;i<5;i++){
        const x=29.668+i*11.889;
        oval(s<0?'#a88f6e':white,x,109.137-i*2.914+s,7.842,2.314,-.29);
      }
    }
    box('#b8a281',101.923,89.024,41.141,58.221);
    box('#e3dac9',103.415,90.877,37.762,54.867);
    for(const k of [-1,0,1]){
      const u=122.614+k*5.555;
      path('#8b7458',0,u-3.914,114.354,u-4.353,105.432,u+1.347,94.335+3.729*Math.abs(k),u+3.613,107.968,u+2.328,114.354);
      path(white,0,u-3.127,112.833,u-2.279,104.124,u+.931,98.963+3.141*Math.abs(k),u+.755,112.041);
    }
    path('#8c7756',0,108.139,114.511,136.331,114.511,130.622,123.217,124.811,123.217,124.811,136.864,119.775,136.864,119.775,123.217,113.635,123.217);
    path(white,2.063,109.22,115.88,135.218,115.88);
    for(const k of [-1,1])for(let j=0;j<5;j++)oval('#ad916e',122.067+11*k*cos(.283*j),126.171+11*sin(.283*j),3.021,1.054,k*.943);
    box('#564c40',148,87,23,63);
    for(let j=0;j<5;j++)box('#d7bd93',149+j*5.016,88.624,1.762,60.801);
    for(let j=0;j<12;j++)box('#c0a579',149,88.624+5*j,21.237,1.815);
    box('#31353b',184,74,72,46);
    for(let j=0;j<9;j++)box('#897357',185+j*8.346,75,2.661,44.313);
    for(const u of [76.39,114.471])box(brass,185.414,u,69.197,2.074);
    oval('#3b3733',219.253,96.413,16.791,16.977);
    blossom(219.253,96.413,14.816,14.844,8,'#bc9e6d','#6c5644');
    box('#ede5d7',184,121,72,30);
    for(const x of [199.666,220.324,241.219])blossom(x,136.384,9.938,10.41,8,white,'#a38b70');
  }
  box(lamps?'#ffd9a1':'#fffae5',173,88,10,61);
  // Flat frames over the arch, kept symbolic. No photographic data.
  if(!lamps){
    box('#ded8ca',0,152,256,49);
    for(let i=0;i<3;i++){
      const x=2.113+i*39.017;
      box('#765737',x,154.32,36.857,44.307);
      box('#d3a468',x+1.085,155.574,34.581,41.452);
      box(i===2?'#e6dabe':'#dbded9',x+2.48,156.927,31.649,38.765);
      oval('#413630',x+17.928,170.824,9.188,10.912);
      oval('#ba8f71',x+18.672,173.614,7.746,9.016);
      path('#d7b08e',0,x+14.084,166.899,x+23.692,166.98,x+24.672,174.362,x+18.911,180.617,x+14.481,177.729);
      path(i===2?'#974639':'#364052',0,x+2.917,195.984,x+5.117,185.18,x+14.568,180.207,x+23.514,180.207,x+31.993,185.768,x+34.232,195.984);
      path(white,0,x+12.151,181.585,x+18.63,184.078,x+24.117,181.108,x+20.284,191.677);
    }
    // A ribbon of dancers and cranes on a pale blue frieze.
    box('#a8bfc8',120,153,136,47);
    box('#718e9d',121.322,154.611,133.178,43.372);
    for(let i=0;i<4;i++){
      const x=139.362+32.105*i,y=173.548+4.734*sin(i*2.622);
      oval(white,x,y-6.005,1.677,1.919);
      path(white,1.638,x,y-5.67,x-.386,y-.245,x+3.733,y+3.403,x+9.614,y+2.34);
      path(white,1.419,x,y-3.426,x-3.86,y-1.807,x-8.865,y-6.262,x-13.714,y-6.476);
      path(white,1.534,x-1.713,y-3.403,x+4.165,y-4.546,x+8.924,y-9.724);
      path(white,0,x+.23,y-1.566,x-3.136,y+7.028,x-7.631,y+10.43,x+6.419,y+5.511);
      path('#dbc697',1.132,x-13.134,y+9.775,x-8.219,y+6.443,x-1.443,y+11.438,x+10.623,y+10.275,x+14.037,y+7.078);
    }
  }
  for(let i=0;i<5;i++){
    const x=i*51.2;
    if(!lamps){
      box('#353d42',x,202,51.2,54);
      box(['#465662','#64757a','#364552','#6e817a','#667075'][i],x+2,204,47.033,49.621);
      if(i===1||i===4)for(let j=0;j<10;j++)box(j%2?'#738284':'#525f62',x+3.084+j*4.484,207.731,4.625,41.713);
      path('#cfe6ff26',0,x+13.007,204,x+32.277,204,x+16.734,253,x+1.414,253);
      box('#95a3a1',x+1.762,215.881,47.091,1.833);
      box('#95a3a1',x+24.725,204,2.037,48.494);
      box('#b4b8b4',x+1.643,251.977,47.624,1.435);
    }else if(i===1||i===3){
      box(i===1?'#b49868':'#7191a5',x+3.651,206.215,43.999,44.319);
      box('#131419',x+1.762,215.881,47.091,1.833);
      box('#131419',x+24.725,204,2.037,48.494);
    }
  }
}
