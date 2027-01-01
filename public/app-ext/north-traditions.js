// Kaesong. The museums, bridge, observatory and paired royal tombs share this palette.
export function paintHeritage(g,cell,lamps){
  const draw=cell===7?paintManwolStone:cell===8?paintKae:cell===9?paintSonjuk:cell===10?paintKaecheom
    :cell===11?paintRoyalScreens:cell===12?paintRoyalStones:cell===13?paintManwolEarth:null;
  if(!draw)return false;
  draw(g,lamps);
  return true;
}

// Kaesong. The eaves, door leaves and tablets share a single non-luminous cell.
function paintKae(g,lamps) {
  if(lamps)return;
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  function dot(x,y,r,c){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  }
  function text(str,x,y,h,c){
    g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';
    g.font='bold '+h+'px "Noto Serif CJK KR",serif';g.fillText(str,x,y);
  }
  const wood='#613427',ink='#332d2c',ivory='#f3e6c4',jade='#326760',red='#90382d';
  rect(0,0,256,256,wood);
  // Outer gate. A pair is made with mirrored UVs.
  for(let j=0;j<6;j++){
    rect(2+12*j,2,11,126,j%2?'#893930':'#963f32');
    for(let i=0;i<4;i++)dot(8+12*j,12+i*34,1.9,ink);
  }
  dot(60,69,8,ink);dot(60,69,6,'#755341');dot(60,73,5,ink);dot(60,73,3,red);
  // Taesong's turquoise grilles and gold, petal-shaped door fields.
  rect(75,2,42,126,red);rect(79,6,34,74,'#192f32');
  for(let j=0;j<8;j++)rect(79+j*4.6,6,1.5,74,'#6c9f96');
  for(let j=0;j<14;j++)rect(79,6+j*5.6,34,1.5,'#6c9f96');
  rect(78,83,36,42,wood);rect(80,85,32,38,'#944338');
  for(let i=0;i<4;i++) {
    const r=14-i*2.8,c=[ivory,'#daa85c','#1e4149','#e5bb6a'][i];
    for(let k=0;k<4;k++)dot(96+Math.cos(k*Math.PI/2)*r*.52,104+Math.sin(k*Math.PI/2)*r*.72,r*.54,c);
  }
  rect(95,100,2,15,jade);
  rect(120,3,40,125,'#532d24');rect(123,7,34,116,'#c5c7b4');
  for(let i=0;i<6;i++)rect(127+i*5,7,1,116,wood);
  for(let i=0;i<16;i++)rect(123,10+7*i,34,1,wood);
  rect(120,90,40,3,wood);
  for(let i=0;i<7;i++)rect(163+5.8*i,3,5,125,i%2?'#9f7050':'#956b51');
  rect(205,0,51,128,'#b69a92');
  for(let i=0;i<3;i++)text('善竹橋'[i],230,28+i*37,36,'#542f2a');
  // Painted bracket bands and the right-to-left tablet on the Sungyang gate.
  rect(0,130,128,33,jade);rect(0,134,128,25,'#1f4c49');rect(0,137,128,19,'#5a8a76');
  for(const x of [16,112]){
    for(const [i,c] of [red,'#dfac59','#224144','#599d8a','#e69243'].entries())dot(x,146,15-i*3,c);
    for(let k=0;k<6;k++)dot(x+7*Math.cos(k*1.047),146+7*Math.sin(k*1.047),2,ivory);
  }
  for(const x of [33,90])for(const [i,c] of [ivory,ink,red].entries())rect(x+2*i,132,2,29,c);
  rect(130,130,126,33,red);rect(134,133,118,27,ivory);
  text('院書陽崧',193,147,26,ink);
  // Mottled rubble in white mortar, tile faces and exposed rafters.
  rect(0,165,128,42,'#e1ded1');
  for(let i=0;i<4;i++)for(let j=0;j<10;j++){
    const x=(j*14+(i%2)*7)%128,y=166+i*10;
    rect(x,y,11,8,['#776c5c','#665e52','#87806c'][(i+j*2)%3]);
    rect(x,y,11,1,'#9d9380');
  }
  rect(130,165,126,36,'#635748');
  for(let i=0;i<6;i++){
    const x=141+20*i;
    dot(x,182,11,'#e8deca');dot(x,180,10,'#505655');dot(x,180,7,'#939189');dot(x,180,5,'#535958');
    dot(x,180,2,'#827f75');dot(x,196,4,ivory);
  }
  for(let i=0;i<8;i++){
    rect(i*16,209,16,47,'#ddd6b9');rect(i*16,209,9,47,jade);rect(i*16,209,2,47,'#25423e');
  }
  rect(129,203,127,53,'#beb9ab');
  text('숭 양 서 원',192,216,19,ink);
  text('성균관 은행나무',192,241,16,ink);
}

// Two independent 256 px cells. Nothing in the stonework emits light.
// Each swatch is painted once when a traditions palette is requested.
function songdoBrush(g,seed) {
  let s=seed;
  const rnd=()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/4294967296);
  const fill=(c,...b)=>{g.fillStyle=c;g.fillRect(...b);};
  function line(c,w,...points){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(...points[0]);
    for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
    g.stroke();
  }
  function stone(x,y,w,h,c,grit,lichens,n,hanging=false) {
    fill(c,x-2,y-2,w+4,h+4);
    for(let j=0;j<n;j++){
      const u=x+rnd()*(w-1),v=y+rnd()*(h-1);
      fill(grit[j%grit.length],u,v,.43+1.44*rnd(),.37+1.12*rnd());
    }
    for(let i=0;i<n/15;i++){
      const u=x+6+(w-12)*rnd(),v=y+5+(h-10)*(hanging&&i%3?rnd()**2:rnd());
      const k=.9+3.5*rnd()**1.51;
      g.strokeStyle=lichens[i%lichens.length];g.lineWidth=.84+.96*rnd();
      g.beginPath();
      for(let j=0;j<14;j++){
        const a=(rnd()-.5)*k*1.87,b=(rnd()-.5)*k*1.5;
        g.moveTo(u+a,v+b);g.lineTo(u+a+.27+rnd()*.68,v+b+.37-rnd()*.98);
      }
      g.stroke();
    }
    if(hanging)for(let i=0;i<28;i++){
      const u=x+3+(w-6)*rnd(),v=y+2+rnd()**2*h*.72;
      line(lichens[i%lichens.length],.48+.45*rnd(),[u,v],[u-1.3,v+3.1],[u+.41,v+6],[u-1.82,v+6+rnd()*(h*.13)]);
    }
  }
  fill('#7e7464',0,0,256,256);
  return {rnd,fill,line,stone};
}

// Cell 9. Bridge masonry, rail shafts and stream, plus the floral beam
// bands and double pivoting screens of the pavilion across the street.
function paintSonjuk(g,lamps) {
  if(lamps)return;
  const {rnd,fill,line,stone}=songdoBrush(g,8369);
  stone(4,4,122,107,'#d4d1c8',
    ['#aca59b','#8e8579','#efeee7','#f4ede2','#b9b9ac','#6a695f'],
    ['#c2beba','#a1a098','#928e7f','#e6e6db','#c5bdb1'],1176);
  stone(132,4,120,107,'#b1a99c',
    ['#c0b5ac','#817766','#ede7d4','#d9d0c0','#aaa291','#665e4e'],
    ['#625e54','#8d8274','#7e7769','#c4c2b8','#d4cfbf'],1024,true);
  // Keep the long water highlights short enough to read in a narrow
  // channel. Darker ripples remain visible below the trees.
  fill('#455f53',2,115,126,76);
  for(let i=0;i<308;i++){
    const a=7+102*rnd(),b=120+65*rnd(),w=2+12*rnd()**2;
    const c=['#486456','#3e594d','#536e5e','#4a6356','#708777','#89998c'][i%13<5?i%6:i%3];
    line(c,.42+rnd()*.98,[a,b],[a+w*.4,b-.67],[a+w,b+1.13]);
  }
  // Polychrome bracket fascia with scalloped beam ends and a lotus.
  fill('#405c52',130,115,124,44);
  for(const s of [-1,1]){
    for(const [i,c]of ['#b48940','#792e28','#294d49','#92a68c','#471e1d'].entries()){
      fill(c,132,135+s*(18-i*1.52),120,1.52);
    }
    for(let j=0;j<9;j++){
      const x=192+s*(13+j*5.55);
      line(['#162f35','#63a193','#dfb345','#b25d36','#d38946','#243746','#89a284','#e0ad4a','#984e35'][j],4.62,
        [x,126],[x+s*3,131],[x+s*2,136],[x+s*4,141],[x,146]);
    }
  }
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    g.fillStyle=j%2?'#c97f44':'#eccb8b';g.beginPath();
    g.ellipse(192+6*Math.cos(a),136+6*Math.sin(a),4.86,2.42,a,0,Math.PI*2);g.fill();
  }
  g.fillStyle='#973f2c';g.beginPath();g.arc(192,136,3.97,0,Math.PI*2);g.fill();

  // Timber panel with inset octagonal apertures.
  fill('#8b392e',130,162,124,46);
  for(const s of [-1,1])for(const [i,c]of ['#431d1b','#b69c67','#315f56'].entries()){
    fill(c,132,184+s*(19-2*i),120,1.79);
  }
  for(let i=0;i<3;i++){
    const x=152+40*i;
    for(const [j,c]of ['#44251f','#bc9e60','#29403d','#1e1e1a'].entries()){
      const w=17-1.9*j,h=12-1.4*j;
      g.fillStyle=c;g.beginPath();
      for(let k=0;k<8;k++)g.lineTo(x+w*Math.cos(Math.PI*(k+.5)/4),184+h*Math.sin(Math.PI*(k+.5)/4));
      g.fill();
    }
  }
  stone(4,195,122,57,'#e6e0d8',
    ['#aba299','#d2ccbc','#eee8d7','#fcf7ef','#cfcfc5','#909081'],
    ['#aea799','#bebbaf','#cbccc0','#f7f5e8'],723);
  fill('#313436',130,209,124,45);
  for(let i=0;i<136;i++){
    const x=135+rnd()*113,y=213+36*rnd();
    line(i%2?'#34383b':'#292d32',.63,[x,y],[x+2,y+2],[x+1.7,y+5.66]);
  }
}

// Cell 10. Two upright granite swatches and a heavily weathered cornice.
// The underside and the buried edges of the plinths retain a warmer tone.
function paintKaecheom(g,lamps) {
  if(lamps)return;
  const {rnd,fill,line,stone}=songdoBrush(g,2985);
  const grit=['#716856','#e2dacc','#fff8e2','#a19786','#8d8a7c','#dfd5bb','#b7b39e'];
  const growth=['#686963','#898578','#bbbbb1','#d5c6ac','#969786','#727368'];
  for(const j of [0,1]){
    const x=4+j*64;
    stone(x,4,58,248,j?'#c4beaa':'#d9d4c4',grit,growth,1469,true);
    // Stronger patches at the head and in the splash zone of each shaft.
    for(let i=0;i<97;i++){
      const u=x+5+48*rnd(),v=i%4?8+rnd()*52:245-rnd()*23;
      for(let k=0;k<8;k++)fill(growth[(i+k)%6],u+rnd()*6-3,v+7*rnd()-3,.7+1.46*rnd(),.51+1.42*rnd());
    }
  }
  stone(132,4,120,59,'#b9b39f',grit,['#515148','#797563','#adad99','#c6bba6','#818075'],1282,true);
  stone(132,69,120,77,'#b5a68d',grit,['#82745d','#746551','#a59173','#cabba4'],1041);
  for(let i=0;i<8;i++){
    const x=136+rnd()*86,y=74+rnd()*61;
    line('#8e7f69',.47,[x,y],[x+5,y+3],[x+7,y+2],[x+12,y+5],[x+16,y+6]);
  }
  stone(132,152,120,100,'#e0dacc',grit,['#948e78','#c4b899','#bcb699','#faf5ec'],1438);
}

// Kaesong. Everything below is drawn directly into a 256 px cell.
// The carved lines use a light edge on the upper left, a shaded lip below.
function royalCutwork(g,seed) {
  const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const ink='#978f85',deep='#655f58',pale='#fffefb',body='#ece9e4';
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function line(pts,w,c,dx=0,dy=0) {
    g.beginPath();
    for(let i=0;i<pts.length;i+=2) {
      if(i)g.lineTo(pts[i]+dx,pts[i+1]+dy);
      else g.moveTo(pts[i]+dx,pts[i+1]+dy);
    }
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  }
  const path=(n,at)=>Array.from({length:n+1},(_,i)=>at(i/n)).flat();
  const ellipse=(x,y,a,b,t=0,q=2*Math.PI)=>path(18,f=>[x+a*Math.cos(t+q*f),y+b*Math.sin(t+q*f)]);
  const curl=(x,y,r,a,dir=1)=>path(24,k=>{
    const t=a+k*dir*7.65,h=r*(1-.857*k);
    return [x+h*Math.cos(t),y+h*Math.sin(t)];
  });
  function mould(p,w=2.1,colour=ink) {
    line(p,w+1.3,colour,.5,.87);
    line(p,w,pale,-.42,-.41);
    if(w>2.9)line(p,w-1,body);
  }
  function relief(p,c=body) {
    line(p,2,ink,.85,1);
    line(p,0,c);
    line(p,.95,pale,-.54,-.6);
  }
  function grain(x,y,w,h,n,colors=['#685a4d37','#7d706637','#fffef188']) {
    for(let i=0;i<n;i++){
      const a=.3+rnd()*1.5,b=.4+rnd()*1.2;
      box(x+(w-a)*rnd(),y+(h-b)*rnd(),a,b,colors[i%colors.length]);
    }
  }
  box(0,0,256,256,'#eeece7');
  return {rnd,box,line,path,ellipse,curl,mould,relief,grain,ink,deep,pale,body};
}

// 11. Cloud scrolls, ritual bell and vajra on the corner stones, trailing
// stems under the screen slab and twelve small court figures in relief.
function paintRoyalScreens(g,lamps) {
  if(lamps)return;
  const {rnd,box,line,path,ellipse,curl,mould,relief,grain,ink,deep,pale,body}=royalCutwork(g,23128);
  box(2,2,252,252,'#d0c8b9');
  function cloud(x,y,r,dir) {
    for(const [a,b] of [[-.64,.21],[.07,-.53],[.7,.26],[0,.52]]){
      const u=x+a*r*dir,v=y+b*r;
      relief(ellipse(u,v,.71*r,.59*r));
    }
    mould(curl(x-.42*dir*r,y-.21*r,r*.74,1.1,dir),2.5);
    mould(curl(x+.46*dir*r,y+.23*r,r*.67,-1.7,-dir),2.4);
  }
  for(const [x,y,r,d]of [[86,20,11,1],[108,53,10,-1],[89,64,13,1],[58,56,12,-1],
    [20,62,11,1],[44,34,13,1],[64,18,10,-1],[80,40,14,1],[100,32,11,-1],[28,43,8,1]])cloud(x,y,r,d);
  for(let i=0;i<4;i++){
    const wave=path(15,t=>[10+25*t+2.1*i,8+31*t+2.05*i+6*Math.sin(6.2*t)]);
    mould(wave,2.3);
    mould(path(16,t=>[28+10*t-4*i+3*Math.sin(5*t),34+20*t-1.24*i]),2.2);
  }
  for(const [l,r]of [[4,124],[129,171],[176,218]]){
    line([l,85,l,4,r,4],2,ink);
    line([l+2,84,r,84,r,6],1.8,pale);
  }
  // The upper flames spring from a spiral boss. The two pendants differ.
  for(const [j,x]of [150,197].entries()){
    for(const d of [-1,1]){
      const side=a=>a.map((v,i)=>i%2?v:x+d*v);
      mould(side([0,37,8,31,6,21,10,17,7,11,15,18,14,28,10,31]),2.4);
      mould(side([3,32,1,23,4,17,0,9]),1.8);
      mould(side([7,34,13,30,15,39,12,45,15,48]),1.7);
      mould(curl(x+12*d,40,3.5,1.1,d),1.3);
      if(j){
        mould(side([6,50,11,54,14,62,9,70,6,67,4,74,0,78]),2.5);
        mould(side([1,54,6,58,4,64,0,71]),2.1);
      }
    }
    if(!j){
      relief([x-10,47,x+10,47,x+16,68,x+11,72,x,74,x-11,72,x-16,68]);
      for(const w of [-1,1])for(const off of [3,5])line([x+w*off,51,x+w*(off+1.5),68],1.24,ink);
      for(const h of [48,67])mould([x-13,h,x-7,h+3,x,h+4,x+7,h+3,x+13,h],1.66);
      for(const a of [-10,0,10])mould(curl(x+a,59,3.6,1.4),1.4);
    }
    relief(ellipse(x,37,9,11));
    mould(curl(x,37,8,2,1),2.7,deep);
    mould([x-9,46,x-5,48,x,49,x+5,48,x+9,46],1.95);
  }
// Two textures share the narrow strip beside the ritual carvings.
  box(221,3,33,47,'#dfded4');
  for(let i=0;i<168;i++){
    const x=224+26*rnd(),y=7+39*rnd();
    line([x-1.4,y+.49,x,y-1.11,x+1.37,y],.9+rnd()*1.43,
      ['#625f5d81','#46534277','#fbfff6b5','#f5f5ddbb'][i%4]);
  }
  box(221,50,33,37,'#f3f2ed');
  for(let i=0;i<156;i++){
    const x=224+26*rnd(),y=53+30*rnd();
    line([x-1.1,y+.8,x+.1,y-1.17],.87+rnd()*1.46,
      ['#575c6030','#6a523d2a','#fcffefa1','#fdfdfbde'][i%4]);
  }
  line([4,90,252,90],2,ink);
  line([4,117,252,117],2,pale);
  for(let j=0;j<9;j++){
    const x=17+27.66*j;
    mould(curl(x,103,8.6,1.26,j%2?-1:1),2.88);
    mould([x-12,98,x-8,94,x+1,96,x+10,107,x+13.8,108],2.02);
    mould([x-14,108,x-11,111,x-3,113,x+7,111,x+11,106],1.89);
  }
  for(let i=0;i<12;i++){
    const x=25+41*(i%6),y=122+66*Math.floor(i/6);
    const rel=p=>p.map((v,i)=>i%2?y+v:x+v);
    const tilt=(i%3-1)*1.4;
    for(const s of [-1,1]){
      const d=s*tilt;
      const side=p=>rel(p.map((v,i)=>i%2?v:s*v));
      mould(curl(x+12*s,y+25,5.1,1.51,s),1.9);
      mould(curl(x+14*s,y+43,4.3,-.77,-s),1.9);
      mould(curl(x+6*s,y+57.6,4.1,1.45,-s),1.95);
      // Folded robes, cuffs, a narrow tablet and the hem above the clouds.
      relief(side([0,16,8,17,12,23,14,34+d,13,45+d,15,53,6,51+d,0,54]));
      line(side([2,22,3,37,6,50]),1.1,deep);
      line(side([5,24,7,34+d,11,50]),1.2,ink);
      line(side([9,25,11.1,39,12,45+d]),1,pale);
      relief(side([7,19,12,24,13,31+d,8,32+d,2,28+d,1,24,8,25+d]));
      line(side([8,25+d,8.8,31+d]),1.4,ink);
      mould(side([6,18,1,24]),1.1);
    }
    box(x-1.2,y+18.5,2.4,9,'#a49380');
    box(x-1.2,y+18.5,1,9,pale);
// The animal attributes belong to the headdress of a robed figure.
    // The surviving reliefs vary in legibility. These emblems are studies.
    const h=x+tilt;
    const shape=(s,p)=>p.map((v,j)=>j%2?y+v:h+s*v);
    relief([h-5,y+8,h+5,y+8,h+4.7,y+14,h+2.1,y+17,h-2.1,y+17,h-4.7,y+14]);
    for(const s of [-1,1]){
      line(shape(s,[.72,11.9,3.45,11.1]),1.1,deep);
      line(shape(s,[1.2,15.4,.2,15.45]),.82,ink);
      if(i===0||i===8){
        relief(ellipse(h+(i?7:5.7)*s,y+(i?6.2:3.8),i?2.3:2.8,2.67));
      }else if(i===1){
        relief(shape(s,[4,8,9,4,11,1.7,11,6.4,8,9,4,9]));
      }else if(i===2){
        relief(ellipse(h+5.6*s,y+4.5,2.43,2.1));
      }else if(i===3){
        relief(shape(s,[1.2,7,2.4,3,5,.7,5.9,2,5.3,6,3,8]));
      }else if(i===4){
        mould(shape(s,[4,7,7,4,6,1.83]),1.92);
        mould(shape(s,[7,4,10,2]),1.7);
      }else if(i===5){
        mould(shape(s,[4,8,5.1,4.5,3.6,2,0,1.1]),1.49);
      }else if(i===6){
        relief(shape(s,[1,6,4,1,6,6,7.8,9,3,8]));
      }else if(i===7){
        mould(curl(h+6.7*s,y+5.8,4.84,2,-s),1.77,deep);
      }else if(i===9){
        relief(shape(s,[0,7,2,.65,4,3,6,2,6,7,3,8]));
      }else if(i===10){
        relief(shape(s,[3,4,9,2,8,8,5.6,9,4,7]));
      }else{
        relief(shape(s,[2,6,7,2.3,8,4,6,9]));
      }
    }
    const w=i===5?3.8:i===8?4.7:5.73;
    relief([h-w,y+4.6,h-1.39,y+3.1,h+2.1,y+3.25,h+w,y+5,h+w-.66,y+8.5,h,y+10,h-w+.55,y+8.5]);
    for(const s of [-1,1]){
      line(shape(s,[1.09,6.18,3.85,5.46]),1.02,deep);
      if(i===2)line(shape(s,[3.9,7,5.8,6.73]),1.03,deep);
      if(i===4)mould(curl(h+6*s,y+8,3.78,2.2,s),1.4);
    }
    if(i===9||i===0)relief(shape(1,[-2.15,7,1.7,7,0,10.35]));
    else{
      const a=i===11?3.45:i===1?2.94:2.19;
      relief(ellipse(h,y+8,a,i===6?2.2:1.37));
      if(i===11||i===1)for(const s of [-1,1])box(h+1.37*s-.45,y+7.3,1.01,1.3,deep);
    }
  }
  grain(2,2,252,252,1400);
}
// 12. Double lotus band, old coping and ashlar blocks, lamp rosette,
// ring handle, rail-end scroll, stud, opening grille and paving.
function paintRoyalStones(g,lamps) {
  if(lamps)return;
  const {rnd,box,line,path,ellipse,curl,mould,relief,grain,ink,deep,pale,body}=royalCutwork(g,87359);
  box(2,2,252,31,'#c7bbae');
  for(let i=0;i<8;i++){
    const x=19.5+31*i;
    relief([x-14,5,x+14,5,x+13,16,x+11,24,x+7,27,x,29,x-7,27,x-11,24,x-13,16]);
    for(const s of [-1,1]){
      mould([x+s*1,7,x+s*8,9,x+s*12,14,x+s*10,22,x+s*5,26,x,27],1.35);
      mould(curl(x+s*4.4,17.4,5.1,-.95,s),2.2);
    }
    line([x-3,9,x,7,x+3,9,x,12,x-3,9],1.25,ink);
  }
  // Streaking follows the top and the two damp joints of each block.
  for(const [a,b,t]of [[34,57,1],[60,109,0],[196,252,0]]){
    box(1,a-1,254,b-a+2,t?'#d4d2ce':'#f7f5ee');
    box(3,a,2,b-a,t?'#807d76':'#aa9f92');
    box(5,a,2,b-a,pale);
    box(2,a,252,1.4,pale);
    box(2,b-2,252,2,t?'#827e74':'#c6b9ab');
    if(a!==196){
      for(let i=0;i<37;i++){
        const x=i<7?6+rnd()*12:5+rnd()*240;
        const z=(b-a)*(.04+rnd()**3*.78);
        line([x,a+1,x+.75,a+z*.4,x+rnd()*3,a+1+z],2+rnd()*3,t?'#574a433c':'#8575651e');
      }
      for(let i=0;i<(t?94:53);i++){
        const x=6+241*rnd(),y=a+4+rnd()*(b-a-8);
        line(ellipse(x,y,.76+rnd()*2.56,.52+rnd()*1.9),0,
          i%3===0?'#5c69584a':t?'#fffbea93':'#8d816e22');
      }
    }else{
      for(let i=0;i<62;i++){
        const x=16+rnd()*213,y=a+4+rnd()*42;
        line([x-9,y,x,y-.7,x+15,y+.34],2.4,'#64594816');
      }
    }
    grain(3,a+1,250,b-a-2,(b-a)*11);
  }
  // Three small flowers at the heart of a wave of radial stamens.
  // Give the cartouche below a separate four-pixel gutter.
  const fitRose=p=>p.map((v,i)=>i%2?114+(v-114)*.704:v);
  const petals=(p,w)=>mould(fitRose(p),w);
  const cx=47,cy=153;
  petals([5,184,5,148,9,135,17,125,29,121,33,115,61,115,65,121,77,125,85,135,89,148,89,184],1.4);
  for(let j=0;j<45;j++){
    const a=j/45*5.53+1.93,base=8+5*Math.sin(a);
    petals(path(9,t=>{
      const h=a+.036*Math.sin(t*11),r=base+(1-.25*Math.sin(a))*t*23;
      return [cx+r*Math.cos(h),cy+.97*r*Math.sin(h)];
    }),1.18);
  }
  for(const [x,y]of [[cx,cy],[cx-7,cy+11],[cx+7,cy+11]]){
    relief(fitRose(ellipse(x,y,7.1,7.1)));
    petals(curl(x,y,5.1,2.4),1.84);
  }
  // Lion mask and its hanging ring, on the stone altar supports.
  const x=121;
  relief(ellipse(x,132,20,14));
  for(const d of [-1,1]){
    const side=a=>a.map((v,i)=>i%2?v:x+d*v);
    for(let i=0;i<4;i++)mould(curl(x+(15+i*1.39)*d,122+6.8*i,4.7,1.44,d),2.28);
    mould(side([1,128,8,122,13,122,16,126]),2.72,deep);
    relief(ellipse(x+8.3*d,130,5,3.37));
    line(ellipse(x+7.2*d,131,1.45,1.6),0,deep);
    mould(curl(x+d*10,138,5.78,3.21,d),2.43);
    mould(side([2,138,9,141,8,145]),1.75);
  }
  mould(ellipse(x,152,12.6,11.2),3.38,deep);
  relief(ellipse(x,135,5.9,4));
  line([x-3.2,135,x,136,x+3.2,135],1.63,deep);
  // Double scroll on the projecting ends of the octagonal rail.
  mould([154,149,154,124,161,118,172,115,185,118,192,124,192,149],2.25);
  for(const s of [-1,1]){
    mould(curl(173+s*8.8,136,8.1,3.05,s),3.09);
    mould([173,126,173+s*6.2,121,173+s*13.5,126],1.85);
  }
  mould([171,142,173,126,175,142],1.92);
  for(const a of [0,1,2,3,4,5,6,7]){
    const t=a*Math.PI/4;
    const pt=(r,d)=>[225+r*Math.cos(t)-d*Math.sin(t),138+r*Math.sin(t)+d*Math.cos(t)];
    relief([...pt(4,0),...pt(13,4.3),...pt(21,0),...pt(13,-4.3)]);
  }
  mould(ellipse(225,138,22,22),1.92);
  mould(curl(225,138,7.2,-.1),2.3);
  box(154,158,40,12,'#40413e');
  for(let i=0;i<6;i++)box(155+i*7,158,2,12,'#c8c9ab');
  for(let i=0;i<3;i++)box(154,158+i*5,40,1.7,'#b1baa1');
  // A small diamond-pattern lattice for the modern shrine doors.
  box(202,165,49,27,'#f9f9ed');
  for(let i=0;i<2;i++)for(let j=0;j<4;j++){
    const x=208+j*12,y=172+i*12;
    line([x-6,y,x,y-6,x+6,y,x,y+6,x-6,y],2.6,'#547364');
    box(x-1,y-1,2,2,'#98a38c');
  }
  grain(4,113,244,78,426);
  // Header of the lower court marker. Its smaller text is below this
  // model's legibility limit, so no conjectural inscription is supplied.
  box(2,170,149,24,pale);
  function letter(x,p) {
    line(p.map((n,j)=>j%2?171+n:x+n),1.79,'#46443d');
  }
  const circle=(x,y,a,b)=>line(ellipse(x,171+y,a,b),1.79,'#46443d');
  letter(21,[1,1,18,1,18,7]);
  letter(21,[10,5,10,10]);
  letter(21,[0,10,20,10]);
  circle(31,16.3,6,3.65);
  letter(48,[1,1,11,1,11,10,1,10,1,1]);
  letter(48,[17,0,17,14]);
  letter(48,[4,13,4,19,19,19]);
  circle(81,4.4,4.2,3.6);
  letter(75,[6,8,6,11]);
  letter(75,[0,11,13,11]);
  letter(75,[16,0,16,13]);
  letter(75,[16,6,20,6]);
  circle(85,17,5.6,3.1);
  letter(102,[3,1,18,1,18,4.3,3,4.3,3,8,18,8]);
  letter(102,[1,11,20,11]);
  circle(112,16.88,5.8,3.1);
}

// Kaesong palace stone and ground, cell 7 and cell 13. The swatches
// have matching pale margins so neighbouring faces can use opposite UVs.
function manwolSurface(g,seed) {
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function sample(x,y,w,h,base,coarse,fine,streaks=0) {
    g.save();
    g.beginPath();
    g.rect(x,y,w,h);
    g.clip();
    g.fillStyle=base;
    g.fillRect(x,y,w,h);
    for(let i=0;i<54;i++){
      const a=x+w*random(),b=y+h*random(),r=3+15*random();
      g.fillStyle=coarse[i%coarse.length];
      g.beginPath();
      for(let n=0;n<6;n++){
        const t=n*Math.PI/3,s=r*(.8+.43*random());
        g.lineTo(a+Math.cos(t)*s,b+Math.sin(t)*s*.69);
      }
      g.fill();
    }
    for(let n=0;n<485;n++){
      const a=x+w*random(),b=y+h*random(),r=.55+2.24*random()**3;
      g.fillStyle=fine[n%fine.length];
      g.fillRect(a,b,r,(.43+random())*r);
      if(n%5===0)g.fillRect(a+r+.59,b-.17,.63+r*.54,.83+r*.16);
    }
    for(let i=0;i<streaks;i++){
      const a=x+w*random(),b=y+h*random(),dx=1+random()*6;
      g.strokeStyle=fine[(i*7)%fine.length];
      g.lineWidth=.42+random()*.56;
      g.beginPath();
      g.moveTo(a,b);
      g.lineTo(a+dx,b-.6*random());
      g.stroke();
    }
    g.restore();
  }
  function patch(x,y,color,rgba,maxStart=.94) {
    for(let i=0;i<21;i++){
      const a=x+5+112*random(),b=y+5+112*maxStart*random();
      g.fillStyle=i%3?color:rgba;
      for(let j=0;j<7;j++)g.fillRect(a+(random()-.5)*6,b+(random()-.5)*4,.84+2*random(),1+2.31*random());
    }
  }
  return {random,sample,patch};
}

function paintManwolStone(g,lamps) {
  if(lamps)return;
  const {random,sample,patch}=manwolSurface(g,381194);
  const cloud=['#877e6c14','#ffffff22','#544d4210','#c5c8bb1a'];
  const grain=['#4b504630','#53544927','#c5beac67','#ffffffb0','#8b776e38'];
  sample(0,0,128,128,'#eeede9',cloud,grain,49);
  sample(128,0,128,128,'#e0ddd4',cloud,grain,116);
  sample(0,128,128,128,'#e8e8db',cloud,grain,24);
  sample(128,128,128,128,'#e6e4da',cloud,grain,139);
  patch(0,0,'#73765929','#504b4326');
  patch(128,0,'#88875038','#55544526');
  patch(0,128,'#71754742','#6c65553e');
  patch(128,128,'#73734a1c','#5b67552b');
  // Split grain crossing the coarse foundation stones.
  for(const [x,y,n] of [[128,0,3],[0,128,4]]){
    for(let i=0;i<n;i++){
      let u=x+14+92*random(),v=y+6+71*random();
      g.lineWidth=.78+random();
      g.strokeStyle='#4e4a3d48';
      g.beginPath();
      g.moveTo(u,v);
      for(let j=0;j<5;j++){
        u=Math.min(x+124,Math.max(x+4,u+(random()-.44)*13));
        v+=3+4.51*random();
        g.lineTo(u,v);
      }
      g.stroke();
    }
  }
  // Polished footfalls interrupt the fine tool marks on the stairs.
  for(let j=0;j<61;j++){
    const u=130+124*random();
    g.fillStyle=j%3?'#49493d21':'#ffffff67';
    g.fillRect(u,237+14*random(),.81,1+6.2*random());
  }
}

function paintManwolEarth(g,lamps) {
  if(lamps)return;
  const {random,sample,patch}=manwolSurface(g,907023);
  const soil=['#d2c6a72c','#706b5014','#fcfae139','#5b4d4013'];
  const gravel=['#55493841','#9c82642f','#faf7df52','#39392d33','#d9c49e54'];
  sample(0,0,128,128,'#edebdf',soil,gravel,12);
  sample(128,0,128,128,'#e9e5db',soil,gravel,39);
  sample(0,128,128,128,'#e5e0d1',soil,gravel,74);
  sample(128,128,128,128,'#cec8b7',soil,gravel);
  patch(0,0,'#706b5433','#87775139');
  patch(128,0,'#6867472d','#baa78949');
  // Dry grass and the thin raked lines of exposed fill.
  for(let i=0;i<280;i++){
    const u=4+116*random(),v=6+111*random();
    g.strokeStyle=i%2?'#b4ad684f':'#53613642';
    g.lineWidth=.78;
    g.beginPath();
    g.moveTo(u,v);
    g.lineTo(u-1.6+3*random(),v+1.5+3.27*random());
    g.stroke();
    if(i%4)continue;
    g.fillStyle=i%3?'#544f4030':'#ffffe661';
    g.fillRect(5+98*random(),131+119*random(),4+14*random(),.83);
  }
  // Recessed courses for the tall backs of the excavated ledges.
  for(let j=0;j<4;j++){
    let u=128;
    for(let i=0;i<4;i++){
      const v=i===3?256:128+32*(i+1)+(j%2?9:-7)+5*(random()-.5);
      const y=128+j*32;
      g.fillStyle=['#f5f3eead','#fffbeaa4','#f9f8f1c6'][(i+j)%3];
      g.fillRect(u+.71,y+1.12,v-u-1.36,29.95);
      g.fillStyle='#ffffff7d';
      g.fillRect(u+1,y+1,v-u-2,1.54);
      g.fillStyle='#4641353d';
      g.fillRect(u+.83,y+30.16,v-u-.82,1.01);
      for(let k=0;k<44;k++){
        g.fillStyle=k%2?'#4a423823':'#fffdfda1';
        g.fillRect(u+1.23+(v-u-3)*random(),y+2+27*random(),.76+random(),.62+random());
      }
      u=v;
    }
  }
}
