// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintValleyStone:cell===8?paintValleyEdge:cell===9?paintValleyGate
    :cell===10?paintKwanbuk:cell===11?paintKwanbukEdge:cell===12?paintKwanbukGate
    :cell===13?paintPeaks:cell===14?paintPeaksEdge:cell===15?paintPeaksGate:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Surface studies from the pagoda, river rampart and exposed mountain pass.
// The top left is hewn rock, the narrow upper panel its weathered arris.
// Below are the walking surface and an irregular course for distant walls.
function valleyMasonry(g, kind) {
  let seed=[994703,130759,572311][kind];
  const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const shape=(points,c)=>{
    g.fillStyle=c;g.beginPath();g.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    g.fill();
  };
  const chips=(x,y,w,h,n,d)=>{
    for(let i=0;i<n;i++){
      const a=x+rnd()*w,b=y+rnd()*h,t=.36+rnd()*d,r=.35+rnd()*d*.69;
      box(a,b,t,r,i%3===0?'#ffffff9c':i%3===1?'#4a3c3646':'#a7998475');
    }
  };
  const shale=kind===1, cliff=kind===2;
  box(0,0,256,256,['#deddd5','#dbd2c3','#e9e3da'][kind]);
  for(let j=0;j<156;j++){
    const x=13+128*rnd(),y=12+134*rnd(),a=1+10*rnd(),b=1+(shale?2:5)*rnd();
    shape([x-a,y,x-.48*a,y-b,x+.46*a,y-.7*b,x+a,y-.2*b,x-.37*a,y+b],
      j%4===0?'#54493229':j%4===1?'#fdfdf970':shale?'#ad562e30':'#8479611f');
    if(j%3)line(x-a,y-.2*b,x+a*.5,y-.8*b,.3+rnd(),'#70574132');
  }
  const cracks=cliff?17:shale?9:6;
  for(let i=0;i<cracks;i++){
    let x=16+rnd()*127,y=13+114*rnd();
    const a=shale?4:1+rnd(),b=cliff?-3+rnd()*6:.26;
    for(let j=0;j<(cliff?11:5);j++){
      const u=Math.max(4,Math.min(154,x+a+rnd()*2.14-2));
      const v=Math.max(5,Math.min(154,y+b+3.81*rnd()-1.9));
      line(x,y,u,v,.48+rnd(),cliff?'#593e338f':'#59483a65');
      line(x,y+1,u,v+1,.74,'#fffaf692');x=u;y=v;
    }
  }
  chips(1,2,155,154,1340,cliff?1.79:1.32);

  // Rust and streaks collect beneath the drip edges. No painted ornament.
  box(159,0,97,158,shale?'#d5c6b6':'#dcdace');
  for(let i=0;i<66;i++){
    const w=.68+3.95*rnd(),x=161+rnd()*85,h=5+76*rnd();
    shape([x,2,x+w,2,x+w*1.13,h*.67,x+w*.62,h,x-w*.1,h*.82],
      i%3===0?'#65533a3c':i%3===1?'#ac63331d':'#faf4df39');
    if(i%2)line(x,152,x+w,152-h*.46,w*.55,'#69644237');
  }
  chips(160,0,92,152,646,1.15);

  box(0,158,158,98,cliff?'#dbcebc':'#e0dcd1');
  for(let i=0;i<166;i++){
    const x=4+rnd()*148,y=162+88*rnd(),u=.53+rnd()*3.42,v=.55+rnd()*1.71;
    shape([x-u,y,x-.4*u,y-v,x+.92*u,y-v*.6,x+u,y+.44*v,x,y+v*1.1],i%3?'#56402e50':'#5f543646');
    line(x-u*.7,y-v,x+u*.78,y-v*1.29,.46+rnd(),i%3?'#fffbefb2':'#ede3cebf');
  }
  chips(2,159,151,93,652,1.84);

  box(158,158,98,98,shale?'#695b50':'#857364');
  const cols=shale?5:4,rows=shale?9:6;
  const chalk=['#d7c7ab','#e5ded3','#c6c2b3','#cdbba7','#dfccbd','#d1c4b4'];
  for(let j=0;j<rows;j++){
    const h=96/rows,y=159+j*h;
    let x=159;
    for(let i=0;i<=cols;i++){
      const u=i===cols?253:159+(i+(j%2?.32:.72)+.16*rnd())*94/cols;
      const a=Math.min(1.56,(u-x)*.18),b=.43+rnd()*.63;
      shape([x,y+b+a,x+a,y+b,u-1,y+.4,u-.34,y+h-1,u-a,y+h-.23,x+.28,y+h-.9],chalk[Math.floor(6*rnd())]);
      line(x+a,y+1.1,u-a,y+.74,1.17,'#fff8ed78');
      x=u;
    }
  }
  chips(159,159,93,94,528,1.78);
}

function paintValleyStone(g,lamps) {
  if(!lamps)valleyMasonry(g,0);
}

function paintValleyEdge(g,lamps) {
  if(!lamps)valleyMasonry(g,1);
}

function paintValleyGate(g,lamps) {
  if(!lamps)valleyMasonry(g,2);
}

// Kyongsong. Two different sets of latticed leaves and a faded beam.
// The historic courts have no documented night lighting.
function paintKwanbuk(g,lamps) {
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(c,w,...p)=>{
    g.beginPath();
    for(let j=0;j<p.length;j+=2)j?g.lineTo(p[j],p[j+1]):g.moveTo(p[j],p[j+1]);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();};
  let seed=11915;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  rect(0,0,256,256,'#504334');
  // Olive green in the main hall and deep brown at the side shrine.
  for(let bay=0;bay<2;bay++){
    const u=4+96*bay;
    const a=bay?'#674637':'#6c7452',b=bay?'#422c22':'#424a37',hi=bay?'#ab7859':'#a3a07a';
    rect(u-1,3,95,185,b);rect(u+2,6,89,178,hi);rect(u+3,8,87,175,b);
    for(let i=0;i<2;i++){
      const x=u+5+i*42;
      rect(x,9,40,173,a);
      rect(x+2,10,36,169,b);
      rect(x+3,11,34,167,a);
      for(const [y,h]of [[14,37],[56,47],[108,31]]){
        rect(x+4,y,32,h,'#251f1a');
        rect(x+6,y+2,29,h-4,bay?'#514738':'#706951');
        for(let k=0;k<9;k++){
          const q=x+6+k*3.43;
          rect(q,y+1,1.31,h-2,b);
          rect(q+1.3,y+1,.72,h-2,hi);
        }
        const n=y===56?6:4;
        for(let k=1;k<n;k++){
          rect(x+4,y+k*h/n,31,1.74,b);
          rect(x+5,y+.3+k*h/n,30,.62,hi);
        }
      }
      rect(x+5,144,30,30,b);rect(x+7,146,27,26,hi);rect(x+8,147,25,24,a);
      for(let k=0;k<9;k++)rect(x+8+rand()*22,149+rand()*7,.7+rand(),rand()*14+2,'#2017092a');
      for(const y of [52,104,140,175])rect(x+3,y,35,.91,hi);
      for(const y of [28,86,152]) {
        rect(x+(i?27:.6),y,12,3.5,'#453832');
        dot(x+(i?28:11),y+1.8,1,'#a59776');
      }
      const p=x+(i?2:38);
      dot(p,95,2.7,'#46322a');dot(p,96,1.28,'#ba9e6d');
      for(let k=0;k<87;k++)rect(x+rand()*37,13+rand()*162,.64+rand()*1.32,1+rand()*4,k%2?'#e7dbb42e':'#31291926');
    }
  }
  // Lime plaster and fine flaking around the edges of the posts.
  rect(196,2,58,186,'#eee5cf');
  for(let i=0;i<382;i++){
    const x=198+51*rand(),y=3+179*rand();
    rect(x,y,.57+rand()*3.2,.38+rand()*2.9,i%2?'#ddd0b49a':'#fffcf7a8');
  }
  for(const x of [198,248])for(let k=0;k<31;k++)rect(x,7+144*rand(),1.19+rand(),3+rand()*26,'#73503418');
  // Only the large vertical place name on the path marker is readable.
  g.save();
  g.textAlign='center';g.textBaseline='middle';g.font='bold 30px serif';
  for(const [i,c]of [...'경성향교'].entries()){
    g.fillStyle='#ede3d0';g.fillText(c,234,34+39*i);
    g.fillStyle='#7c4338';g.fillText(c,233,33+39*i);
  }
  g.restore();
  // Three fading blue and ochre wave courses over the red connector.
  rect(0,190,256,64,'#6f4836');
  for(const [y,h,c]of [[193,4,'#b28354'],[199,2,'#f3d397'],[204,27,'#497269'],[233,3,'#ddba88'],[237,8,'#814030'],[246,4,'#bf956a']])rect(1,y,254,h,c);
  for(let i=0;i<9;i++){
    const x=18+27.42*i;
    line('#baa06b',2.51,x-13.71,218,x-5,210,x+5,210,x+13.71,218,x+5,226,x-5,226,x-13.71,218);
    line('#d9d3b0',1.15,x-8,217,x,213,x+8,217,x,222,x-8,217);
    dot(x,218,4.6,'#883d2f');dot(x,218,1.8,'#dbb275');
    if(i<8)dot(x+13.71,240,1.7,'#d8a569');
  }
  for(let i=0;i<164;i++)rect(5+rand()*236,196+rand()*52,1.1+rand()*11,.53+rand()*2,'#ccae8657');
}

// Hoemun-ri. Hand-painted fracture lines, pitted basalt, earth and river gravel.
function paintKwanbukEdge(g,lamps) {
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(c,w,p)=>{
    g.beginPath();
    for(const [i,[x,y]] of p.entries())i?g.lineTo(x,y):g.moveTo(x,y);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const poly=(c,p)=>{
    g.beginPath();
    for(const [i,[x,y]] of p.entries())i?g.lineTo(x,y):g.moveTo(x,y);
    g.fillStyle=c;g.fill();
  };
  let seed=314593;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  rect(0,0,256,256,'#8f8472');
  for(let i=0;i<2;i++){
    const x=4+i*126;
    rect(x-2,1,125,128,i?'#928774':'#706d63');
    for(let k=0;k<173;k++){
      const a=x+rand()*106,b=4+rand()*107;
      poly(k%3?'#39372e27':'#cfbc942e',[[a,b],[a+rand()*11,b+rand()*4],[a+16,b+6],[a+7,b+8],[a+3,b+11]]);
    }
    for(let k=0;k<532;k++){
      const a=x+rand()*116,b=4+rand()*119,w=.52+rand()*2;
      rect(a,b,w,.41+rand()*w,k%3?'#49473b7b':'#cfbf9d8e');
      if(k%4===1)rect(a,b+w,w,.73,'#cbb89791');
    }
    const seam=i?[[125,42],[141,51],[159,47],[168,54],[189,59],[204,58],[229,67]]:
      [[10,109],[17,93],[40,82],[51,81],[64,66],[69,55],[93,48],[98,38]];
    line('#dbd2b178',1.09,seam.map(([u,v])=>[u+1.53,v+.92]));
    line('#3c382eca',1.37,seam);
    const branch=i?[[168,54],[177,81],[171,89],[171,104]]:[[63,67],[81,71],[92,62],[115,68]];
    line('#33322999',.873,branch);
  }
  // Rubble masonry and sandy ground, also used in the school yard.
  rect(0,130,256,62,'#524c3f');
  const rock=['#988873','#847766','#b7a894','#a2967f','#ad9e88','#827866'];
  for(let k=0;k<3;k++){
    for(let i=0;i<8;i++){
      const x=4+31*i,y=132+k*19;
      const h=17+rand()*1.77;
      const p=[[x,y+4],[x+4+rand()*7,y+.7],[x+24+rand()*4,y+1.64],[x+30,y+4],[x+29,y+h-3],[x+24,y+h],[x+3,y+h-1],[x,y+h-5]];
      poly(rock[(i+2*k)%6],p);
      line('#d9c8abe5',1.3,p.slice(0,4));
      line('#594c4196',1.02,p.slice(4));
      for(let j=0;j<13;j++)rect(x+2+rand()*23,y+3+rand()*12,1+rand()*3.2,.71+rand()*1.4,'#42342641');
    }
  }
  rect(1,193,254,61,'#b29b76');
  for(let k=0;k<1051;k++){
    const x=4+rand()*236,y=195+rand()*54;
    rect(x,y,.64+rand()*6,.41+rand()*2.1,k%2?'#856b4e65':'#e1d4b860');
    if(k%8===4)line('#8c674a8d',.64,[[x,y],[x+6,y+2],[x+10,y+.5]]);
  }
}

// Whitewashed planks, the painted balustrade and the paired rafter ends.
function paintKwanbukGate(g,lamps) {
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();};
  let seed=7193;
  const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  rect(0,0,256,256,'#724833');
  rect(1,1,118,172,'#5f433b');
  for(let i=0;i<10;i++){
    const x=6+i*10.85;
    rect(x,6,10.32,161,i%2?'#c5b8a1':'#d4ccbb');
    rect(x+1,7,.97,159,'#eddbb8');
    for(let j=0;j<28;j++)rect(x+rand()*8,8+rand()*136,.38+rand()*.96,3+rand()*18,j%2?'#785d472b':'#f4eedc57');
  }
  for(const y of [18,73,141])for(const sign of [-1,1]){
    rect(sign<0?5:96,y,17,3,'#694b3d');dot(sign<0?23:94,y+1,2.56,'#77594b');
  }
  for(const x of [54,65]){dot(x,86,3.1,'#6e6554');dot(x,86,1.53,'#c7b78a');}
  rect(122,1,133,42,'#eee4ce');
  for(let j=0;j<5;j++){
    const x=137+j*25.46;
    dot(x,21,9.8,'#5f6b60');
    for(let k=0;k<6;k++){
      const a=k*Math.PI/3;
      dot(x+5.5*Math.cos(a),21+5.5*Math.sin(a),2.76,'#e4d9bf');
    }
    dot(x,21,3.13,'#883f36');dot(x,21,1.57,'#ddba66');
  }
  rect(121,45,134,74,'#285049');
  for(let j=0;j<3;j++){
    const x=145+43*j;
    dot(x,82,19.6,'#d4a561');
    dot(x,82,17.8,'#5b483b');
    for(let k=0;k<7;k++){
      const a=k*Math.PI/3.5,u=x+10*Math.cos(a),v=82+10*Math.sin(a);
      dot(u,v,6.93,'#e1d0af');dot(u,v,5.26,'#8b4e40');dot(u,v,3.01,'#b56645');
    }
    dot(x,82,5.7,'#d0b568');dot(x,82,2.79,'#3d6d62');
  }
  for(const y of [48,109]) {
    rect(122,y,131,2,'#d0a764');
    rect(122,y+3,131,3,'#cbd0ae');
  }
  rect(121,121,133,52,'#512f24');
  for(let i=0;i<106;i++)rect(124+109*rand(),123+42*rand(),1+16*rand(),.34+1.6*rand(),i%2?'#99573755':'#debc9158');
  for(const y of [128,163])rect(123,y,127,2,'#9b7753');
  rect(0,176,256,78,'#302d28');
  for(let i=0;i<8;i++){
    const x=19+31*i;
    rect(x-13,178,27,10,'#6d635b');
    dot(x,194,14.8,'#a7967c');dot(x,194,12.03,'#696352');dot(x,194,8.9,'#8f8470');
    for(let k=0;k<5;k++)dot(x+4*Math.cos(k*Math.PI*.4),194+4*Math.sin(k*Math.PI*.4),2.52,'#484535');
    rect(x-12,212,24,12,'#974334');
    dot(x,235,12.3,'#365d54');dot(x,235,9.12,'#bdab8a');dot(x,235,7.14,'#67372e');dot(x,235,3.951,'#597966');
  }
}

// The pale slabs have warm feldspar, weathered diagonal joints and isolated
// silver flecks. The exposed vertical face has a stronger dip and dark seams.
function paintPeaks(g,lamps){
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(0,0,256,256,lamps?'#000':'#dfdace');
  if(lamps)return;
  let seed=30766;
  const rnd=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const pen=(x,y,u,v,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const dapple=(x,y,w,h,r,c)=>{
    g.beginPath();g.ellipse(x,y,w,h,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  function block(x,y,w,h,c,f){
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
    fill(0,0,w,h,c);f(w,h);g.restore();
  }
  function veins(w,h,rough){
    const c=rough?['#46374734','#c9988035','#fff4d842','#655a513c','#52546627']:
      ['#6b686517','#baa58239','#917f9025','#fff8e755','#ffffff5a'];
    const lean=rough?-.79:-.35;
    for(let i=0;i<260;i++){
      const a=lean+.48*rnd()-.24;
      dapple(w*rnd(),h*rnd(),4+18*rnd(),.6+4.55*rnd(),a,pick(c));
    }
    for(let i=0;i<1900;i++){
      const a=rnd(),x=w*rnd(),y=h*rnd();
      dapple(x,y,.21+.85*a,.14+.45*a,rnd()*3,pick(['#ffffffdb','#544c4bc5','#fdf4dfd7','#5b56625c','#ffffff9e','#ae9787ab']));
    }
    // Long joints include bright quartz lips on one edge. Fine cross
    // cracks change direction at the meeting of the bedding planes.
    for(let j=0;j<(rough?16:9);j++){
      let x=rnd()*w*.71-4,y=h*(.2+.93*rnd());
      const a=lean+(j%3===1?(j%2?-.52:1.15):0);
      for(let i=0;i<32;i++){
        const u=x+Math.cos(a)*4.2+2.64*(rnd()-.5),v=y+Math.sin(a)*4.2+3*(rnd()-.5);
        const b=i===0||i>22?.27:rough?.84:.57;
        pen(x+.85,y+.96,u+.85,v+.96,1.42*b,'#fffbedca');
        pen(x,y,u,v,b+.27*rnd(),i%8?'#493f38af':'#76645451');
        if(rnd()>.7)pen(u,v,u+8*rnd()-4,v-6*rnd(),.6,'#493f38ab');
        if(y>h+9&&v>y||u>w+7||v<0)break;
        x=u;y=v;
      }
    }
  }
  block(0,0,134,160,'#eeece7',(w,h)=>veins(w,h,false));
  block(135,0,121,160,'#e3dfd9',(w,h)=>veins(w,h,true));
  block(0,161,109,95,'#c5be93',(w,h)=>{
    for(let i=0;i<435;i++){
      const r=rnd()**2;
      dapple(w*rnd(),h*rnd(),.47+9*r,.42+4.3*r,-.52+rnd()*.96,pick(['#f3dc8d9a','#7f824cbb','#696a4b95','#d1cd7799','#52504380','#e0d69ea0']));
    }
    for(let i=0;i<180;i++)dapple(w*rnd(),h*rnd(),.28+rnd(),.21+rnd()*.5,rnd()*3,pick(['#f5ece0bf','#433c34a0']));
  });
  block(110,161,73,95,'#c2caaf',(w,h)=>{
    for(let i=0;i<207;i++){
      const r=1+4*rnd();
      dapple(w*rnd(),h*rnd(),r,.56+.42*r,3*rnd(),pick(['#f6ffcea5','#51694584','#434d4489','#cfe49ca9','#edf4cfcc']));
    }
  });
  block(184,161,72,95,'#dcd5c6',(w,h)=>{
    for(let i=0;i<472;i++){
      const x=w*rnd(),y=h*rnd(),r=.31+1.74*rnd(),a=Math.PI*rnd();
      dapple(x+.5,y+.7,r+.1,r*.54,a,'#4b3f318e');
      dapple(x,y,r,r*.54,a,pick(['#c4b9aa','#f9f6eb','#ad9c8b','#e4ddcf','#eee9da']));
    }
  });
}

// The 80 by 246 strip wraps vertically. Other cells give static pool ripples,
// eddies and the dark vertical runnels where spray reaches bare stone.
function paintPeaksEdge(g,lamps){
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(0,0,256,256,lamps?'#000':'#c7dfdf');
  if(lamps)return;
  let seed=50309;
  const rnd=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const pick=a=>a[Math.floor(rnd()*a.length)];
  const pen=(x,y,u,v,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  function part(x,y,w,h,c,f){
    g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();
    fill(0,0,w,h,c);f(w,h);g.restore();
  }
  part(0,0,90,256,'#d5e6e6',w=>{
    for(let i=0;i<85;i++){
      const x=w*rnd();
      fill(x,0,.4+rnd()*3.8,256,pick(['#fefffc8d','#daedee98','#8aabb35f','#c2e2ec8f','#ffffffa3']));
    }
    for(let i=0;i<590;i++){
      const x=w*rnd(),y=5+246*rnd(),a=x+(rnd()-.5)*2.9,n=1+52*rnd(),r=.22+1.22*rnd();
      const c=pick(['#ffffffee','#ffffffab','#fffee2a8','#b5e3ec96','#8ca7ba4e','#fcfefbe0']);
      for(const v of [y,y-246,y+246])pen(x,v,a,v+n,r,c);
    }
    for(let i=0;i<330;i++){
      const x=w*rnd(),y=5+246*rnd(),r=.28+1.28*rnd();
      for(const v of [y,y-246,y+246])fill(x,v,r,r*2.54,'#ffffffde');
    }
  });
  part(90,0,166,110,'#82b6b5',(w,h)=>{
    for(let i=0;i<310;i++){
      const x=rnd()*w,y=rnd()*h,r=1.8+18*rnd();
      pen(x,y,x+r,y+4*(rnd()-.5),.7+3.42*rnd(),pick(['#7ac2bb53','#ffffff70','#173f4946','#79958567']));
    }
    for(let i=0;i<175;i++){
      const x=w*rnd(),y=h*rnd(),s=2+rnd()*10,v=(rnd()-.5)*2.7;
      pen(x,y,x+s,y+v,.44+.73*rnd(),pick(['#ffffffec','#457f8888','#d4f5ed98']));
      if(i%4===0)pen(x+s,y+v,x+s*1.72,y-v,.55,'#effbf6bd');
    }
  });
  part(90,110,166,68,'#b7dada',(w,h)=>{
    for(let i=0;i<210;i++){
      const x=w*rnd(),y=h*rnd(),r=.4+rnd()*5;
      g.beginPath();g.ellipse(x,y,r*1.65,r,rnd()*.56,0,2*Math.PI);
      g.fillStyle=pick(['#f4ffff92','#ecf3e7aa','#7093a17b','#d2ead9bb','#ffffffa6']);g.fill();
    }
    for(let i=0;i<280;i++)fill(w*rnd(),h*rnd(),.53+1.89*rnd(),.36+1.21*rnd(),'#ffffffc2');
  });
  part(90,178,166,78,'#9a9391',(w,h)=>{
    for(let i=0;i<356;i++){
      const x=w*rnd(),y=h*rnd();
      pen(x,y,x+4*rnd(),y+26*rnd(),.54+4*rnd(),pick(['#5542385d','#fee9d85d','#312f3457','#4a534742']));
    }
  });
}

function paintPeaksGate(g,lamps){
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(0,0,256,256,lamps?'#000':'#ede8d8');
  if(lamps)return;
  let seed=7084;
  const rnd=()=>(seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296;
  const pen=(x,y,u,v,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  // Only the heading on the small board can be read with confidence.
  fill(3,3,86,119,'#485854');fill(6,7,80,111,'#fffef3');
  g.save();
  g.fillStyle='#78302a';g.textBaseline='middle';g.textAlign='center';
  g.font='bold 17px "Noto Sans KR",sans-serif';g.fillText('유선폭포',46,23);
  g.restore();
  fill(23,36,46,1.61,'#996747');
  for(let j=0;j<4;j++)for(let i=0;i<10;i++){
    const y=48+12*j+(j>1?8:0),x=16+6*i;
    const c=i<4?'#3c6f8bb9':'#654235a1';
    fill(x,y,2+3*rnd(),2+2*rnd(),c);
    fill(x+rnd(),y+5,2+2*rnd(),.61+2*rnd(),c);
  }
  // A deck panel carries four transverse planks. The iron fasteners lie
  // just inside the ropes on either side of the walking surface.
  for(let j=0;j<4;j++){
    const y=5+28.75*j;
    fill(91,y-1.2,165,29,j%2?'#beb19a':'#cabaa0');
    fill(91,y-.86,165,1.81,'#564a3d');
    fill(91,y+1.14,165,.74,'#f3e0bf');
    for(let i=0;i<88;i++){
      const x=92+139*rnd(),v=y+2.6+23.9*rnd();
      pen(x,v,x+3+25*rnd(),v+.9*(rnd()-.5),.28+1.29*rnd(),i%3?'#7467526d':'#f8edda99');
    }
    for(const x of [102,245])for(const v of [7,21]){
      fill(x-.86,v+y-1.2,2.2,2.32,'#49453c');
      fill(x-.86,v+y-1.2,2.2,.62,'#dcd3bc');
    }
  }
  fill(91,119,165,1.54,'#53483a');
  fill(0,124,123,74,'#ece5d7');
  for(let i=0;i<350;i++)fill(120*rnd(),125+71*rnd(),.46+3.17*rnd(),.36+rnd(),i%4?'#ffffff9b':'#9d897773');
  for(let x=5;x<120;x+=22.6){
    pen(x,125,x,198,.78,'#7c827a9c');
    pen(x+1.14,125,x+1.14,198,1.12,'#ffffffe1');
  }
  fill(0,199,123,57,'#d0dcdb');
  for(let x=0;x<123;x++)fill(x,199,1,57,'rgba(252,254,248,'+(.11+.12*Math.cos(.18*x))+')');
  for(let j=0;j<70;j++)fill(120*rnd(),201+rnd()*53,.63+2*rnd(),.3+1.63*rnd(),'#738684a4');
  fill(124,124,132,132,'#ddd7c9');
  for(let j=0;j<520;j++)fill(124+132*rnd(),124+132*rnd(),.39+1.78*rnd(),.34+.97*rnd(),j%3?'#7169617a':'#fff7dfc5');
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    const x=127.5+i*41+(j%2)*20.5,y=129+j*41;
    fill(x,y,40,1.2,'#817267');fill(x,y,1.2,41,'#917d6b');fill(x+1,y+1,38.7,.81,'#fff9ed');
    if(i===0&&j%2){fill(124,y,24,1.2,'#817267');fill(124,y+1,24,.81,'#fff9ed');}
  }
}
