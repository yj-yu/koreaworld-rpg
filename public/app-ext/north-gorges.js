// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintOuterRidge:cell===8?paintInnerRidge
    :cell===9?paintPakyonRock:cell===10?paintKomo:cell===11?paintPomsa:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Eroded pegmatite, pools, a continuous strip for moving white water,
// lichen, the tops of trees, and the green boards of the suspension spans.
function paintOuterRidge(g,lamps) {
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  box(0,0,256,256,lamps?'#000':'#ddd5c5');
  if(lamps)return;
  let s=13401;
  const rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
  const line=(x,y,a,b,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const dot=(x,y,w,d,a,c)=>{
    g.beginPath();g.ellipse(x,y,w,d,a,0,2*Math.PI);g.fillStyle=c;g.fill();
  };
  const pick=colors=>colors[Math.floor(rand()*colors.length)];
  // Broad mineral washes followed by mica flakes, quartz and broken seams.
  box(0,0,150,168,'#e9e5dc');
  for(let i=0;i<235;i++){
    const x=13+rand()*124,y=12+rand()*144;
    dot(x,y,4+rand()*9,1.3+rand()*4,-.42+rand()*.73,pick(['#ffffff44','#bbada12a','#fff7d429','#99889119','#b8afb136']));
  }
  for(let i=0;i<1810;i++){
    const n=rand();
    dot(2+rand()*146,2+rand()*164,.18+n*.83,.18+.33*n,rand()*3,
      pick(['#82777269','#584c4850','#e3d3acba','#fffcf4ba','#fffaf4dc','#a7a4ac6b','#ac908273']));
  }
  for(const [a,b,dx,dy,n,r] of [[0,107,5,-2.1,24,.6],[59,84,-1,-6.2,16,.43],[52,100,3.9,-1,29,.65],
      [67,95,1.1,4,19,.44],[102,0,1.9,4,18,.39],[149,138,-4.3,.7,33,.4],[9,159,.65,-3.1,25,.45]]){
    let x=a,y=b;
    for(let j=0;j<n;j++){
      const u=Math.max(.25,Math.min(149,x+dx+3*rand()-1.5)),v=Math.max(.25,Math.min(167,y+dy+3*rand()-1.5));
      line(x-.25,y+.8,u-.25,v+.8,1.1,'#fffff6a8');
      line(x,y,u,v,.31+rand()*r,j%7?'#44392fd0':'#655b5263');
      if(rand()>.74)line(x,y,Math.min(149,x+4*rand()),Math.max(0,y-5*rand()),.45,'#85715a85');
      x=u;y=v;
    }
  }
  box(150,0,60,168,'#d5e8e0');
  for(let i=0;i<445;i++){
    const x=158+44*rand(),y=1+rand()*165,w=.85+rand()*6.5;
    dot(x,y,w,.1+rand()*.82,.21*Math.sin(y/12),pick(['#e3f0efc6','#fffffff1','#87bba85b','#4997913c','#a2d9d985']));
  }
  box(210,0,46,168,'#b7e1dc');
  for(let i=0;i<326;i++){
    const x=212+42*rand(),y=165*rand(),d=4+rand()*34,u=x+1.6*(rand()-.5);
    const c=pick(['#28758337','#4ca2bb37','#fcfffdce','#fbffff70','#fffddc80']);
    for(const y0 of [y,y-164])if(y0+d>0)line(x,Math.max(y0,0),u,Math.min(y0+d,166),.29+rand()*1.43,c);
  }
  for(let i=0;i<244;i++)dot(212+42*rand(),2+162*rand(),.24+.75*rand(),.41+1.31*rand(),0,'#fffffff3');
  box(0,168,116,88,'#a3988c');
  for(let i=0;i<230;i++){
    const x=9+rand()*98,y=175+rand()*75,h=.68+3.7*rand();
    dot(x,y,h*1.78,h,rand()-.5,pick(['#70704cc0','#bac696be','#a9b383a8','#7169508a','#644d4071']));
    for(let j=0;j<3;j++)dot(x+5*rand()-2,y+3*rand()-2,rand()*1.5+.34,.15+rand(),0,'#d7dca5d9');
  }
  box(116,168,70,88,'#b8b79e');
  for(let i=0;i<440;i++){
    const x=119+64*rand(),y=171+80*rand();
    const c=pick(['#edf3d5b8','#9a997edb','#ffeebdbe','#6d6f56ac','#525649a8','#f5f6dabc']);
    dot(x,y,1+rand()*1.45,.34+rand()*.7,rand()*3,c);
    line(x-.9,y+1.7,x+1.4,y+.7,.5,'#fbffcb7e');
  }
  box(186,168,70,88,'#6e9581');
  for(let i=0;i<280;i++){
    const x=187+68*rand(),y=170+84*rand();
    line(x,y,Math.min(256,x+rand()*23+.4),y+rand()-.5,.16+.66*rand(),
      pick(['#433e2f8f','#d4dac885','#47786480','#e1cda38b']));
  }
  for(const y of [171,181,191,201,211,221,231,241,251]){
    line(186,y,256,y,1.3,'#3d443b');line(186,y+1,256,y+1,.76,'#cec9a3');
    for(const x of [193,249])dot(x,y+5,.93,.83,0,'#2f4138');
  }
}

// A drawing of the inscription. Four pairs are read top to bottom from
// the right. The cursive forms and surviving small marks are approximations.
function paintInnerRidge(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#ded6c4');
  if(lamps)return;
  const line=(x,y,a,b,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  let s=11273;
  const rand=()=>((s=Math.imul(1664525,s)+1013904223>>>0)/4294967296);
  function grain(x,y,w,h,n) {
    for(let i=0;i<n;i++){
      const u=x+rand()*w,v=y+rand()*h,b=rand()*.95+.13;
      line(u,v,Math.min(x+w,u+rand()*3),Math.max(y,v-rand()*1.4),b,['#90775a62','#6756525c','#fff3d8b7','#fffcec9c','#b29b898f'][i%5]);
    }
  }
  for(let i=0;i<74;i++){
    const x=rand()*256,y=rand()*256;
    for(let j=0;j<6;j++)line(x+j,y+2*j,x+18*rand()+9,y+2*j-7,1.5,j%2?'#bc8f6624':'#faf2d227');
  }
  // A narrow dark edge and a pale lip to each irregular cut.
  function cuts(cx,cy,k,strokes) {
    for(const [off,thick,c] of [[1.26,1.25,'#fff8e2'],[-.34,1.13,'#5e5046'],[.31,.68,'#95816b']]){
      for(const pts of strokes){
        for(let i=0;i+3<pts.length;i+=2){
          const w=k*thick*(1.4+1.18*Math.sin((i+1.3)/(pts.length-1)*Math.PI));
          const x=cx+pts[i]*k,y=cy+pts[i+1]*k+off,a=cx+pts[i+2]*k,b=cy+pts[i+3]*k+off;
          line(x,y,a,b,w,c);
          if(i>0){g.beginPath();g.arc(x,y,w*.49,0,2*Math.PI);g.fillStyle=c;g.fill();}
        }
      }
    }
  }
  // 蓬萊
  cuts(192,7,1.04,[
    [5,10,17,8,41,5],[14,4,16,13],[32,1,26,13],
    [23,12,16,19,32,13,28,20,19,25],[18,16,24,19,31,22,41,23],
    [19,28,34,25],[18,33,34,30],[14,38,26,35,39,34],[27,23,25,42],
    [4,18,8,22],[3,29,10,26,8,33,10,36,7,42,3,45,10,40,15,40,28,44,41,46,46,44]
  ]);
  cuts(190,63,1.08,[
    [6,11,22,8,42,5],[13,3,17,15],[33,2,27,15],
    [3,22,19,18,37,16],[22,10,23,22,20,43,17,47,12,42],
    [13,22,9,29,4,33],[11,25,16,29],[32,17,28,25,36,30],
    [23,19,18,29,10,38,3,42],[22,23,29,31,37,36,45,37]
  ]);
  // 楓岳
  cuts(131,6,1.05,[
    [1,18,15,12],[12,4,11,23,8,44,6,42],[12,15,2,33],[10,19,15,24],
    [20,10,18,26,15,39,11,46],[18,10,37,3,40,5,36,30,38,39,45,44,47,34],
    [34,11,23,17],[29,16,26,36],[22,22,20,29,30,27,33,21,21,24],
    [19,40,29,35,33,33],[31,31,35,37]
  ]);
  cuts(128,64,1.05,[
    [34,3,15,9,12,26],[10,17,38,11],[29,15,27,25],[3,30,25,25,46,22],
    [24,27,21,41],[6,34,5,45,33,39,36,44,38,29]
  ]);
  // The 元 in the third column has a long, curling terminal stroke.
  cuts(64,5,1.16,[
    [7,10,12,12,27,8,35,4],[0,23,20,17,39,14,42,16,37,18],
    [18,19,20,22,13,35,5,42,0,43],
    [33,16,26,22,20,33,20,40,25,44,34,45,42,42,46,34,45,25,41,24,38,28,39,34]
  ]);
  cuts(66,65,1.04,[
    [19,2,15,12,3,26],[12,17,14,22,12,42,10,45,9,39],
    [40,9,41,12,35,19,26,26,17,30],[30,1,25,22,23,31,24,39,29,43,41,42,46,38,44,28]
  ]);
  // 洞天
  cuts(7,6,1.04,[
    [4,8,11,13,7,14],[2,21,8,23],[1,34,4,40,7,31,13,21],
    [17,9,16,29,13,43],[14,10,36,5,45,5,44,18,41,39,37,46,29,40],
    [20,18,36,13],[22,24,20,34,22,37],[21,26,33,22,34,24,30,33,21,34]
  ]);
  cuts(5,64,1.1,[
    [9,12,27,9,39,5],[2,25,19,19,41,14],[24,10,23,22,18,31,9,40,2,43],
    [22,21,30,30,38,34,47,36,42,39,34,37]
  ]);
  // 萬瀑洞
  cuts(7,131,1,[
    [3,10,42,5],[11,3,15,15],[32,2,27,14],[9,17,10,28,29,25,34,14,8,18],[11,23,31,19],
    [21,16,21,37],[6,30,4,45],[6,33,39,27,37,43,30,39],[12,40,28,35],[28,32,31,38]
  ]);
  cuts(58,131,1,[
    [5,7,10,12],[2,19,7,22],[1,36,3,41,10,26],[18,6,17,15,33,13,36,3,17,6],[18,11,33,8],
    [13,21,38,17],[20,16,20,24],[31,14,30,23],[9,28,22,24,40,22],
    [21,26,15,31,8,34],[30,24,39,29,46,30],[23,29,24,46,19,42],
    [16,31,20,34],[19,36,10,42],[36,30,29,36,39,41]
  ]);
  cuts(109,130,1,[
    [4,9,10,14],[1,20,7,23],[1,36,4,40,11,24],[16,10,15,29,13,43],
    [15,10,38,5,43,8,39,40,35,44,28,39],[21,17,35,13],[21,23,21,34,30,31,32,21,21,24]
  ]);
  grain(0,0,255,255,2820);
  // The visible name on the small freestanding marker, 금강문.
  rect(0,187,122,69,'#e3dfd0');
  const sign=(x,y,a,b)=>line(x,y,a,b,3.4,'#8a352e');
  const square=(x,y,w,h)=>{
    sign(x,y,x+w,y);sign(x+w,y,x+w,y+h);sign(x+w,y+h,x,y+h);sign(x,y+h,x,y);
  };
  sign(11,198,33,198);sign(33,197,32,208);sign(8,211,36,211);square(13,216,18,10);
  sign(46,198,60,198);sign(60,197,59,204);sign(59,204,46,212);sign(67,195,67,213);sign(67,203,74,203);
  g.beginPath();g.ellipse(57.7,221,9.7,6.1,0,0,2*Math.PI);g.strokeStyle='#8a352e';g.lineWidth=3.4;g.stroke();
  square(88,197,18,10);sign(82,213,112,213);sign(97,213,97,221);sign(87,217,87,228);sign(86,227,109,227);
  for(let i=0;i<24;i++)rect(19+3.55*i,234+rand(),1+1.4*rand(),1.8+rand()*2,'#575146');
  for(let i=0;i<15;i++)rect(32+3.89*i,242+rand(),1+1.6*rand(),1.2+rand()*2,'#8d7560');
  grain(0,188,120,66,326);
  // The historical board is documented. Its line count is inferred.
  for(let i=0;i<19;i++){
    for(const k of [1,0]){
      const b=171+4*i+.77*k,c=k?'#ffefdb':'#564f47';
      line(170,b,244,b,.84,c);line(b,170,b,244,.84,c);
    }
  }
  for(const a of [3,9,15])for(const b of [3,9,15]){
    g.beginPath();g.arc(171+4*a,171+4*b,1.22,0,2*Math.PI);g.fillStyle='#554b3e';g.fill();
  }
  // Short, discontinuous marks for the other weathered cuts, without names.
  for(let j=0;j<8;j++)for(let i=0;i<4;i++){
    const x=164+i*21+rand()*6,y=126+j*4;
    line(x,y,x+3+rand()*14,y-rand(),.54,'#72624a');
    line(x+4,y-2,x+3,y+1,.52,'#584c3e');
  }
  for(let j=0;j<4;j++)for(let i=0;i<2;i++){
    const x=130+14*i,y=193+j*14;
    for(let q=0;q<7;q++)line(x+rand()*10,y+rand()*9,x+rand()*10,y+rand()*9,.72,'#524c479a');
  }
}

// Cell 9. Pale granite, dry stone, lichen and two kinds of footing.
function paintPakyonRock(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(0,0,256,256,lamps?'#000':'#ece9e3');
  if(lamps)return;
  let state=4605;
  const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  function oval(x,y,w,h,a,c) {
    g.beginPath();g.ellipse(x,y,w,h,a,0,2*Math.PI);
    g.fillStyle=c;g.fill();
  }
  function cut(x,y,u,v,w,c) {
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  for(let i=0;i<244;i++){
    const x=10+140*rnd(),y=10+148*rnd();
    oval(x,y,3+9*rnd(),.49+3.6*rnd(),rnd()-.45,['#cab8a134','#c3aba52b','#ffffff9a','#afa49c26'][i%4]);
  }
  for(let i=0;i<2120;i++){
    const x=160*rnd(),y=167*rnd(),k=rnd();
    oval(x,y,.33+.67*k,.21+.25*k,4*rnd(),['#705e5082','#80736a6e','#64555c61','#ffffffdd','#fffbe8ce','#ffe5bc92'][i%6]);
  }
  for(const [x,y,dx,dy,n] of [[0,59,4.8,-.9,22],[87,44,1.4,4.8,19],
       [115,134,3.3,1,11],[61,0,-1.2,3.4,15],[4,137,4.9,.8,25],[159,58,-2.6,-1.4,16]]){
    let a=x,b=y;
    for(let j=0;j<n;j++){
      const u=a+dx+(rnd()-.5)*4,v=b+dy+(rnd()-.5)*4.3,h=.21+rnd()*.64;
      cut(a,b+1,u,v+1,1,'#fffff8af');
      cut(a,b,u,v,h,j%4?'#69584cc4':'#897e766f');
      if(j%5===1)cut(u,v,u-4*rnd(),v+6*rnd(),.46,'#998978cb');
      a=u;b=v;
    }
  }
  // Different joint widths and offsets in the fieldstone returns.
  fill(162,0,94,101,'#685f55');
  for(let j=0;j<7;j++) {
    for(let x=162-j%3*8;x<256;){
      const w=15.1+rnd()*16,y=j*14.4,u=Math.max(x,162),a=Math.min(x+w,256);
      const c=['#dccdb7','#c1b596','#e6ddc4','#cabfa7','#b9ac97','#d6c8b7'][Math.floor(rnd()*6)];
      if(a-u>2){
        fill(u+.55,y+.8,a-u-1.2,12.9,c);
        fill(u+1,y+.7,a-u-2,1.5,'#ffeed676');
        fill(u+.4,y+12,a-u-1,1.9,'#73665968');
        for(let n=0;n<18;n++)oval(u+1+rnd()*(a-u-2),y+rnd()*10+2,.3+2*rnd(),.3+rnd(),rnd()-.5,n%2?'#87796155':'#fff4d86e');
      }
      x+=w;
    }
  }
  fill(162,101,94,67,'#8f9275');
  for(let i=0;i<284;i++){
    const x=166+87*rnd(),y=105+60*rnd(),r=rnd()*3.4+1;
    oval(x,y,r,r*.79,rnd(),['#586343ce','#90945ace','#c9c0a1dd','#96896abe','#555949d7'][i%5]);
    oval(x-1,y-r*.44,r*.7,.62,.09,'#e7dbb9ae');
  }
  // Worn, polygonal flags at the lower approach and gravel along the ridge.
  fill(0,168,128,88,'#8d826f');
  for(let j=0;j<6;j++)for(let i=-1;i<7;i++){
    const x=i*22+(j%2)*11,y=168+j*15,e=1.8+rnd()*3.9;
    const clamp=x=>Math.max(0,Math.min(x,127));
    g.beginPath();g.moveTo(clamp(x+1),y+e);g.lineTo(clamp(x+e),y+1);
    g.lineTo(clamp(x+20),y+.6);g.lineTo(clamp(x+21.7),y+11);
    g.lineTo(clamp(x+17),y+14.4);g.lineTo(clamp(x+1),y+13.8);g.closePath();
    g.fillStyle=['#d1bfa5','#ded2be','#e4d6c1','#d2c5ae','#cdbda8'][(i+j*2+5)%5];g.fill();
    cut(clamp(x+e),y+1.3,clamp(x+20),y+1.1,.8,'#fff0d998');
  }
  fill(128,168,128,88,'#dfcda8');
  for(let i=0;i<1160;i++){
    const x=256*rnd(),y=169+86*rnd(),k=x<128?.76:1.58;
    oval(x,y,.24+rnd()*k,.19+rnd()*k*.69,rnd()*4,['#77685c7c','#a1917abe','#fff4d2c1','#fff7eca0','#b58b5da4'][i%5]);
  }
}

// Cell 10. Only the narrow white strip at the right moves with the falls.
function paintKomo(g,lamps) {
  g.fillStyle=lamps?'#000':'#d3e6de';g.fillRect(0,0,256,256);
  if(lamps)return;
  let state=3771;
  const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  function dot(x,y,w,h,a,c) {
    g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fillStyle=c;g.fill();
  }
  for(let i=0;i<1237;i++){
    const x=9+139*rnd(),y=1+187*rnd(),b=.15+.79*rnd();
    dot(x,y,.52+6.8*rnd(),b,.18*Math.cos(y*.24),['#75ada15d','#599b9166','#ffffffcf','#bde9dc8f','#ffffed93'][i%5]);
    if(i%5===0)dot(x+1,y+.84,2.5,.23,0,'#ffffffeb');
  }
  g.fillStyle='#988255';g.fillRect(0,188,156,68);
  for(let i=0;i<553;i++){
    const x=5+145*rnd(),y=192+60*rnd(),w=.8+4.2*rnd(),a=.71-rnd();
    dot(x,y,w,w*.67,a,['#c09457','#ecc981','#dbcea6','#b9a586','#b29657','#cfc798'][i%6]);
    dot(x-1,y-.75,w*.5,.39,a,'#fffad692');
  }
  g.fillStyle='#d9ecef';g.fillRect(156,0,100,256);
  for(let i=0;i<383;i++){
    const x=159+94*rnd(),y=3+244*rnd(),h=4+37*rnd(),d=rnd()-.5;
    for(const k of [y-248,y]){
      if(k+h<1)continue;
      g.beginPath();g.moveTo(x,Math.max(0,k));g.lineTo(x+d*3,k+h);
      g.strokeStyle=['#eefbfdf7','#739bac55','#95a9bb68','#fffffcef','#fffef7d3'][i%5];
      g.lineWidth=.6+1.9*rnd();g.stroke();
    }
  }
  for(let i=0;i<500;i++)dot(159+94*rnd(),2+249*rnd(),.32+.8*rnd(),.5+2*rnd(),0,i%5?'#fffdf4d6':'#5698aa78');
}

// Cell 11. Four groups of cursive cuts on the top of Ryong Rock and
// the two different roof palettes. The strokes are a hand interpretation.
function paintPomsa(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(0,0,256,256,lamps?'#000':'#b5a495');
  if(lamps)return;
  const red='#9d442d',blue='#245449',gold='#dfb665',bone='#f6e8c5',dark='#342620';
  const line=(x,y,u,v,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();};
  let state=47007;
  const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  for(let i=0;i<2519;i++){
    const x=129*rnd(),y=172*rnd(),r=.21+.62*rnd();
    dot(x,y,r,['#6c605873','#614d4473','#f7e9e0d5','#fff2d5b8','#ddc6b480'][i%5]);
  }
  function brush(x,y,strokes) {
    for(const [dy,c,k] of [[1.37,'#f5ead4',1.28],[-.18,'#493b31',1],[.35,'#665244',.63]])
      for(const p of strokes)for(let i=2;i<p.length;i+=2){
        const w=k*(.8+1.37*Math.sin(Math.PI*(i-.83)/(p.length-1)));
        const a=x+p[i-2],b=y+p[i-1]+dy;
        line(a,b,x+p[i],y+p[i+1]+dy,w,c);
        dot(a,b,w*.49,c);
      }
  }
  // 飛流直下 and 三千尺.
  brush(96,7,[[2,4,15,1,21,3,19,11,21,16,26,18,25,12],[2,16,19,11,16,16,14,23,18,28,22,28,26,24],
    [5,9,7,16,6,22,1,26],[12,9,10,29],[23,3,18,9,25,11],[22,16,19,21,24,23],
    [2,34,7,39],[1,44,6,48,8,43],[2,57,9,45],[14,31,16,35],[9,40,23,34],[14,37,9,45,19,41,22,44],
    [11,48,10,53,5,59],[16,45,15,55],[21,46,20,53,21,57,27,54],
    [3,71,23,65],[14,62,12,73,8,82,17,78,17,74,7,76,7,87,21,81,14,80,11,87],[0,91,11,88,25,87],
    [1,106,14,101,28,99],[14,102,17,112,16,129,13,134],[17,110,24,115]]);
  brush(65,12,[[7,2,20,1],[9,11,17,8],[3,24,14,20,25,18],[18,35,10,39,5,41,17,39],
    [2,52,8,48,25,45,14,50],[13,39,15,53,13,72,8,80],[6,91,24,86,21,97,9,102],
    [7,92,8,99,6,113,1,123],[13,100,15,108,19,113,27,117]]);
  // 疑是銀河 and 落九天.
  brush(34,8,[[1,4,3,12,10,8,5,9,12,4],[5,13,1,18,10,15],[1,22,11,18,6,19,4,26,1,30],
    [7,22,11,25],[13,4,24,2,17,9,22,13,14,14,26,10,23,16],[20,14,20,22,26,17],[15,18,15,24,11,29],
    [14,22,18,26,26,28],[7,37,8,45,17,41,19,33,10,36,9,40,16,37],[2,52,12,47,21,45],
    [14,47,13,55,22,50,13,56],[9,51,4,62],[6,56,11,59,22,61,26,60],
    [7,67,1,76,8,72,11,74,1,82,7,80,5,90,11,84],[1,85,5,88,10,78],
    [14,69,15,86,21,82],[16,70,24,66,23,74,14,78,21,72],[17,77,19,84,27,88],[24,77,19,81],
    [4,103,8,106],[2,114,6,117,4,126,10,112],[9,104,26,100,18,104,21,114,19,132,14,126],
    [10,112,11,120,16,115,15,110,10,113]]);
  brush(4,9,[[1,8,14,4,25,3],[9,1,11,10],[18,0,16,8],[1,16,4,19],[1,24,5,29,4,36,11,22],
    [18,11,10,18,22,12,19,20,9,29],[13,16,17,22,26,25],[13,28,14,36,21,33,21,26,13,29],
    [2,56,10,51,18,48,17,61,15,69,18,72,27,72,28,64],[9,42,9,55,6,66,1,76],
    [5,92,17,88],[2,105,20,99,25,99],[14,92,12,106,9,115,1,125],[14,107,18,118,28,126]]);
  // Ancient, partially weathered rows of marks. No personal names.
  fill(0,172,132,85,'#b3a598');
  for(let i=0;i<16;i++){
    const x=5+8*i,z=175+rnd()*6;
    const c=i%3?'#987a7342':'#725c5831';
    line(x,z,x-3,z+76,1+rnd()*6,c);
    for(let j=0;j<7;j++) {
      const y=z+j*10.7;
      if(rnd()<.16)continue;
      const k=(i*5+j)%9;
      for(let t=0;t<5+k%5;t++){
        const a=x+6*rnd(),b=y+7.75*rnd(),v=1+rnd()*3.81;
        const q=Math.min(x+7.18,a+(t%3===0?.81:v)),u=b+(t%3===0?v:t%3===1?-.8:2.367);
        line(a,b+.57,q,u+.57,1.08,'#eed8beab');
        line(a,b,q,u,.68+rnd()*.183,t%2?'#544842d7':'#6d5752da');
      }
    }
  }
  for(let i=0;i<1180;i++)dot(130*rnd(),172+82*rnd(),.24+.7*rnd(),i%3?'#fffce262':'#50373274');
  // Pale signboard facing the pool. Read from the right.
  fill(132,0,124,43,dark);fill(135,3,118,37,gold);fill(137,5,114,33,'#ebd7af');
  g.font='bold 30px "Noto Serif CJK KR",Batang,serif';g.fillStyle='#3a251c';g.textAlign='center';g.textBaseline='middle';
  for(const [i,ch]of [...'亭槎泛'].entries())g.fillText(ch,159+i*35,21);
  fill(132,43,124,39,red);
  for(let i=0;i<6;i++) {
    const x=133+i*20;
    fill(x,43,17,39,blue);fill(x+2,44,13,37,'#468573');
    for(const [j,c] of [gold,red,bone,blue,gold].entries())fill(x,47+j*3,17,2.4,c);
    dot(x+8.5,70,5.5,blue);dot(x+8.5,70,3.7,gold);dot(x+8.5,70,2.3,red);
  }
  fill(132,82,124,36,blue);fill(133,86,122,28,'#2a7661');
  for(const s of [-1,1]){
    const x=194+s*41;
    for(const [j,c]of [bone,red,gold,blue].entries())dot(x,100,15-j*2.7,c);
    for(let t=0;t<8;t++){
      const a=Math.PI*t/4;dot(x+10*Math.cos(a),100+10*Math.sin(a),2.4,bone);
      dot(x+10*Math.cos(a),100+10*Math.sin(a),1.3,red);
    }
    for(const [j,c]of [gold,red,bone,blue].entries())fill(193+s*(16+j*2.3),84,2.3,32,c);
  }
  for(let j=0;j<3;j++)fill(180,92+7*j,28,1.5,j%2?bone:'#6ea486');
  fill(132,118,124,32,dark);
  for(let i=0;i<6;i++){
    const x=144+20*i;
    for(const [j,c]of ['#a19680','#453f37','#665f52'].entries())dot(x,128,9-j*2,c);
    for(let k=0;k<5;k++)dot(x+3*Math.cos(k*1.256),128+3*Math.sin(k*1.256),1.1,'#cdc0a3');
    dot(x,143,5.2,bone);dot(x,143,3.5,red);dot(x,143,2.3,blue);
  }
  fill(132,150,124,37,blue);
  for(let j=0;j<3;j++) {
    const x=154+j*40;
    fill(x-18,151,36,35,red);fill(x-16,153,32,31,gold);fill(x-15,154,30,29,'#5a7f6b');
    for(let k=0;k<8;k++){
      const a=k*.7854;dot(x+8*Math.cos(a),168+8*Math.sin(a),4.2,bone);
      dot(x+7*Math.cos(a),168+7*Math.sin(a),3,red);
    }
    dot(x,168,6.4,blue);dot(x,168,3.1,gold);
  }
  fill(132,187,124,37,'#979489');
  for(let j=0;j<6;j++) {
    const x=134+20*j;
    for(const [i,c] of ['#726e66','#9b998e','#cecabd','#efe5cf','#ccc7b8','#a9a599','#807a71'].entries())fill(x+2*i,187,2.25,37,c);
    for(let k=0;k<5;k++)fill(x,187+7*k,20,.93,'#463e3659');
  }
  fill(132,224,124,32,'#c6c1b0');fill(134,225,120,30,'#e0dcce');
  g.font='bold 16px "Noto Serif CJK KR",Batang,serif';g.fillStyle='#392b28';
  g.fillText('대흥산성  북문',194,236);
  for(let j=0;j<3;j++)for(let i=0;i<27;i++)if(i%7!==2)fill(144+3.66*i,246+2*j,2.7,.7,'#827569');
}
