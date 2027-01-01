// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintRoyal:cell===8?paintRidge:cell===9?paintValley
    :cell===11?paintLegacy:cell===12?paintWestArt:cell===13?paintSongdo:cell===14?paintCourtEarth:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Cell 7. The surviving tablet, contrasting granite and warm facing stone,
// and the uneven turf of the two old courts.
export function paintRoyal(g,lamps) {
  if(lamps)return;
  let state=181752;
  const rand=()=>(state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function line(x,y,u,v,width,c) {
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.lineWidth=width;g.strokeStyle=c;g.stroke();
  }
  function specks(x,y,w,h,count,grain,ink) {
    for(let j=0;j<count;j++){
      const a=grain*(.12+rand()),b=grain*(.12+.7*rand());
      box(x+rand()*(w-a),y+rand()*(h-b),a,b,ink[j%ink.length]);
    }
  }
  function stain(x,y,w,h,n,c) {
    for(let j=0;j<n;j++){
      let a=x+rand()*w,b=y+rand()*h;
      for(let i=0;i<5;i++){
        a+=rand()*3.3-1.65;b+=rand()*2.47-1.235;
        box(a,b,.7+rand()*2.19,.41+rand()*1.75,c);
      }
    }
  }
  box(0,0,256,256,'#dad5c9');
  // Wet lower edges and pale feldspar on the coarser stones.
  box(189,0,67,97,'#e3e3db');
  stain(196,8,51,82,18,'#47494835');
  specks(191,3,62,89,357,1.69,['#fffefbc5','#78706794','#48444066','#d6caba']);
  box(152,96,104,61,'#e7c6aa');
  for(let i=0;i<29;i++){
    const x=154+rand()*94;
    line(x,98,x+rand()*3,98+rand()*51,.51+rand()*1.64,'#9a62423a');
  }
  stain(162,106,83,42,16,'#7a51452c');
  specks(155,99,97,55,273,1.85,['#fffaf9b9','#aa6c48a5','#ffffff9c','#8c72554a']);
  box(91,156,83,100,'#c0c2bd');
  stain(101,163,62,82,38,'#26343958');
  stain(104,184,58,53,26,'#62624b49');
  for(let j=0;j<29;j++){
    const u=97+rand()*65,v=232+rand()*16;
    line(u,v+4,u+rand()*7-3.5,v-5-rand()*12,.4+rand()*1.7,'#3e434a41');
  }
  stain(102,164,62,82,17,'#efe4aa49');
  specks(95,159,76,92,524,1.93,['#4d544b88','#fffef394','#646655a5','#f2f1e6c9']);
  // The clipped surfaces and the grass bending over the kerbs.
  box(0,144,92,112,'#e2e5d8');
  specks(4,147,85,105,228,3.66,['#ffffff4d','#534c3a2e','#4e693126']);
  for(let i=0;i<264;i++){
    const x=5+81*rand(),y=151+99*rand();
    line(x,y,x+.64-1.41*rand(),y-.5-rand()*3,.43+.8*rand(),i%3?'#6570446a':'#ffffcb83');
  }
  box(174,157,82,99,'#e1cc9e');
  for(let i=0;i<280;i++){
    const x=181+67*rand(),y=163+76*rand();
    line(x,y,x+rand()*7.5-3.75,y+rand()*12,.4+.76*rand(),['#854c2b69','#7f724f94','#ffffeba7'][i%3]);
  }
  // Rounded strokes of the vertical title on the 1754 tablet. The long
  // reverse text is too small in the survey views to transcribe reliably.
  box(0,0,151,144,'#293244');
  specks(3,3,145,136,215,1.22,['#d5d0c438','#13141c66','#0e151942']);
  const letters={
    '朝':'0141 2022 0343460603 0444 0747 2629 596760909989 6393 6696',
    '鮮':'2003 114123 0343470703 0545 2327 1809 2829 3849 5061 9081 5292 5494 5696 7279',
    '國':'0090990900 1383 2444462624 1747 516588 847658 7182',
    '定':'4051 03029293 1484 5459 5686 261809 274999',
    '宗':'4051 03029293 2474 0696 565949 2709 7799',
    '大':'0494 40442609 446899',
    '王':'0181 1484 0999 4149',
    '厚':'90101609 3181843431 3383 3585676949 2797',
    '陵':'09003013242616 4181 6063 3393 5345 738595 5537 46866839 566899',
    '安':'4051 03029293 0494 43462889 8486573909',
    '后':'9051111509 1393 3585893935',
    '祔':'1021 02322406 2429 2436 504334 4349 5393 808979 5566',
    '左':'0292 4045130809 3676 5659 1999'
  };
  function glyph(key,x,y,w,h,color,width,style=letters) {
    for(const part of style[key].split(' ')){
      const pos=i=>[x+w*Number(part[i])/9,y+h*Number(part[i+1])/9];
      for(let i=2;i<part.length;i+=2)line(...pos(i-2),...pos(i),width,color);
    }
  }
  for(const [j,col] of ['朝鮮國','定宗大王厚陵','定安王后祔左'].entries()){
    for(const [i,key] of [...col].entries()){
      glyph(key,58.3-j*23.79,(j?12.21:31.28)+i*20.61,14.41,13.61,'#a5a9ac',.833);
    }
  }
  for(let col=0;col<7;col++)for(let j=0;j<27-(col%4===2?5:0);j++){
    const x=91+7.96*col,y=9.47+4.6*j;
    line(x,y,x+2.18+2*rand(),y,.47,'#9da2a6');
    line(x+3.84*rand(),y,x+2.45,y+2.94,.54,'#8b949d');
    line(x+1.08,y+2.47,x+3.9,y+2.47,.5,'#a7b1bb');
  }
  // Small, faded red place name on the west marker at Kyongrung.
  box(151,0,38,96,'#e2dfd9');
  specks(154,3,32,90,106,1.41,['#444c563c','#fffdf6ba']);
  const place={'경':'015155 6282 6484 8085 172666777869291817',
    '릉':'108082121383 0595 172666777869291817'};
  glyph('경',159,19,21,23,'#944434',2.03,place);
  glyph('릉',159,49,21,23,'#92423a',2.01,place);
}

// One regional cell. The palace-green and mineral-red finishes at Kwangje
// occupy the upper half. The lower courses serve the ruined ridge wall.
export function paintRidge(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const poly=(p,c)=>{
    g.beginPath();
    g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.closePath();g.fillStyle=c;g.fill();
  };
  const circle=(x,y,r,c)=>{
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  fill(0,0,256,256,lamps?'#000':'#453e35');
  if(lamps)return;
  let seed=1887;
  const sample=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const random=n=>Math.floor(sample()*n);
  const grain=(x,y,w,h,n)=>{
    for(let i=0;i<n;i++)fill(x+sample()*(w-2),y+sample()*(h-1),.3+sample()*1.6,.53+sample()*.56,
      sample()<.49?'#372d2942':'#fff2c537');
  };
  const petal=(x,y,k)=>{
    circle(x,y,k,'#583727');circle(x,y,k*.9,'#b28040');circle(x,y,k*.77,'#9a3923');
    for(let i=0;i<6;i++)circle(x+k*.45*Math.cos(i*1.047),y+k*.45*Math.sin(i*1.047),k*.20,'#e69461');
    circle(x,y,k*.28,'#2b6855');circle(x,y,k*.125,'#f4be63');
  };
  // Both signs read from right to left, as on the two surviving beams.
  for(const x of [3,131]){
    const name=x===3?'殿雄大':'樓光普';
    fill(x,3,122,30,'#7c4d30');fill(x+2,4,118,28,'#d3b276');
    fill(x+3,5,116,26,'#efdeba');
    g.font='bold 25px "Noto Serif CJK KR","Batang",serif';
    g.textAlign='center';g.textBaseline='middle';g.fillStyle='#251b18';
    for(let j=0;j<3;j++)g.fillText(name[j],x+24+37*j,17.5);
    grain(x,3,122,30,257);
  }
  // A single narrow door leaf. An eight-part rosette fills the recessed
  // field beneath the dark diagonal lattice in the main hall.
  for(const [x,hall] of [[3,true],[47,false]]){
    const jade=hall?'#427e71':'#77a692',lining=hall?'#163435':'#204c43';
    fill(x,37,40,91,'#63291f');fill(x+1,38,38,88,jade);
    fill(x+2,39,36,86,'#255549');fill(x+3,40,34,84,jade);
    const ht=hall?60:58;
    fill(x+4,42,32,ht,lining);
    for(let i=0;i<ht-1;i++)for(let j=-12;j<=8;j++){
      const v=j*7+i;
      if(v>=0&&v<31)for(const t of [v,30-v])fill(x+4+t,42+i,1.47,1.34,jade);
    }
    if(hall){
      fill(x+3,105,34,18,'#8b3824');
      fill(x+5,106,30,16,'#3c322a');
      fill(x+6,107,28,14,'#703425');
      for(const s of [-1,1])poly([x+20,119,x+20+10*s,116,x+20+13*s,112,x+20+5*s,114],'#429483');
      petal(x+20,113,6.5);
    }else{
      fill(x+3,102,34,20,'#346a60');fill(x+4,104,32,16,'#397364');
      fill(x+5,105,30,14,'#925039');
    }
    grain(x,37,40,91,200);
  }
  // Rafter ends, floral tie beams, painted bracket arms and railing boards.
  fill(91,37,162,20,'#253e35');
  for(let i=0;i<8;i++)petal(101+20*i,47,9.3);
  fill(91,60,162,21,'#863523');fill(91,62,162,17,'#37836a');
  fill(91,63,162,15,'#9a673e');fill(91,64,162,13,'#16483e');
  for(let i=0;i<6;i++){
    const x=104+27*i;
    poly([x-12,70.5,x,64,x+12,70.5,x,77],'#79af8c');
    poly([x-9,70.5,x,65,x+9,70.5,x,76],'#ad653a');
    petal(x,70.5,5.12);
  }
  fill(91,84,78,44,'#793326');
  for(const s of [-1,1])for(let i=0;i<3;i++){
    const x=130+s*(28-i*8),y=100+i*3;
    poly([130,125,x-8,103,x,87,x+7,104],i%2?'#19534d':'#42866c');
    circle(x,y,7,'#d2a86a');circle(x,y,5,'#a74b2f');circle(x,y,3.4,'#3c6752');
  }
  petal(130,111,12);
  fill(173,84,80,44,'#a7472b');fill(173,87,80,38,'#305f4c');fill(173,89,80,34,'#d6d1aa');
  for(const x of [193,233]){
    poly([x-17,106,x,94,x+17,106,x,118],x===193?'#bb5532':'#282c27');
    circle(x,106,8,x===193?'#a14325':'#31342b');
  }
  grain(91,37,162,91,965);

  // Broken courses of wedge-shaped stone. Adjacent rows share an irregular
  // seam, with pale lichen, split edges and thin shims between large blocks.
  fill(0,131,256,125,'#4d493e');
  const tones=['#a69e89','#998e77','#8d897d','#ada595','#7d7968','#a19e91','#958e82','#90877a'];
  const line=(x,j)=>132+j*10.13+Math.sin(x*.089+j*1.81)*1.3+Math.cos(x*.13+j*.37)*.78;
  for(let j=0;j<12;j++){
    let x=-random(12);
    while(x<256){
      const w=9+random(20),l=x+.7,r=Math.min(x+w-.6,256);
      const yl=line(l,j)+.42,yr=line(r,j)+.35,bl=line(l,j+1)-.43,br=line(r,j+1)-.53;
      const u=1+sample()*2,v=.7+sample()*1.7,cut=sample()*2;
      poly([l,yl+v,l+u,yl,r-1,yr,r,yr+1.6,r-.63,br-1.3,r-u,br,l+1.45,bl,l-.28,bl-1.47],tones[random(tones.length)]);
      poly([l,yl+v,l+u,yl,r-1,yr,r-cut-2,yr+.85,l+u+1,yl+.96,l,yl+v+2],'#eee5c875');
      poly([l,bl-2.5,l+3,bl-1.2,r-2,br-1.8,r,yr+1.2,r-.48,br,r-u,br,l+1.5,bl],'#413c3149');
      if(sample()<.28)poly([l+3,bl-1,l+4,yl+2,r-2,yl+4.4,r-1,yr+2.2],'#685a462b');
      if(sample()<.37){
        const a=l+3+sample()*(w-6),b=(yl+bl)*.5;
        for(let k=0;k<6;k++)circle(a+sample()*4-2,b+sample()*3-1.5,.41+sample()*.92,'#d3d0a87d');
      }
      if(sample()<.27)poly([l-1,bl,l+1.5,bl+.7,l+3.1,bl+.2,l,bl-1.8],'#a19e91');
      x+=w;
    }
  }
  grain(0,132,189,123,2060);
  // Mineral veins and the coarser grain of the nearest wedge faces.
  fill(189,131,67,69,'#e4dfd6');
  for(let j=0;j<119;j++){
    const x=193+sample()*58,y=134+sample()*62,w=sample()*5,h=.6+sample()*3;
    poly([x-w,y-.4,x,y-h,x+w,y+h*.61,x-2,y+h],j%2?'#6e66462e':'#544d451e');
  }
  for(let j=0;j<13;j++){
    const x=194+sample()*54,y=135+sample()*59;
    for(let k=0;k<8;k++)circle(x+sample()*6-3,y+sample()*5-2,.15+sample()*1.47,'#fffbdc99');
  }
  grain(189,131,66,68,832);
  fill(189,201,67,55,'#cbc8a5');
  for(let j=0;j<161;j++){
    const x=193+sample()*55,y=203+sample()*50,w=sample()*5,h=.6+sample()*3;
    poly([x-w,y,x,y-h,x+w,y+h,x-1,y+h*.44],j%2?'#62703847':'#9e864649');
  }
  grain(189,201,67,55,690);
}

// One 256 px cell in the treasures atlas. The falling water has a clear
// border on every side. Ripples, wet rock and reflective pools stay still.
export function paintValley(g,lamps) {
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
  rect(0,0,256,256,lamps?'#000':'#c7c3b6');
  if(lamps)return;
  let seed=91507;
  const r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const line=(p,w,color)=>{
    g.beginPath();
    for(let i=0;i<p.length;i+=2){
      if(i)g.lineTo(p[i],p[i+1]);
      else g.moveTo(p[i],p[i+1]);
    }
    g.strokeStyle=color;g.lineWidth=w;g.stroke();
  };
  const grain=(x,y,w,h,n,colors)=>{
    const chips=colors||['#716d666b','#9a937ba3','#554f4277','#fffdf8bf','#fffef9a3','#817e75a3'];
    for(let i=0;i<n;i++){
      const u=x+(w-1.5)*r(),v=y+(h-1.35)*r();
      rect(u,v,.26+1.13*r(),.35+.92*r(),chips[(r()*chips.length)|0]);
    }
  };
  rect(0,0,134,82,'#dddacc');
  rect(135,0,121,119,'#ddd9d0');
  rect(0,82,70,59,'#dadfd4');
  rect(70,82,64,59,'#e4ceb1');
  rect(0,212,134,44,'#d4c5ad');
  rect(193,119,63,68,'#c8e4df');
  rect(193,187,63,69,'#bcbfbb');
  // Thin, undulating bands in the broad slabs below the crest.
  for(let i=0;i<38;i++){
    const x=137+18*r(),y=4+r()*99,d=3+r()*7;
    const p=[x,y,x+13,y+d*.69,x+31,y+d*.67,x+42,y+d,x+66,y+d*.49,x+85,y+d*.82,x+99,y+d*.57];
    line(p,i%3?.81:3.2,i%2?'#aea38b6e':'#fffdf889');
    if(i%4===1)line(p.map((q,j)=>j%2?q+1.15:q),1.12,'#82776562');
  }
  for(let i=0;i<6;i++){
    const a=152+16*i-4*r(),b=3+27*r();
    line([a,b,a-4,b+13,a+1,b+24,a+8,b+62,a+7,b+82],.77,'#6358486c');
  }
  grain(136,1,119,117,1561);
  for(let i=0;i<69;i++){
    const x=2+93*r(),y=2+66*r();
    line([x,y,x+8,y+3,x+15,y+2,x+25,y+7,x+36,y+6],.4+2*r(),i%3?'#887a604a':'#ffffffe8');
  }
  for(let i=0;i<44;i++){
    const u=12+r()*107,v=10+r()*58;
    for(let j=0;j<13;j++){
      const x=u+10*r()-5,y=v+8*r()-4;
      line([x,y,x+4*r(),y+2,x+6*r(),y+1],.5+3*r(),j%2?'#82944c91':'#6977477e');
    }
  }
  grain(1,1,131,79,860);
  for(let i=0;i<166;i++){
    const x=1+58*r(),y=88+44*r(),d=1+7*r();
    line([x,y,x+2,y-2,x+d,y-3],.42+1.54*r(),i%2?'#ffffffe4':'#8397849a');
    const u=74+r()*38,v=84+50*r();
    line([u,v,u+7,v-.63,u+18,v+.55],.1+.52*r(),i%3?'#684d385b':'#fff1cdce');
  }
  for(let i=0;i<213;i++){
    const x=3+56*r(),y=86+51*r(),d=3.84*r();
    const c=i%4===0?'#f8fff69a':i%3===0?'#7286667b':'#38543e9b';
    line([x,y,x+d,y-2.75,x+d+4.11,y-.27],.9+1.82*r(),c);
  }
  // Paired lotus scrolls on the cornice and five petals at each rafter.
  rect(0,141,134,34,'#2c6253');
  for(const y of [145,168]){
    rect(0,y,134,4,'#883527');rect(0,y+1,134,1.5,'#edd197');
  }
  const petal=(x,y,r,t,w,c)=>{
    const arc=(a,h)=>[x+h*Math.sin(a),y-h*Math.cos(a)];
    const p=[x,y,...arc(t-w,.7*r),...arc(t,r),...arc(t+w,.7*r),x,y];
    line(p,1.2,'#19382b');line([x,y,...arc(t,.71*r)],r*w*.94,c);
    line([x,y,...arc(t,.61*r)],.7,'#f4dfb3');
  };
  const flower=(x,y,a)=>{
    for(let i=0;i<5;i++)petal(x,y,a,i*Math.PI*.4,.565,i%2?'#bf4937':'#d36d40');
    g.beginPath();g.arc(x,y,a*.187,0,Math.PI*2);g.fillStyle='#f8d481';g.fill();
  };
  for(let j=0;j<3;j++){
    const x=25+j*41;
    for(const s of [-1,1]){
      const p=[x+6*s,160,x+12*s,164,x+18*s,162,x+21*s,156,x+17*s,152,x+11*s,154,x+14*s,158,x+16*s,156];
      line(p,4.6,'#20453b');line(p,2.7,'#75bea0');line(p,1,'#dddca3');
    }
    flower(x,158.5,9.1);
  }
  rect(0,175,40,37,'#31584a');flower(20,192.7,13.6);
  rect(40,175,94,37,'#b1b6b3');
  for(let j=0;j<6;j++)for(const [a,w,col]of [[0,4.8,'#7e858b'],[4,6,'#e0e2df'],[5,1.8,'#fff'],[8,2.3,'#999fa1']])
    rect(44+j*14+a,175,w,37,col);
  for(let i=0;i<22;i++){
    const u=2+110*r(),v=215+35*r();
    line([u,v,u+6,v-1.25,u+14,v+.34,u+19,v+.13],.57,'#69553b99');
  }
  grain(1,214,130,41,586);
  for(let i=0;i<115;i++){
    const x=196+r()*56;
    if(i<64){
      const y=190+r()*25;
      line([x,y,x+1,y+7,x-2,y+21,x+.36,y+39],.3+1.67*r(),i%3?'#65757269':'#fff9e798');
    }
    const y=123+r()*58,a=196+43*r();
    line([a,y,a+7,y-1,a+9,y+.38,a+15,y-.12],.42+1.21*r(),i%3?'#fbffffb3':'#70a2a397');
  }
  grain(196,189,59,66,415);
  rect(135,120,57,136,'#f2fbff');
  for(let i=0;i<143;i++){
    const x=139+49*r(),y=121+126*r(),d=5+(252-y)*r();
    const c=i%3===1?'#a2c3d575':i%5?'#fcffffe3':'#c0dfe8dd';
    line([x,y,x-.73,y+.42*d,x+.62,y+.69*d,x,y+d],.32+1.51*r(),c);
  }
}

// Tongam stone courses, Jangsu roof tiles and painted timber bands.
// Neither a backlit inscription nor a night floodlight is assumed here.
export function paintLegacy(g,lamps){
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();};
  const path=(c,w,...q)=>{
    g.beginPath();
    g.moveTo(q[0],q[1]);
    for(let i=2;i<q.length;i+=2)g.lineTo(q[i],q[i+1]);
    if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  };
  let seed=6259;
  const draw=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const palette=['#d2cbbc','#b2b6aa','#cec8b6','#a8aaa3','#c6c4b8','#a99d8c','#bbc2bd','#d4cbbb','#bdbdb4'];
  rect(0,0,256,117,'#494943');
  // Each row crosses both edges of the UV patch. The chipped upper
  // ridges and a few mineral stains break up its otherwise even courses.
  for(let i=0;i<8;i++){
    const x0=4-(i%2?18:0),y=4+i*13;
    let x=x0;
    for(let k=0;k<7;k++){
      const b=k===6?x0+248:x+31+draw()*8;
      const a=y+.47+draw(),u=y+11.9+draw()*.7,v=draw()*1.32,c=palette[draw()*palette.length|0];
      for(const sx of i%2&&k===0?[0,248]:[0]){
        const l=x+sx+.45,r=b+sx-.2;
        path(c,0,l,a+2+v,l+3,a,r-3,a+.6,r,a+2,r-.5,u-v-1,r-3,u,l+2,u-v,l,u-2);
        path('#f3f1de',.84,l+1,a+3,l+4,a+.6,r-4,a+1);
        path('#88877c',1.36,l+2,u-v-1,r-4,u-.85,r-1,u-v-2);
        for(let j=0;j<9;j++){
          const p=l+3+draw()*(r-l-8),q=y+3+draw()*7;
          rect(p,q,.75+draw()*3,.65+draw()*.62,j%3?'#48483944':'#fef9dd99');
        }
        if(draw()<.28){
          const p=l+draw()*(r-l-6)+2;
          path('#65635799',.92,p,a,p-1,a+3,p+2,a+5,p+1,a+7);
        }
      }
      x=b;
    }
  }
  // Glazed barrel and pan tiles. A repeated bay contains twelve ridges.
  rect(0,114,256,75,'#632c24');
  for(let i=0;i<12;i++){
    const x=8+20*i;
    rect(x,116,19.6,72,i%3?'#b65c45':'#a54f3c');
    rect(x+5,116,4.3,72,'#723628');
    rect(x+3,116,4.8,72,'#c7765a');
    rect(x+2,116,1.8,72,'#e1a07b');
    rect(x+11,116,3.2,72,'#994434');
    for(let j=0;j<4;j++){
      const y=117+17*j;
      path('#73372c',1.8,x+.25,y+7,x+4,y+5,x+8.6,y+7);
      path('#dd8d6c',1,x+.25,y+5,x+4,y+4,x+8.6,y+5.6);
      path('#77372d',1.4,x+9,y+12,x+14,y+14,x+19.8,y+12.7);
      path('#d79271',.9,x+9,y+10.7,x+14,y+12.5,x+19.8,y+11.3);
    }
  }
  const flower=(x,y,r)=>{
    dot(x,y,r,'#1a3d3d');
    dot(x,y,r*.91,'#92c3a0');
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4,p=x+Math.cos(a)*r*.61,q=y+Math.sin(a)*r*.61;
      dot(p,q,r*.277,'#315668');
      dot(p,q,r*.186,'#e6d5a6');
    }
    dot(x,y,r*.53,'#944335');
    dot(x,y,r*.36,'#d8764a');
    dot(x,y,r*.18,'#f7da86');
  };
  rect(0,189,256,67,'#163e3d');
  for(const [y,h,c] of [[193,2,'#b7d9aa'],[197,25,'#367866'],[224,2,'#edc784'],[228,3,'#b94435'],[232,15,'#256067'],[249,2,'#c1daaa']])
    rect(3,y,193,h,c);
  for(let i=0;i<4;i++){
    const x=i*48+28;
    for(const s of [-1,1]){
      path('#ecdc9b',2,x+24*s,209,x+17*s,202,x+10*s,209,x+17*s,216,x+24*s,209);
      dot(x+17*s,209,2.5,'#8e3735');
      path('#93b591',1.6,x+24*s,236,x+12*s,243,x+4*s,236);
    }
    flower(x,209,12.6);
    dot(x,239,5,'#b74235');
    dot(x,239,2.75,'#f0c275');
  }
  flower(225,222,26.9);
}

// Cell 12. Two kinds of masonry and narrow swatches for individually cut faces.
export function paintWestArt(g,lamps) {
  if(lamps)return;
  let seed=77359;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const poly=(p,c)=>{
    g.beginPath();g.moveTo(...p[0]);
    for(let i=1;i<p.length;i++)g.lineTo(...p[i]);
    g.closePath();g.fillStyle=c;g.fill();
  };
  const vein=(x,y,w,h,c)=>{
    poly([[x,y],[x+w*.4,y-h*.21],[x+w,y+h*.49],[x+w*.54,y+h*.16],[x+w*.23,y+h*.52]],c);
  };
  function chip(p) {
    const [a,b,c,d,e,f,l,r]=p,x=(a[0]+d[0]+l[0])/3,y=(b[1]+e[1]+l[1])/3;
    poly(p,['#efeada','#d7d2c5','#d4cabb','#c1bbae','#aaa49a','#e5e1d6','#c6c1ad'][Math.floor(rnd()*7)]);
    poly([a,b,c,[x,y]],'#fff3');
    poly([f,e,d,[x,y]],'#46352648');
    poly([a,b,c,[c[0]-1,c[1]+1.2],[a[0],a[1]+1.3]],'#fff7');
    poly([d,e,f,l,[l[0]+1,l[1]-.8],[e[0]-1,e[1]-1.8]],'#2b1e1648');
    if(rnd()>.32)vein(x-4,y,7+rnd()*5,1.8,'#51453459');
  }
  fill(0,0,256,256,'#706858');
  // Broken bond and small edge spalls on cut stone.
  for(let j=0;j<9;j++) {
    const y=3+j*13.5;
    for(let x=2;x<192;) {
      const end=Math.min(199,x+19+rnd()*19),z=y+.2+rnd(),b=y+12.9;
      const r=1.1+2.1*rnd(),s=1+rnd()*1.6;
      chip([[x+r,z],[end-6,z-.4],[end-1,z+s],[end-.6,b-3],[end-3,b-rnd()],
        [x+6,b],[x+.4,b-s],[x+.6,z+r]]);
      x=end;
      if(198-x<7)break;
    }
  }
  // Irregular joints, smaller packing stones and flecks of pale crustose lichen.
  fill(0,128,201,128,'#51483c');
  let prev=[];
  for(let j=0;j<8;j++){
    const next=[];
    for(let i=0;i<=8;i++)next.push([i===0?1:i===8?199:24.5*i+3+(j%2?-5:5)+8*(rnd()-.5),
      j===0?130:j===7?254:130+j*17.6+8*(rnd()-.5)]);
    if(prev.length)for(let i=0;i<8;i++){
      const [a,b]=prev[i],[c,d]=prev[i+1],[e,f]=next[i+1],[l,r]=next[i];
      const z=1.3+rnd()*4.3;
      chip([[a+z,b+1],[c-z,d+1],[c+(e-c)*.18-.7,d+3.4],[e+(c-e)*.25-1,f-4],[e-4.3,f-1],
        [l+z,r-.3],[l+(a-l)*.23+.6,r-3.5],[a+(l-a)*.24+.7,b+3]]);
      if(rnd()>.41)poly([[a,b-2.2],[a+3.5,b+.2],[a+.4,b+2.3],[a-2,b+.9]],'#c0b49c');
    }
    prev=next;
  }
  fill(201,0,55,256,'#e7e3d7');
  fill(201,55,55,51,'#d8ceba');
  fill(201,106,55,52,'#d5d0b1');
  fill(201,158,55,50,'#c5ae8e');
  fill(201,208,55,48,'#a6aa73');
  for(let j=0;j<1060;j++){
    const x=rnd()*255,y=rnd()*255;
    const c=rnd()<.49?'#fffce060':'#332c2640';
    if(j%5)fill(x,y,.5+rnd()*1.8,.6+rnd()*.9,c);
    else vein(x,y,2+rnd()*7,1.1+rnd()*3,c);
  }
  for(const [x,y,c,r] of [[213,33,'#ada79a69',6],[226,78,'#f8f5d8cd',13],[216,86,'#9b773f8f',5],
    [245,64,'#9b753898',9],[217,140,'#6b7335bb',11],[236,129,'#a0a049c0',12],[244,118,'#fdf1bccf',7],
    [171,169,'#fff1d4be',8],[50,238,'#e8e8bdb6',8],[81,148,'#f9f2cabc',6],[41,57,'#b4804066',6]]) {
    for(let j=0;j<26;j++) {
      const a=j*2.4,d=Math.sqrt(rnd())*r;
      fill(x+Math.cos(a)*d,y+Math.sin(a)*d*.72,1+rnd()*3,1+rnd()*2,c);
    }
  }
  for(let j=0;j<78;j++) {
    const x=202+52*rnd(),y=161+95*rnd(),w=2+rnd()*3,h=1+rnd()*1.4;
    poly([[x,y],[x+w*.45,y-h],[x+w,y-.2],[x+w*.76,y+h*.75],[x+1,y+h]],j%3?'#43362266':'#fbf6c990');
  }
}

export function paintSongdo(g,lamps) {
  if(lamps)return;
  const fill=(c,...r)=>{g.fillStyle=c;g.fillRect(...r);};
  let seed=10903;
  const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  function grain(x,y,w,h,c,inclusions,n) {
    fill(c,x-2,y-2,w+4,h+4);
    for(let i=0;i<n;i++){
      const a=x+rnd()*(w-6),b=y+rnd()*(h-2);
      const s=.58+rnd()**3*4.6;
      if(i%7===0)fill('#f0e9d5',a+.4,b+.66,s*.79,.62);
      fill(inclusions[i%inclusions.length],a,b,s,.36+rnd()*1.63);
    }
  }
  const quartz=['#c6c4b5','#aaa99d','#e4e4d9','#f3eedb','#aba494','#ccc6b5'];
  grain(4,4,120,70,'#d9d7c9',quartz,346);
  grain(132,4,120,70,'#dbdcd7',['#b9bbb8','#cfcfc7','#f3f3ef','#a9a89e','#bebcb3'],351);
  // Flakes, hairline fractures and quartz chips on individual blocks.
  for(let i=0;i<28;i++){
    let x=4+rnd()*88,y=7+rnd()*51;
    const step=rnd()*1.3-.52;
    for(let j=0;j<10;j++){
      fill(i%3?'#bfb9a6':'#f0ead6',x,y,.67+rnd()*1.9,.63);
      x+=rnd()*2.31;y+=step+rnd()-.5;
    }
  }
  grain(4,82,120,66,'#949451',['#b8b564','#b6ad74','#c6c17b','#706d39','#636838','#777946'],387);
  grain(132,82,120,66,'#b7a078',['#cbb189','#948066','#ddca97','#8c7254','#b99d75'],345);
  // Alternating long and short joints survive the distant texture filter.
  fill('#5a5a4d',2,154,178,100);
  for(let j=0;j<8;j++){
    let x=3;
    while(x<176){
      const w=Math.min(178-x,10+21*rnd());
      const y=156+12*j;
      const col=['#a8aaa2','#b8b5aa','#a0a29b','#b8b8ab','#9e9b8d'][Math.floor(rnd()*5)];
      fill(col,x,y,w-.79,10.98);
      fill('#d7d6c6',x+.52,y,w-1.64,.92);
      fill('#827b69',x+.74,y+9.62,w-1.34,1.12);
      x+=w;
    }
  }
  // Interpretive lettering on two small field markers.
  g.textAlign='center';g.textBaseline='middle';
  g.font='bold 20px "Noto Serif CJK KR", serif';
  for(const [x,s] of [[185,'발어참성'],[219,'개성내성']]){
    grain(x,157,28,94,'#e0ddce',quartz,73);
    for(const [dy,c] of [[1.18,'#faf8f1'],[0,'#504d45']]){
      g.fillStyle=c;
      [...s].forEach((l,i)=>g.fillText(l,x+14,170+22*i+dy));
    }
  }
}

// Packed earth in the upper court. The worn approaches line up with
// the three stairs. Tones and wear are estimates from the courtyard views.
function paintCourtEarth(g,lamps){
  if(lamps)return;
  let seed=4437;
  const next=()=>(seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296;
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const u=x=>2.3+7.11*(x+25.55),v=z=>2.3+7.12*(z+6.4);
  fill(0,0,256,256,'#c3b196');
  for(let i=0;i<326;i++){
    const x=next()*256,y=next()*256;
    fill(x,y,3+next()*19,1.8+next()*7,i%3?'#f1dcbd16':'#715a3b14');
  }
  function path(...points){
    g.lineJoin='round';g.lineCap='round';
    g.beginPath();g.moveTo(u(points[0]),v(points[1]));
    for(let i=2;i<points.length;i+=2)g.lineTo(u(points[i]),v(points[i+1]));
    for(const [w,c] of [[27,'#ac92752c'],[21,'#ead1a846'],[14,'#ecd1ac66'],[9,'#f7e9c52a']]){
      g.strokeStyle=c;g.lineWidth=w;g.stroke();
    }
  }
  path(-1.48,30,-2.41,24.5,-2.08,17,-.231,10,0,7);
  path(-11,30,-5,27.1,-2.4,24.62);
  path(-14.32,27,-8.11,26.58,-3.8,25);
  path(-17,13,-6.46,12.44,-.86,12.33,4.3,13.34);
  // Short sloping apron below the lower stone course.
  for(let j=0;j<4;j++){
    fill(u(-10.68),v(6.4)+j*1.5,150,1.509,['#624d3982','#705b485a','#75604a3c','#846e4f2b'][j]);
  }
  for(let i=0;i<5100;i++){
    const x=next()*256,y=next()*256;
    fill(x,y,next()*1.127+.342,next()*.758+.419,i%3?'#fffbde4d':'#483c2f38');
  }
}
