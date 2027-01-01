// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintPyongsong:cell===8?paintAmphi:cell===9?paintPyongRoad
    :cell===10?paintTokchon:cell===11?paintTokchonBays:cell===12?paintTokchonRoad
    :cell===13?paintKimchaek:cell===14?paintSongjin:cell===15?paintKimchaekRoad:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Slot 7. The glazed entry, six gold Hangul characters and music emblems.
function paintPyongsong(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const disk=(x,y,u,v,c)=>{
    g.beginPath();g.ellipse(x,y,u,v,0,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  function path(pts,c,w=0){
    g.beginPath();g.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)g.lineTo(pts[i],pts[i+1]);
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
    else {g.closePath();g.fillStyle=c;g.fill();}
  }
  fill(0,0,256,256,lamps?'#000':'#192539');
  const window=(x,y,w,h,dark,n)=>{
    for(let j=0;j<n;j++) {
      const a=x+j*w/n,b=w/n;
      if(!lamps){
        fill(a,y,b,h,dark?'#182238':j%2?'#293846':'#182944');
        fill(a,y+3,b,h*.31,dark?'#1c283c':'#2b394c');
        fill(a,y+h*.63,b,h*.37,dark?'#27313e':j%2?'#354452':'#253848');
        for(let i=0;i<7;i++){
          const u=a+b*i/7,v=y+h*(.71+.094*Math.sin(i*2.35+j*2.01));
          fill(u,v,b/7,h*.95-(v-y),i%2?'#182c35':'#243537');
          if(i%3===1)fill(u+1,v+4,b/16,h*.054,'#4b5658');
        }
        const k=dark?'#283143':'#334251';
        path([a+2,y+h*.51,a+b*.52,y+1,a+b*.67,y+1,a+2,y+h*.63],k);
        path([a+b*.45,y+h-2,a+b*.93,y+h*.48,a+b*.93,y+h*.54,a+b*.5,y+h-2],k);
        fill(a,y,1.9,h,'#101e2a');fill(a+1.9,y,.7,h,'#78838c');
        fill(a+b-.88,y,.88,h,'#8a9aa5');
      } else if(!dark&&j%3!==1){
        fill(a+3,y+3,b-5,h*.65,j%3?'#16181b':'#2f251a');
        fill(a+b*.28,y+4,b*.58,h*.086,'#6e562d');
        fill(a+b*.23,y+h*.3,b*.4,h*.42,'#171719');
      }
    }
  };
  window(3,51,122,79,false,2);
  window(3,133,122,69,false,3);
  window(130,52,58,124,true,3);
  window(3,205,121,49,false,8);
  if(!lamps) {
    fill(128,207,56,44,'#bfc8c9');fill(132,210,49,38,'#202e38');
    for(let k=0;k<9;k++)fill(132,211+4*k,49,1,'#67737b');
    fill(217,209,36,34,'#b2b6af');
    disk(235,225,12.4,12.4,'#fcfbe9');
  } else disk(235,225,10.5,10.5,'#a4864f');
  const gold=lamps?'#5c481f':'#e1b95c';
  // The lettering follows the observed short facade name 청년야외극장.
  // Explicit strokes keep its proportions independent of installed fonts.
  if(!lamps)fill(2,2,251,46,'#172636');
  const ink=(c,w,x0,y0)=>{
    function seg(j,p){
      path(p.map((v,k)=>k%2?v+9+y0:v+10+40*j+x0),c,w);
    }
    function ring(j,x,y,a,b){
      const pts=[];
      for(let k=0;k<=36;k++){
        const t=k*Math.PI/18;pts.push(x+a*Math.cos(t),y+b*Math.sin(t));
      }
      seg(j,pts);
    }
    seg(0,[5,0,14,0]);seg(0,[0,5,19,5]);seg(0,[1,15,6,12,10,6,13,11,19,14]);
    seg(0,[28,0,28,17]);seg(0,[19,9,28,9]);ring(0,16,24,10,5.05);
    seg(1,[3,0,3,14,18,14]);seg(1,[27,0,27,20]);seg(1,[18,4,27,4]);seg(1,[18,10,27,10]);
    seg(1,[6,19,6,29,29,29]);
    ring(2,10,14,8.4,10.5);seg(2,[25,0,25,31]);seg(2,[25,9,33,9]);seg(2,[25,19,33,19]);
    ring(3,11,8,8.7,7);seg(3,[11,17.3,11,24.2]);seg(3,[0,25,22,25]);seg(3,[28,0,28,31]);
    seg(4,[3,1,27,1,26,10]);seg(4,[0,14,32,14]);seg(4,[3,20,27,20,27,31]);
    seg(5,[0,1,20,1]);seg(5,[1,15,6,11,10,2,13,9,19,14]);seg(5,[26,0,26,17]);seg(5,[26,8,33,8]);
    ring(5,15,24,10,5.3);
  };
  if(!lamps)ink('#684627',5.4,1.25,1.3);
  ink(gold,3.85,0,0);
  if(!lamps)ink('#ffe79d',1.44,-.74,-.74);
  if(lamps)return;
  fill(191,114,60,59,'#1655a2');
  path([207,131,210,136,209,143,210,149,214,154,222,156,230,154,234,149,235,143,233,136,236,131],gold,2.6);
  path([211,154,232,154,229,158,214,158],gold);
  for(let j=0;j<5;j++)fill(213+j*4,134,1.52,19,gold);
  path([207,132,235,132],gold,2.95);
  path([219,128,222,122,225,128],gold);
  disk(221.5,81.5,28.2,27.6,'#f8f8ee');
  disk(221.5,81.5,24.9,24.3,'#1657a1');
  path([220,96,215,88,209,85,206,76,207,70,212,75,216,76,220,69,225,73,225,77,237,70,235,81,229,86,226,87,222,96],'#fafbf5');

}

// Slot 8. Chair shells are shaded in neutral values and tinted by sector.
function paintAmphi(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const oval=(x,y,u,v,c)=>{
    g.beginPath();g.ellipse(x,y,u,v,0,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const gray=v=>'rgb('+v+','+v+','+v+')';
  fill(0,0,256,256,lamps?'#000':'#c5c6c5');
  if(!lamps) {
    fill(2,3,74,61,'#bebfbe');
    fill(79,3,68,61,'#c3c4c1');
    for(let j=0;j<54;j++){
      const a=j/53;
      fill(7,7+j,64,1,gray(Math.round(216+34*Math.cos(4.04*a))));
      fill(84,7+j,59,1,gray(Math.round(204-32*Math.cos(3.28*a))));
    }
    for(const x of [9,67]) {
      fill(x,8,2.3,44,'#f3f3f2');
      oval(x+1,48,1.4,1.4,'#868684');
    }
    fill(10,7,58,2,'#ffffff');
    fill(15,11,48,1.68,'#e9e9e8');
    fill(26,18,26,4,'#898988');
    fill(27,19,24,1.6,'#4e5051');
    oval(38,49,18,3,'#afaead');
    oval(112.5,32,24,16,'#c6c7c6');oval(112.5,35,23,14,'#dbdbd9');
    for(const x of [83,140])fill(x,7,2.3,53,'#f7f7f3');
    fill(82,57,62,3,'#f8f8f6');
    fill(153,4,99,58,'#a0a1a3');
    for(let j=0;j<9;j++)for(let i=0;i<13;i++){
      const x=155+i*7.28,y=6+j*6;
      fill(x,y,6.5,4.74,'#dedfdc');fill(x+.64,y,5,1.1,'#ffffff');
    }
    for(let i=0;i<64;i++){
      const b=Math.sin((i-3)*.66)+.23*Math.cos(i*.38);
      fill(4+i,68,1,123,'rgb('+Math.round(153+b*37)+','+Math.round(24+b*13)+','+Math.round(34+b*11)+')');
    }
    fill(72,69,34,120,'#202431');
    for(let i=0;i<8;i++) {
      const y=71+14.6*i;
      fill(74,y,29,1.14,'#c1cbd0');
      for(const s of [-1,1]){
        g.strokeStyle='#b6bdbe';g.lineWidth=1.2;
        g.beginPath();g.moveTo(89+s*14,y);g.lineTo(89-s*14,y+14.65);g.stroke();
      }
      oval(89,y+7.1,4.6,5,'#9ca8a8');oval(89,y+7.1,3,3.2,'#f7f7ed');
    }
    fill(110,69,142,108,'#c8cfda');
    fill(115,73,132,98,'#dbe1e6');
    fill(118,74,126,96,'#e2e5ee');
    const cloth=(x,y,u,v,c)=>{
      g.beginPath();
      g.moveTo(x-u,y);
      for(let j=1;j<=24;j++)g.lineTo(x-u*Math.cos(j*Math.PI/24),y+v*Math.sin(j*Math.PI/24));
      g.closePath();g.fillStyle=c;g.fill();
    };
    fill(110,182,142,66,'#832635');
    fill(110,182,142,11,'#bcbdc9');
    for(let i=0;i<2;i++){
      const x=148.5+i*67;
      cloth(x,191,33.86,50.88,'#c3c8d2');
      cloth(x,190,32,49,'#ecedf0');
      cloth(x,190,28.4,46.4,'#dbdfe5');
      cloth(x,187,24,44,'#e2e6ec');
      fill(x-1,193,2,39,'#ced6de');
    }
    fill(4,196,107,55,'#153f76');
    for(let i=0;i<12;i++)fill(7+i*8.2,198,2.13,48,'#aab9cf');
  } else {
    for(let i=0;i<8;i++)oval(89,78.1+i*14.6,2.87,3.05,'#977849');
    fill(117,74,128,95,'#0f1114');
  }
}

// Slot 9. Blooms are confined to the fixtures in 7 and 8.
function paintPyongRoad(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(0,0,256,256,lamps?'#000':'#e0ded9');
  if(lamps)return;
  fill(4,4,111,108,'#97c4e1');
  for(let j=0;j<16;j++){
    const y=6+6.4*j;
    fill(6,y,107,.93,'#5485ac');fill(6,y+1.4,107,1.02,'#d6edf6');
  }
  for(let i=0;i<4;i++){
    const x=6+i*35;
    fill(x,6,2,104,'#6698bd');fill(x+2,6,1.12,104,'#c8deea');
  }
  fill(118,3,134,112,'#f4f5f3');
  for(let j=0;j<12;j++){
    const y=6+j*8.8;
    fill(120,y,130,.62,'#cdd3da');fill(120,y+.68,130,.55,'#ffffff');
  }
  for(let j=0;j<3;j++)fill(121+j*63,5,.89,106,'#c7ced4');
  fill(3,116,134,135,'#c1bbae');
  let state=40809;
  const rnd=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){
    const x=6+i*16,y=119+j*16,gray=Math.round(213+rnd()*5);
    fill(x+.4,y+.4,15.6,15.6,'rgb('+gray+','+(gray-4)+','+(gray-13)+')');
  }
  for(let j=0;j<680;j++)fill(6+127*rnd(),119+127*rnd(),.59+rnd(),.45+rnd(),j%2?'#d1cbbc':'#e6e0d3');
  fill(142,117,109,59,'#304867');
  for(let j=0;j<5;j++){
    const y=122+j*10.2;
    fill(143,y,108,5.15,'#b2d2e9');fill(143,y+5.7,108,1.26,'#f3f8fa');
  }
  for(let i=0;i<109;i++){
    const b=Math.round(16*Math.cos(i*.09)+12*Math.cos(i*.13));
    fill(141+i,180,1,71,'rgb('+(30+b*.5)+','+(69+b)+','+(158+b)+')');
  }
}

// The illustrated orange panels face the street. Motifs inside them
// are impressions of the surviving colour fields in the archive view.
function paintTokchon(g,lamps) {
  let seed=7477;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();};
  const path=(p,w,c)=>{
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  rect(0,0,256,256,lamps?'#000':'#6e5242');
  const lettering=[
    [[19,4,4,4,4,18,19,18],[26,2,26,21],[18,10,26,10],[6,25,25,25,25,34]],
    [[8,2,14,2],[2,7,19,7],[11,8,10,12,6,17,2,20],[11,11,15,16,19,18],[26,2,26,24],[20,12,26,12],[6,24,6,32,27,32]],
    [[5,3,25,3,24,12],[1,16,29,16],[15,16,15,22],[5,25,25,25,25,34]],
    [[15,3,14,7,10,13,3,17],[14,6,18,11,22,14,28,16],[1,22,29,22],[15,22,15,34]],
    [[2,4,19,4],[12,5,10,10,7,14,2,17],[10,9,14,13,19,16],[26,2,26,18],[6,21,6,33,25,33,25,21],[6,27,25,27]]
  ];
  if(!lamps){
    rect(2,2,252,43,'#8c3428');rect(3,3,250,41,'#c78b51');
    rect(5,5,246,37,'#8b2c20');
    for(let i=0;i<201;i++)rect(6+242*rnd(),5+36*rnd(),2*rnd(),.9,'#d6844527');
  }
  g.save();
  g.lineCap='square';g.lineJoin='round';
  for(const [i,text] of lettering.entries()){
    g.save();g.translate(16.6+46.7*i,6.2);g.scale(1.16,.957);
    if(!lamps)for(const p of text)path(p,5.13,'#65281c');
    for(const p of text)path(p,3.45,lamps?'#502d12':'#f2b345');
    if(!lamps)for(const p of text)path(p,1.25,'#ffe29e');
    g.restore();
  }
  g.restore();
  for(let i=0;i<5;i++) {
    const x=4+i*50;
    rect(x-1,48,49,87,lamps?'#000':'#49352d');
    if(!lamps){
      rect(x+1,49,45,85,'#c9b7a0');
      rect(x+3,50,41,83,'#e7dbcb');
    }
    g.save();g.translate(x+4,51);
    g.beginPath();g.moveTo(2,18);g.bezierCurveTo(2,-1,36,-5,38,16);
    g.lineTo(38,63);g.bezierCurveTo(38,87,2,85,2,65);g.closePath();g.clip();
    const wash=g.createLinearGradient(0,0,0,79);
    for(const [p,c] of [[0,'#c57d38'],[.29,'#efb854'],[.65,'#f1c279'],[1,'#bc6a35']])wash.addColorStop(p,c);
    rect(0,0,42,83,lamps?i===2||i===4?'#331c06':'#1a0f04':wash);
    g.lineCap='round';g.lineJoin='round';
    if(i%2){g.translate(39,0);g.scale(-1,1);}
    if(!lamps)for(let j=0;j<92;j++)dot(40*rnd(),80*rnd(),.25+rnd()*.71,'#8435122e');
    const ink=lamps?'#020100':'#69321c';
    const source=7+i*4;
    path([source,82,source+2,67,15,56,23,37,29+i,20,33,11],2.1,ink);
    path([18,50,13,42,14,34,8,27],1.25,ink);
    path([16,64,24,54,33,51],1.4,ink);
    path([8,82,13,76,20,71,39,68],1.82,ink);
    for(let j=0;j<21;j++){
      const t=rnd(),x=source*(1-t)+29*t+10*(rnd()-.5),y=77-t*55;
      const d=rnd()>.5?1:-1;
      path([x,y,x+4.3*d,y-1.48,x+8*d,y-4.97,x+3.54*d,y-3.53,x,y],1.15,ink);
    }
    for(let j=0;j<5+i;j++) {
      const u=7+rnd()*27,v=18+rnd()*45;
      for(let k=0;k<5;k++)dot(u+2.19*Math.cos(1.257*k),v+2.19*Math.sin(1.257*k),1.56,lamps?'#050300':j%2?'#8f311a':'#a7431d');
      dot(u,v,1.27,lamps?'#170e01':'#f6c880');
    }
    if(i===2||i===4) {
      dot(14,17.3,4.24,lamps?'#281400':'#b94c23');
      path([8,28,13,26,16,28,20,24,24,23],1.29,ink);
    }
    g.restore();
  }
  rect(3,138,78,115,lamps?'#000':'#dbbe9b');
  if(!lamps) {
    for(let i=0;i<1400;i++){
      const x=3+75*rnd(),y=139+112*rnd();
      rect(x,y,.46+1.25*rnd(),Math.min(252-y,.38+2.81*rnd()),rnd()>.42?'#7d493821':'#fff5da38');
    }
    for(let i=0;i<30;i++){
      const x=3+74*rnd(),v=5+rnd()*61;
      rect(x,139,1.68,v,'#77453126');rect(x+.97,139,.9,v*.46,'#6c4e3423');
    }
  }
  for(const [x,w,lit]of [[84,46,true],[134,50,false]]){
    const bar=lamps?'#000':'#33525c';
    rect(x-1,138,w+2,115,lamps?'#000':'#c8e1e2');
    rect(x+1,140,w-2,111,bar);
    for(let i=0;i<2;i++){
      const u=x+3.3+i*(w-5)*.5,b=(w-9)*.5;
      const l=g.createLinearGradient(u,152,u+b,239);
      for(const [t,c] of [[0,'#588498'],[.32,'#254454'],[.68,'#326380'],[1,'#132f3f']])l.addColorStop(t,c);
      for(const [y,h]of [[143.1,17.6],[164,83]])rect(u,y,b,h,lamps?lit?i?'#b78043':'#916437':'#030506':l);
      if(!lamps) {
        rect(u+.6,143,.79,102,'#9ab7b3');
        rect(u+2.7,168,.86,76,'#9bbdc836');
        rect(u+3,242,b-6,1.06,'#8dada2');
      }
    }
    if(!lamps)rect(x+3,161,w-6,1.14,'#86a2aa');
  }
  rect(188,138,65,114,lamps?'#000':'#452226');
  for(let j=0;j<2;j++){
    const x=191+30*j;
    rect(x,141,28,108,lamps?'#000':'#842f23');
    rect(x+2,147,24,64,lamps?'#422010':'#2b3440');
    if(!lamps){
      for(let i=0;i<4;i++)rect(x+3,149+16*i,20,.89,'#765643');
      rect(x+1,147,.88,93,'#a55c39');
      rect(x+3,215,22,30,'#5c271c');rect(x+4,216,19,26,'#753224');
      rect(x+(j?1:25),191,1.48,17,'#ddba8d');
    }
  }
}

// Tall blue-green sashes, the recessed entrance and two different bands
// between the regularly spaced pilasters of the services building.
function paintTokchonBays(g,lamps) {
  let seed=615;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const disk=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();};
  const hatch=(x,y,r,n,c)=>{
    g.beginPath();g.moveTo(x-r,y);g.lineTo(x,y-n);g.lineTo(x+r,y);g.lineTo(x,y+n);g.closePath();
    g.fillStyle=c;g.fill();
  };
  rect(0,0,256,256,lamps?'#000':'#ac9f96');
  for(const [j,x,w]of [[0,4,49],[1,57,51],[2,112,53]]){
    rect(x-1,3,w+2,111,lamps?'#000':'#e6e1d8');
    rect(x+1,4,w-2,108,lamps?'#000':'#354852');
    const count=j===1?3:2;
    const div=(w-5)/count;
    for(let k=0;k<count;k++){
      const a=x+3+k*div;
      const l=g.createLinearGradient(x,103,x+21,6);
      for(const [v,c]of [[0,'#243944'],[.35,'#334e59'],[.6,'#466578'],[.69,'#587783'],[1,'#3d515d']])l.addColorStop(v,c);
      const bright=lamps?j===0?'#392914':j===1?'#060607':k?'#9f7445':'#775735':l;
      rect(a,9,div-2,16,bright);rect(a,28,div-2,79,bright);
      if(!lamps){
        const y0=j===2?68:83;
        for(let k=0;k<11;k++){
          const u=a+(k*.71+2*k%7)*(div-2)/13;
          rect(u,y0-8.34*Math.sin(k),.52,17+.37*k,'#a6d2e32b');
        }
      }
      if(j===1)rect(a+1,77,div-4,28,lamps?'#030208':'#202d34aa');
      if(!lamps){
        rect(a,9,.87,97,'#9bbbbe');
        rect(a+2,29,1,74,'#89adc537');
        rect(a+4,33,1.8,20,'#cadde838');
        rect(a+4,46,.96,37,'#cfddd645');
        rect(a+4,81,1.5,19,'#bfdad32d');
      }
    }
    if(!lamps){
      rect(x+3,25,w-5,1,'#849297');rect(x+3,27,w-5,1,'#243339');
      rect(x+3,94,w-5,.72,'#bac0b420');
      rect(x+2,109,w-4,2,'#b7bebe');
    }
  }
  rect(3,116,92,77,lamps?'#000':'#34454b');
  for(let i=0;i<3;i++) {
    const x=6+i*29;
    rect(x,118,27,72,lamps?'#000':'#472523');
    rect(x+1,122,25,62,lamps?'#000':'#672820');
    for(const y of [125,150,178]){
      hatch(x+13.15,y,4.8,y===150?9:5,lamps?'#865022':'#a07b51');
      hatch(x+13.15,y,4.03,y===150?7.8:4,lamps?'#392412':'#1c2b32');
    }
    if(!lamps){
      rect(x+2,123,.8,65,'#97543b');rect(x+24,122,.9,63,'#351d18');
      rect(x+23,151,1.94,9,'#bda184');rect(x+3,187,22,.8,'#af6947');
    }
  }
  if(lamps)return;
  rect(168,3,85,110,'#d8cfc5');
  for(let i=0;i<2731;i++){
    const x=169+81*rnd(),y=4+106*rnd();
    rect(x,y,rnd()*1.8,.31+1.35*rnd(),rnd()<.57?'#765c4b1c':'#f7f4dc42');
  }
  for(let i=0;i<69;i++){
    const x=169+80*rnd(),y=3+7*rnd();
    rect(x,y,.4+1.18*rnd(),3+26*rnd(),'#62534a17');
  }
  for(let i=0;i<4;i++){
    rect(169,30.5+i*26.7,83,.64,'#67594354');
    rect(169,31.2+i*26.7,83,.71,'#fff8e05a');
  }
  rect(98,116,74,76,'#ded6c9');
  rect(101,119,68,70,'#eee7da');
  g.save();g.translate(135,153.5);
  for(let i=0;i<12;i++){
    hatch(0,24,6.52,7.66,'#8c6c5d');hatch(0,24,4.72,5.71,'#9c806d');
    hatch(0,24,2.3,2.9,'#cec7b5');
    g.rotate(Math.PI/6);
  }
  g.restore();
  disk(135,153.5,16.75,'#e5dccb');disk(135,153.5,15.11,'#f1eadc');
  rect(175,116,78,76,'#b9afa6');
  rect(177,119,74,70,'#d0c6b9');
  for(const n of [0,1,2,3]){
    const x=197+n%2*33.3,y=137+Math.floor(n/2)*32;
    disk(x,y,14.9,'#6f6c66');disk(x,y,13.68,'#f5ead9');disk(x,y,8.21,'#746e69');
    disk(x,y-1.8,6.06,'#3e4140');
  }
  rect(3,196,162,57,'#938a81');
  for(let j=0;j<5;j++) {
    const x=19.7+32.25*j;
    disk(x,225,16.32,'#ccbea8');disk(x,224,15.83,'#f1ecdf');
    disk(x,224,8.77,'#555450');disk(x,222,7.46,'#34393c');
    for(const v of [207,241]){
      hatch(x,v,7.26,5.66,'#b5a28b');hatch(x,v,5.69,5.14,'#ece7d8');
    }
  }
  rect(168,195,85,58,'#d3c7bb');
  for(const [r,c]of [[26,'#83776f'],[24,'#f0ebdc'],[21,'#ccc2b4'],[17,'#625b52'],[15,'#353e40']])disk(210,224,r,c);
  disk(209,221.7,12.66,'#202830');
}

// Courtyard paving, mottled glass for the round dining room and
// small cast iron covers. Each tile leaves a gutter on all sides.
function paintTokchonRoad(g,lamps) {
  let seed=1009;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const streak=(a,b,c,d,w,ink)=>{
    g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.lineWidth=w;g.strokeStyle=ink;g.stroke();
  };
  rect(0,0,256,256,lamps?'#000':'#a59a87');
  if(!lamps){
    for(const [x,a,w,n,h]of [[3,5,124,4,4],[131,4,121,3,6]]){
      g.save();g.beginPath();g.rect(x,3,w,124);g.clip();
      rect(x,3,w,124,'#968b7e');
      for(let j=0;j<h;j++)for(let i=0;i<=n;i++) {
        const r=x+i*w/n-(x===3?0:(j%2)*.5*w/n),v=3+j*124/h;
        const ink=['#cebead','#c3b4a5','#bfb09e','#c7bcaa','#b8ac9e'][Math.floor(5*rnd())];
        rect(r+.37,v+.39,w/n-.88,124/h-.89,ink);
        rect(r+.6,v+.35,w/n-.94,1.21,'#e8dbc7ae');
        rect(r+.47,v+1,.88,124/h-2.23,'#e1d7c4a8');
        rect(r+w/n-2.6,v+1,1.43,124/h-1.85,'#62534436');
        if(rnd()>.7){
          const u=r+5+rnd()*21;
          streak(u,v+.25,u-2,v+6,.68,'#8c7c68');streak(u-2,v+6,u+4,v+12,.56,'#988570');
        }
      }
      for(let k=0;k<2478;k++)rect(x+w*rnd(),4+121*rnd(),.3+1.3*rnd(),.48+1.53*rnd(),k%3?'#62554a31':'#eae7cc72');
      g.restore();
    }
    rect(184,131,69,57,'#bba997');
    for(let i=0;i<10;i++){
      rect(184,131+i*5.64,69,1.25,'#685d52');rect(184,132.5+i*5.64,69,.98,'#eedbb8');
    }
    rect(184,190,69,63,'#5a5651');
    rect(186,192,65,59,'#33383a');
    for(let j=0;j<11;j++)rect(187,194+5*j,63,1.93,'#8c8171');
    for(let j=0;j<9;j++)rect(188+7*j,193,2.47,56,'#746c60');
    for(const x of [189,247])for(const y of [195,248])rect(x,y,1.6,1.6,'#dcc9a9');
  }
  for(const [j,x,w]of [[0,4,92],[1,100,80]]){
    const c=lamps?'#000':'#c4cfca';
    rect(x-1,130,w+2,123,c);rect(x+1,132,w-2,119,lamps?'#000':'#334d57');
    for(let i=0;i<3;i++) {
      const u=x+4.7+i*(w-6.8)/3,v=(w-13)/3;
      const h=g.createLinearGradient(u,134,u+7,247);
      for(const [k,c]of [[0,'#437a90'],[.26,'#93b7c1'],[.5,'#517b8a'],[.76,'#356478'],[1,'#263e50']])h.addColorStop(k,c);
      const paint=lamps?j===0?i%2?'#ae8046':'#c4924b':'#06070a':h;
      rect(u,136,v,18,paint);rect(u,157,v,90,paint);
      if(!lamps){
        rect(u+.05,135,1.19,112,'#a5b6b5');rect(u+1.1,158,1.45,78,'#d2e3e331');
        for(let k=0;k<13;k++) {
          const y=159+rnd()*75,a=u+rnd()*(v-4);
          rect(a,y,1.6,1.5+11*rnd(),'#d5dfdd39');
        }
        for(const y of [155,246])rect(u,y,v,.87,'#b3c5c3');
      }
    }
  }
}

// Kimchaek City Cultural Hall. Cut stone, a carved flower, pierced screens,
// broad wood mullions and a nonfigurative substitute for the mural.
function paintKimchaek(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(c,w,...p)=>{
    g.beginPath();
    for(let i=0;i<p.length;i+=2) i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const poly=(c,...p)=>{
    g.beginPath();
    for(let i=0;i<p.length;i+=2) i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);
    g.fillStyle=c;g.fill();
  };
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();};
  fill(0,0,256,256,lamps?'#000':'#b8ada1');
  // Two storeys of green-framed glass and relief panels between them.
  for(let col=0;col<2;col++) {
    const q=5+col*64;
    for(let row=0;row<2;row++) {
      const y=6+row*87;
      if(!lamps) {
        fill(q-2,y-2,61,63,'#d7c8ae');
        fill(q+1,y+1,55,57,'#41413c');
        fill(q+2,y+3,53,56,'#576159');
        fill(q-1,y+61,59,2,'#72665c');
        fill(q-1,y+59,59,2,'#f6e7ce');
      }
      for(let i=0;i<3;i++) {
        const x=q+4+i*17;
        for(let j=0;j<2;j++){
          const v=y+5+(j?15:0),h=j?36:12;
          if(lamps) {
            if(col===1&&(!row||i===0)) {
              fill(x,v,14,h,j?'#806b4c':'#937f59');
              if(j)fill(x+1,v,12,20,'#a69668');
            }
          } else {
            fill(x,v,14,h,'#252e2f');
            fill(x+1,v+1,13,h-2,j?'#344346':'#445252');
            fill(x+3,v+3,11,h*.36,'#566463');
            fill(x-1.6,v,.85,h,'#a6a28c');
            fill(x,v-1.25,14,1,'#908e7a');
            if(j) {
              fill(x,v+5,14,1.8,'#29383a');
              fill(x+6,v+4,1.5,h-4,'#283939');
              if(col&&i===2)fill(x+2,v+7,3.6,28,'#777a71');
            }
          }
        }
      }
    }
    if(!lamps) {
      fill(q,69,57,22,'#887464');
      fill(q+1,70,55,21,'#f3e5ca');
      fill(q+2,71,53,18,'#b4a28c');
      for(let i=0;i<7;i++){
        const x=q+6+i*7.5;
        poly('#7c6c60',x-4,82,x,74,x+4,82,x,87);
        poly('#efdfc4',x-4,80,x-1,73,x+3,79,x-1,85);
      }
    }
  }
  // Meeting doors with transom bars and polished vertical pulls.
  if(!lamps) {
    fill(3,160,122,93,'#ded0bb');fill(6,163,116,89,'#424039');
    fill(9,166,110,83,'#8f8069');
  }
  for(let i=0;i<4;i++){
    const x=12+27*i;
    for(const [y,h] of [[169,15],[188,46]]) {
      if(lamps) {
        fill(x,y,23,h,'#8e7254'); fill(x+1,y,21,Math.floor(.6*h),'#b59c74');
      } else {
        fill(x,y,23,h,'#242d2e');
        fill(x+1,y+2,21,h-3,'#3d4c4a');
        poly('#526160',x+1,y+3,x+22,y+3,x+22,y+h*.55,x+1,y+h*.66);
        fill(x-1.8,y,1,h,'#ccb793');
        if(y<180)fill(x+10,y,2,h,'#726958');
        else {
          fill(x+1,y+37,21,2,'#8a8068');
          fill(x+(i%2?2:18),y+22,2,14,'#edd9ac');
          fill(x,238,23,7,'#685e4f');fill(x,244,23,1,'#b8aa87');
        }
      }
    }
  }
  if(lamps)return;
  // Vertical diamond fret and projecting relief blocks.
  fill(130,3,61,91,'#3a3a34');
  for(let v=5;v<85;v+=20)for(let x=132;x<185;x+=14) {
    for(const [dx,dy,c,w]of [[1.7,2,'#262c29',4],[0,0,'#a18d72',3],[-.4,-.5,'#e7d8b8',1.5]]) {
      const u=x+dx,y=v+dy;
      line(c,w,u,y+10,u+7,y,u+14,y+10,u+7,y+20,u,y+10);
    }
  }
  fill(193,2,61,92,'#94826f');
  for(let j=0;j<5;j++)for(let i=0;i<3;i++){
    const x=195+i*19,y=4+j*17.5;
    fill(x,y,18,16,'#cfbda3');fill(x,y,18,1.1,'#faedd0');fill(x,y,1,16,'#dbcaac');
    poly('#8c7665',x+3,y+10,x+10,y+2,x+17,y+10,x+10,y+15);
    poly('#efe0c3',x+2,y+8,x+9,y+1,x+16,y+8,x+9,y+14);
    poly('#d5c2a4',x+9,y+8,x+16,y+8,x+9,y+14,x+2,y+8);
    dot(x+9,y+8,1.1,'#826f5e');
  }
  // Wreath medallion.
  fill(130,97,61,61,'#847663');fill(131,99,59,58,'#d4c4ac');fill(133,101,55,54,'#716656');
  dot(161,128,18,'#373730');
  dot(160,127,16,'#bbb29b');
  for(let i=0;i<12;i++) {
    const t=i*Math.PI/6;
    const at=(a,b)=>[160+a*Math.cos(t)-b*Math.sin(t),127+a*Math.sin(t)+b*Math.cos(t)];
    poly('#a49781',...at(8,1),...at(18,-5),...at(25,0),...at(18,6));
    poly('#eee5ce',...at(7,0),...at(18,-6),...at(24,-1),...at(16,4));
    poly('#d0c1a4',...at(7,0),...at(24,-1),...at(16,4));
  }
  dot(160,127,9,'#8c7e6a');dot(159,126,8,'#eee3ca');
  // Stone and ochre abstract panel.
  fill(193,97,60,156,'#6f5038');
  fill(196,99,54,152,'#cf9f60');fill(199,102,48,146,'#a8673b');
  for(let i=0;i<9;i++){
    const x=200+5*i;fill(x,104,1,142,'#bf8652');
  }
  dot(224,142,18,'#eac977');
  for(let i=0;i<4;i++) {
    const y=168+i*20;
    poly(['#a57240','#805738','#65432c','#503427'][i],198,y+4,218,y-12,231,y-5,247,y-18,247,y+22,198,y+22);
    line('#dea75c',1.6,199,y+7,219,y-9,230,y-2,247,y-15);
  }
  fill(130,160,61,93,'#716658');
  for(let i=0;i<10;i++) {
    const x=132+i*5.75;
    fill(x,160,5,92,['#d5c6ae','#baac9a','#e3d7c3','#b69a80'][i%4]);
    fill(x,161,1,89,'#eadcc0');fill(x,163,4,1.5,'#c0b3a1');
  }
  for(let i=0;i<4;i++)fill(131,171+i*20,58,1.4,'#837563');
}

// Station. Ochre roof courses, clay roll caps, painted fascia and glazed doors.
function paintSongjin(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(c,w,...p)=>{
    g.beginPath();
    for(let i=0;i<p.length;i+=2) i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);
    g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  rect(0,0,256,256,lamps?'#000':'#c0b295');
  if(!lamps) {
    rect(2,2,252,105,'#948670');
    const clay=['#b0a282','#b9a789','#ac9a78','#c1ac89','#a5947c'];
    for(let i=0;i<20;i++)for(let j=0;j<7;j++){
      const x=3+i*12.5,y=3+14.5*j;
      rect(x,y,12.5,14,clay[(4*i+j+3*j*i)%5]);
      rect(x+3,y,7,1.2,'#9b8664');rect(x+3,y+12,8,1,'#d0bc9b');
      rect(x,y,4.4,14.4,'#685f52');
      rect(x+1.5,y,2.8,14,'#8b806b');
      rect(x+3.2,y,1.7,13.5,'#ede1c4');
      rect(x+4.9,y,1.1,13.8,'#cfbd9a');
      rect(x+1,y+12.5,4,1,'#7d6957');
    }
  }
  // Painted joinery in the side bays.
  for(let j=0;j<2;j++) {
    const x=4+j*78;
    if(!lamps){
      rect(x,110,74,65,'#dfd6bf');
      rect(x+1,111,72,62,'#253f38');
      rect(x+3,113,68,58,'#53695b');
      rect(x,172,74,2,'#b5b79a');
    }
    for(let i=0;i<4;i++)for(let k=0;k<2;k++) {
      const a=x+5+16.5*i,y=k?132:115,h=k?36:13;
      if(lamps){
        if(j===1&&i!==3){rect(a,y,14,h,'#766846');rect(a,y,14,h*.57,'#a99168');}
      }else{
        rect(a,y,14,h,'#152e31');rect(a+1,y+1,13,h-2,'#344f50');
        rect(a+2,y+2,12,h*.39,'#485f5a');
        line('#819180',1,a-1,y,a-1,y+h);
        if(k){
          rect(a,y+12,14,1.6,'#26413e');
          rect(a,y+24,14,1.6,'#26413e');
          rect(a+6,y,1.6,h,'#26413e');
          if(i===(j?3:1))rect(a+2,y+2,3.5,h-3,'#899991');
        }
      }
    }
  }
  if(!lamps) {
    rect(3,179,153,73,'#204139');rect(6,181,147,69,'#677863');
    rect(7,182,145,67,'#384a3a');rect(8,183,143,65,'#496b54');
  }
  for(let i=0;i<6;i++){
    const x=10+i*23.5;
    for(const [y,h] of [[185,13],[201,32]]) {
      if(lamps){
        rect(x,y,20,h,'#90754b');rect(x+1,y+1,18,h*.48,'#c7a87b');
      }else{
        rect(x,y,20,h,'#203837');rect(x+2,y+2,17,h-3,'#435d58');
        rect(x-1.6,y,1,h,'#a3ae95');
        rect(x+3,y+2,15,h*.34,'#62746c');
        rect(x+9,y,1.5,h,'#324e42');
        if(y>190){
          rect(x,y+14,20,1.6,'#3b5b4c');rect(x+(i%2?2:17),222,1.8,6,'#d7bf8c');
          rect(x,236,20,10,'#284238');rect(x+1,237,18,7,'#446553');
        }
      }
    }
  }
  if(!lamps) {
    // End boards and the underside of the overhang.
    rect(160,109,94,41,'#415f4b');
    for(let i=0;i<11;i++){
      const x=162+i*8;
      rect(x,111,7,36,i%2?'#577260':'#64806a');
      rect(x,112,1,34,'#9aab84');
      rect(x,136,6,7,'#2b5045');
    }
    rect(162,116,90,2,'#92ac8e');rect(162,120,90,2,'#244236');
    rect(162,134,90,1,'#333f33');rect(162,144,90,2,'#adc4a8');
    // Running-bond concrete pavers and expansion joints.
    rect(160,153,94,100,'#a49d92');
    for(let j=0;j<6;j++)for(let i=0;i<5;i++){
      const x=160+i*20-(j%2?10:0),y=154+16*j;
      const a=Math.max(160,x);
      rect(a,y,Math.min(253,x+19.25)-a,15.15,['#c3baae','#c2baac','#c6bfb4','#beb6a9'][(j+3*i)%4]);
      rect(a,y,Math.min(253,x+19.25)-a,.68,'#d5cbbc');
    }
  }
}

// North avenue. Mismatched paint, curtains and small ground-floor panes.
function paintKimchaekRoad(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const poly=(c,...p)=>{
    g.beginPath();
    for(let i=0;i<p.length;i+=2) i?g.lineTo(p[i],p[i+1]):g.moveTo(p[i],p[i+1]);
    g.fillStyle=c;g.fill();
  };
  rect(0,0,256,256,lamps?'#000':'#d2c4a8');
  for(let row=0;row<2;row++)for(let col=0;col<4;col++){
    const k=row*4+col,u=col*63+4,v=row*64+4;
    const f=['#77796d','#676349','#8d8e78','#5b705e'][k%4];
    if(!lamps) {
      rect(u-1,v-2,62,63,'#c6b79d');
      rect(u,v,60,58,'#625c51');rect(u+2,v+3,57,54,'#333b35');
      rect(u+3,v+5,55,51,f);
      rect(u,v+56,60,2,'#f5ecdb');rect(u,v+58,60,1.6,'#967e69');
    }
    for(let i=0;i<3;i++)for(const [offset,h]of [[7,11],[21,32]]){
      const x=u+5+17.5*i,y=v+offset;
      if(lamps){
        if([1,3,6].includes(k)){
          rect(x,y,15,h,k===3?'#4f5858':k===6?'#c69157':'#927e56');
          if(k!==3&&offset>10)rect(x,y,15,13,k===6?'#e1bf85':'#c6ae82');
        }
      }else{
        const shade=['#354549','#475d5a','#334a4f','#303c3e','#525a4d','#344143','#465755','#283b3d'];
        rect(x,y,15,h,'#1f3033');rect(x+1,y+1,14,h-2,shade[k]);
        rect(x+2,y+1,13,h*.25,'#697674');
        rect(x-1.6,y,.8,h,'#ccc6ac');
        if(offset>10) {
          if(k===2||k===7)rect(x+1,y+13,13,1.7,'#5d6858');
          if(k===1||k===4||k===6||k===5&&i===1){
            rect(x+1,y+2,12,28,k===6?'#988974':'#878982');
            rect(x+3,y+2,2.4,27,'#bab6a6');rect(x+9,y+2,2,27,'#6a726b');
          } else if((k+i)%4===0) {
            poly('#ada898',x+1,y+1,x+12,y+1,x+5,y+16,x+8,y+31,x+1,y+31);
          }
        }
      }
    }
  }
  // A recessed shopfront and a pair of timber doors. All fasciae are blank.
  for(let k=0;k<2;k++){
    const x=5+k*83;
    if(!lamps){
      rect(x-1,132,80,118,'#decfb8');rect(x+1,134,76,114,'#364643');
      rect(x+3,136,72,110,k?'#5d5142':'#53665f');
      rect(x,247,79,2,'#ede2c9');
    }
    for(let i=0;i<3;i++)for(const [y,h] of [[139,19],[162,k?53:67]]){
      const u=x+5+i*23;
      if(lamps) {
        if(!k||i!==1){
          rect(u,y,20,h,'#635538');rect(u,y,20,h*.36,'#a38959');
        }
      }else{
        rect(u,y,20,h,'#263434');
        rect(u+1,y+2,18,h-3,k?'#374743':'#41565a');
        poly('#5c6b67',u+1,y+2,u+19,y+2,u+19,y+h*.24,u+1,y+h*.42);
        rect(u-1.8,y,1,h,'#b6ab93');
        if(y<150)rect(u+9,y,2,h,'#4c584e');
        else if(!k){
          for(let j=0;j<2;j++){
            const v=203+j*15;
            for(let a=0;a<3;a++){
              const h=4+(i+j+a*2)%6;
              rect(u+2+a*5.7,v-h,4.7,h,['#b99469','#866352','#80634d','#d3c7a3','#7f9fa0'][(i+a+j)%5]);
            }
            rect(u,v,20,1.9,'#75837a');
          }
          rect(u,232,20,11,'#37423c');rect(u+1,234,18,8,'#556c64');
        }else{
          rect(u+9,y,2,h,'#695d49');rect(u,y+16,20,2,'#6c644d');
          rect(u+3,199,1.9,11,'#d5be92');
          rect(u,219,20,24,'#443b33');rect(u+2,221,16,20,'#796958');
        }
      }
    }
  }
  if(lamps)return;
  // A pedestrian crossing symbol and the blue-green street fence.
  rect(170,132,82,80,'#d6e1dc');rect(172,134,78,76,'#224865');
  poly('#faf4e6',211,139,246,205,176,205);
  g.fillStyle='#223443';g.beginPath();g.arc(213,162,4.1,0,2*Math.PI);g.fill();
  poly('#223443',210,166,215,168,211,180,219,187,222,197,218,198,214,190,208,185,202,193,194,197,193,194,200,188,205,177,200,180,196,184,194,181,199,175,206,172);
  poly('#223443',213,167,217,175,224,179,224,183,215,179,211,173);
  for(let i=0;i<5;i++)rect(189+9*i,199,7,2.6,'#263849');
  rect(170,215,82,37,'#455a57');
  for(let i=0;i<10;i++){
    const x=171+i*8;
    rect(x,216,7,35,i%2?'#667c73':'#586d6c');
    rect(x,217,1.5,33,'#829594');
  }
  rect(171,221,80,2,'#324747');rect(171,223,80,1,'#8e9990');
  rect(171,245,80,2,'#2c4241');rect(171,247,80,1,'#91a096');
}
