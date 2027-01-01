// Rock, timber and light at the Kwandong viewpoints and the West Sea Barrage.
export function paintHeritage(g,cell,lamps){
  const draw=cell===7?paintKwandong:cell===8?paintSamilpo:cell===13?paintBarrage
    :cell===14?paintPido:null;
  if(!draw)return false;
  draw(g,lamps);
  return true;
}

// Two joined lights on the tower shaft. Five separate six-light windows
// line each broad quay facade. The upper glass has a wider blue sky band.
function paintBarrage(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const sky=(y,h,a,b,c)=>{
    const s=g.createLinearGradient(0,y,0,y+h);
    s.addColorStop(0,a);s.addColorStop(.59,b);s.addColorStop(1,c);return s;
  };
  rect(0,0,256,256,lamps?'#000':'#dedcd2');
  if(lamps) {
    // Dim reflections only. Individual rooms and working lights are not known.
    for(let i=0;i<2;i++)for(let j=0;j<3;j++)
      rect(14+i*46,14+j*54,41,48,j===0?'#262627':'#1a1c1d');
    for(let i=0;i<2;i++)for(let j=0;j<8;j++)rect(121+i*28,7+j*30.7,24,27,'#090f16');
    rect(184,8,66,111,sky(8,111,'#0b1219','#16222a','#090e15'));
    return;
  }

  // Deep double rebates around a window. The outer porcelain trim casts
  // a narrow shadow onto the glazing.
  rect(0,0,114,183,'#d2d1ca');
  rect(5,5,106,174,'#808988');rect(8,7,101,170,'#f3f2ec');
  rect(10,9,97,166,'#717c7d');rect(12,12,93,161,'#d9ddda');
  for(let j=0;j<3;j++)for(let i=0;i<2;i++){
    const x=14+i*46,y=14+j*54;
    const a=j===0?'#536677':j===1?'#334b5a':'#283b48';
    rect(x,y,41,48,'#14232d');
    rect(x+2,y+4,39,44,sky(y,48,'#1b2d3a',a,'#182b34'));
    line(x+7,y+4,x+2,y+38,4,'rgba(183,211,220,.085)');
    line(x+17,y+4,x+11,y+44,1,'rgba(231,251,253,.12)');
    if(i===1&&j===1){
      const glint=sky(y,48,'#d6e9e400','#b5d7df36','#acbdcc20');
      rect(x+8,y+5,27,41,glint);rect(x+12,y+13,2,32,'#eef6e81b');
    }
    rect(x-2,y+48,45,1.5,'#fafaf6');
    rect(x+41,y,1.5,49,'#afb9b9');
  }
  rect(5,177,106,2,'#f9f9ee');
  // The recessed central strip, two panes across and eight bays high.
  rect(116,0,62,256,'#758390');
  for(let j=0;j<8;j++)for(let i=0;i<2;i++){
    const x=121+i*28,y=6+j*30.7;
    rect(x-1,y-1,27,30,'#9aa6aa');
    rect(x,y,25,28,'#162632');
    rect(x+2,y+3,23,25,sky(y,28,'#122431','#294150',j%3?'#203844':'#2b3b4d'));
    line(x+11,y+3,x+6,y+27,2,'rgba(157,196,215,.09)');
    rect(x-1,y+28,26,1,'#c4c7c9');
  }
  // The outer glass cants towards the sky. Two panes per radial bay.
  rect(180,2,76,125,'#233946');
  for(const x of [183,218]){
    rect(x,6,32,117,sky(7,112,'#24455b','#5e7e95','#203746'));
    rect(x,7,32,11,'#1a3444');rect(x,102,32,18,'#263f52');
    for(const y of [48,82]){
      rect(x,y,33,3,'#1e3745');rect(x,y+3,32,1,'#6f8692');
    }
    for(const i of [7,14])line(x+i,17,x+i-6,96,i===7?4:1.6,'rgba(184,219,225,.15)');
    rect(x+32,6,1.6,116,'#9aa8ac');
  }
  rect(180,129,76,57,'#1a3a51');
  for(let i=0;i<3;i++){
    rect(182+i*24,134,22,43,sky(134,43,'#143044','#285375','#163c58'));
    rect(182+i*24,134,1.1,43,'#475e70');
  }
  // A white tiled band and a greyer folded metal cap.
  rect(0,185,114,71,sky(187,65,'#dfe1dd','#f4f3ea','#dadbd6'));
  for(let i=0;i<3;i++){
    rect(3+i*36,187,1,68,'#bfc3bd');rect(4+i*36,187,1,68,'#fcfdf7');
    rect(3+i*36,187,5+i*3,67,sky(187,65,'#b5b6aa4d','#dcdfcf00','#acaeaa30'));
  }
  rect(180,189,76,67,sky(190,61,'#baced0','#91a6a4','#718583'));
  line(206,189,206,255,1.3,'#63807f');
  line(208,189,208,255,1.4,'#c3d5ce');
  line(230,189,230,255,1.3,'#78928e');
}

// Fanlight on three sides of the Pido monument. A mirrored central
// palmette and two curled leaves sit between two straight radial bars.
// Lower samples are staggered masonry and the cornice's veined slabs.
function paintPido(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#dad9d4');
  if(lamps)return;
  const glass=g.createLinearGradient(0,4,0,131);
  glass.addColorStop(0,'#101e22');glass.addColorStop(.6,'#21353a');glass.addColorStop(1,'#142328');
  rect(0,0,256,134,glass);
  g.save();g.translate(128,129);g.lineJoin='round';g.lineCap='round';
  // Draw each curl from short cubic splines. Dark bevels make the relief
  // legible from a low camera on the terrace.
  const scroll=(commands,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();
    for(const p of commands){
      if(p.length===2)g.moveTo(...p);
      else if(p.length===4)g.quadraticCurveTo(...p);
      else g.bezierCurveTo(...p);
    }
    g.stroke();
  };
  const grille=(w,c)=>{
    scroll([[0,-94],[15,-84,25,-81,26,-64],[22,-70,21,-56,21,-50],[24,-68,20,-77,13,-79],[8,-80,6,-85,0,-88],
      [0,-80],[8,-71,2,-66,0,-58],[9,-74,17,-66,18,-60],[13,-66,4,-58,5,-54],[8,-46,18,-47,15,-59],
      [0,-53],[2,-43,8,-37,11,-43],[10,-35,14,-29,18,-33],[23,-38,20,-45,26,-43],
      [0,-36],[12,-30,9,-45,4,-47],[7,-43,1,-43,0,-36],
      [0,-29],[3,-24,10,-21,14,-29],[5,-25,4,-35,12,-31],[19,-31,27,-44,27,-61],
      [1,-33],[2,-22,20,-18,28,-48],[32,-59,27,-71,32,-78],[38,-76,31,-69,34,-60],
      [32,-45],[33,-55,40,-57,38,-69],[49,-67,39,-54,41,-53],[38,-63,44,-65,48,-64]],w,c);
    scroll([[41,-60],[49,-77,59,-63,55,-56],[48,-57,45,-43,40,-37],
      [48,-51],[57,-69,75,-68,82,-49],[85,-45,88,-44,91,-44],[86,-39,86,-30,90,-23],[93,-15,104,-14,103,-10],[96,-2,86,-8,83,-22],
      [50,-44],[60,-61,67,-58,73,-54],[77,-50,79,-47,83,-45],[78,-47,70,-45,69,-36],
      [57,-44],[70,-38,55,-29,60,-22],[73,-28,71,-41,64,-48],[67,-56,56,-49,55,-43],
      [46,-24],[48,-35,55,-39,58,-36],[53,-36,54,-33,56,-28],[56,-24,57,-19,62,-18],
      [80,-44],[80,-32,74,-23,70,-20],[67,-17,66,-25,70,-27],
      [35,-22],[51,-26,43,-9,57,-8],[53,-13,59,-13,64,-12],[76,-10,84,-22,82,-39],
      [42,-17],[48,-8,36,-9,36,-2],
      [69,-15],[75,-14,79,-15,81,-19],[78,-13,79,-7,74,-3]],w,c);
  };
  for(const sign of [-1,1]){
    g.save();g.scale(sign,1);
    for(const [x,y,w,c]of [[1,1.8,4.6,'#111b1d'],[0,0,3.6,'#818a83'],[-.28,-.55,2.1,'#c4c5b6']]){
      g.save();g.translate(x,y);grille(w,c);g.restore();
    }
    g.restore();
  }
  g.restore();
  // Course edges and fine mineral grains. Keep all colour variation
  // deterministic so distant roofs retain the same value as close ones.
  let seed=38;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const grey=(v,a)=>'rgba('+[v,v+1,v+1,a].join(',')+')';
  rect(0,135,175,121,'#acb2b4');
  for(let j=0;j<8;j++)for(let i=0;i<6;i++){
    const x=4+i*33.6-(j%2)*16.8,y=138+j*14;
    const base=215+Math.floor(30*rnd());
    rect(x+.2,y+.2,33.1,13.53,grey(base,1));
    rect(x+.6,y+13.2,33,.7,'#ffffff97');
    rect(x+.4,y+.8,.8,12,'#c7cac7bb');
    for(let k=0;k<35;k++)rect(x+30*rnd(),y+11*rnd(),1+3*rnd(),1+2*rnd(),grey(rnd()<.5?100:252,.055));
  }
  rect(175,135,81,121,'#e2e3df');
  for(let i=0;i<61;i++){
    const x=181+70*rnd(),y=134+117*rnd(),r=5+15*rnd();
    const cloud=g.createRadialGradient(x,y,0,x,y,r);
    cloud.addColorStop(0,grey(i%2?145:252,.28));cloud.addColorStop(1,grey(216,0));
    rect(Math.max(175,x-r),Math.max(135,y-r),2*r,2*r,cloud);
  }
  for(let i=0;i<13;i++){
    const x=177+80*rnd();
    const stain=g.createLinearGradient(x,137,x+3,249);
    stain.addColorStop(0,'#8b8d855d');stain.addColorStop(.2+rnd()*.6,'#a8afa807');
    stain.addColorStop(1,'#99989020');
    rect(x,136,1+rnd()*3.6,119,stain);
  }
  rect(178,135,2,121,'#81857e');rect(180,135,1,121,'#f9f6ed');
  for(let i=0;i<1060;i++){
    const x=rnd()*256,y=136+rnd()*118;
    rect(x,y,.5+rnd(),1.4+rnd()*3,grey(i%2?115:253,.095));
  }
}

// Kwandong stone. Three narrow faces for the basalt joints, one wider
// piece of warm granite and a strip of ground for the two walking surfaces.
function paintKwandong(g,lamps) {
  if(lamps)return;
  g.save();
  g.beginPath();g.rect(0,0,256,256);g.clip();
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(p,w,c)=>{
    g.beginPath();g.moveTo(...p[0]);g.lineWidth=w;g.strokeStyle=c;
    for(const q of p.slice(1))g.lineTo(...q);
    g.stroke();
  };
  let state=641;
  const sample=()=>((state=(state*16807)%2147483647)/2147483647);
  box(0,0,256,256,'#e6e3dc');
  for(const [j,x] of [0,55,111].entries()){
    box(x,0,55,181,['#ebdbcd','#d4d1cc','#e5e2dc'][j]);
    for(let k=0;k<31;k++){
      const u=x+3+sample()*43,v=sample()*113;
      box(u,v,1+sample()*4,9+sample()*52,
        ['#ffffff4c','#4f44382c','#7b695721','#b5957437'][k%4]);
    }
    // Change the apparent strike, offset and width of each cooling crack.
    for(const [i,v] of [14,57,112,143].entries()){
      const skew=.75*sample()-.377,length=i%2?11:8;
      let h=v+sample()*19;
      const split=[[x+2,h]];
      for(let a=1;a<=length;a++){
        h+=skew+(sample()-.5)*2.67;
        split.push([x+2+a*4.66,h]);
        if(a===4&&i===j)h+=2.75;
      }
      line(split.map(([a,b])=>[a,b+1.2]),.963,'#f9f4ecac');
      line(split,.46+.373*sample(),'#3629198c');
      const [u,k]=split[2+i];
      if(i!==j)line([[u,k],[u+2,k+6],[u+1,k+13],[u+4,k+18]],.679,'#372f2779');
    }
    for(let i=0;i<11;i++){
      const u=x+6+41*sample(),k=24+61*sample();
      const p=[[u,k-21],[u-1,k+3],[u+1,k+6],[u-1,k+28],[u+2,k+54]];
      line(p,.591+sample(),i%2?'#633d2346':'#fffaf673');
    }
    for(const u of [x+3,x+47]){
      const k=sample()*37;
      line([[u,5],[u+3,42],[u+2,74+k],[u-1,108+k],[u+2,175]],3.04,'#56453653');
      line([[u+3,2],[u+5,42],[u+4,73+k],[u+3,130],[u+6,176]],1.2,'#fff9eeac');
    }
  }
  for(let i=0;i<1090;i++){
    const grain=['#4f422c42','#e2ad6f45','#333e393b','#ffffff8a'];
    const u=1+sample()*251,v=1+sample()*177;
    box(u,v,.66+sample()*1.88,.61+sample()*(u>168?1.41:2.82),grain[i%4]);
  }
  for(const v of [51,104,169]){
    const u=173+sample()*17;
    line([[u,v],[u+13,v-8],[u+26,v-9],[u+38,v-18],[u+58,v-26]],3.26,'#fffdfa94');
    line([[u,v-2],[u+16,v-11],[u+24,v-11],[u+35,v-18],[u+58,v-27]],.9,'#7972656b');
  }
  box(0,181,256,75,'#ebe5d9');
  for(let i=0;i<401;i++){
    const u=sample()*252,v=183+sample()*70;
    box(u,v,.64+sample()*3.6,.48+sample()*1.8,i%2?'#826f594a':'#fbfaf6b7');
  }
  for(let i=0;i<34;i++){
    const u=sample()*227,v=184+sample()*63;
    line([[u,v],[u+7,v+.9],[u+22,v-1.46]],1.16,'#98876742');
  }
  g.restore();
}

// Two right-to-left names, a painted beam, rafter ends and aged clay tiles.
// Short bars stand in for unreadable lines on the landing marker.
function paintSamilpo(g,lamps) {
  if(lamps)return;
  g.save();
  g.beginPath();g.rect(0,0,256,256);g.clip();
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();};
  g.textAlign='center';g.textBaseline='middle';
  box(0,0,256,256,'#3a3b35');
  for(const [v,title] of [[0,'亭石叢'],[67,'亭仙四']]){
    for(const [n,c] of [[0,'#52352c'],[4,'#c39e69'],[6,'#46615b'],[8,'#1c2828']])
      box(n,v+n,171-2*n,65-2*n,c);
    g.font='700 41px "Noto Serif CJK KR","Batang","Noto Sans CJK KR",serif';
    [...title].forEach((c,i)=>{
      g.fillStyle=v?'#e2e5d7':'#ebcc89';
      g.fillText(c,39.5+46*i,v+32.5);
    });
    for(const u of [13,158])for(const w of [v+13,v+52])dot(u,w,1.31,'#b99466');
  }
  // Do not put invented commemorative text on the white guide stone.
  box(174,0,82,134,'#e6e4db');
  g.font='700 17px "Noto Serif CJK KR","Batang",serif';
  g.fillStyle='#57584d';g.fillText('사선정',215,19);
  box(185,34,60,1,'#888578');
  for(let i=0;i<10;i++){
    for(let j=i%3?0:1;j<(i%4===3?2:4);j++){
      box(185+15*j,41+8*i,9+3*Math.sin(i+j),2.73,'#706f646e');
    }
  }
  const band=(v,h,c)=>box(0,v,256,h,c);
  band(134,46,'#885138');band(138,39,'#dbbc7e');band(140,35,'#255350');
  band(143,29,'#64968a');band(146,23,'#3c6960');
  function bud(x,y,r){
    dot(x,y,1.04*r,'#26453e');dot(x,y,.93*r,'#b5cc99');
    for(let i=0;i<8;i++){
      const a=Math.PI*i/4;
      dot(x+Math.sin(a)*r*.582,y+Math.cos(a)*r*.582,.27*r,i%2?'#bb6242':'#965132');
    }
    dot(x,y,r*.41,'#e8c78a');dot(x,y,r*.233,'#784a2b');
  }
  for(const x of [23,65,127,189,231])bud(x,157.5,x===127?17:11);
  for(const x of [43,86,101,153,168,211]){
    dot(x,157,5,'#aec5a0');dot(x,157,3,'#32645b');
  }
  band(182,31,'#544e41');
  for(let i=0;i<8;i++){
    const x=16+32*i;
    box(x-12,182,24,28,'#938665');bud(x,196,11);
  }
  band(215,41,'#373b3b');
  for(let i=0;i<8;i++){
    const x=i*32;
    box(x+1,216,29,39,i%3?'#7c7b73':'#8b887e');
    box(x+1,216,8,39,'#575b59');box(x+21,216,7,39,'#9b9890');
    for(let j=0;j<3;j++){
      box(x+2,218+j*12+i%3,27,2,'#424340');
      box(x+2,220+j*12+i%3,26,1.55,'#aaa398');
    }
  }
  g.restore();
}
