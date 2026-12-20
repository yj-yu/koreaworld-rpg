// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintDharma:cell===8?paintDharmaEdge:cell===9?paintDharmaGate
    :cell===10?paintTuman:cell===11?paintTumanEdge:cell===12?paintTumanGate
    :cell===13?paintKaegyong:cell===14?paintKaegyongEdge:cell===15?paintKaegyongGate:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Habiro. The plaques and painted panels are drawn stroke by stroke,
// including the old brush shapes, so this cell needs no CJK font.
function paintDharmaTools(g,lamps,bg) {
  g.fillStyle=lamps?'#000':bg;
  g.fillRect(0,0,256,256);
  let seed=22974613;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const dot=(x,y,w,h,c,a=0)=>{
    g.beginPath();
    g.fillStyle=c;
    g.ellipse(x,y,w,h,a,0,2*Math.PI);
    g.fill();
  };
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const path=(c,w,...p)=>{
    g.beginPath();
    g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    if(!w){g.closePath();g.fillStyle=c;g.fill();return;}
    g.strokeStyle=c;
    g.lineWidth=w;
    g.stroke();
  };
  const flower=(x,y,r,c,b,n=8)=>{
    for(let j=0;j<n;j++){
      const a=2*j*Math.PI/n,d=r*.53;
      dot(x+Math.cos(a)*d,y+Math.sin(a)*d,.47*r,.22*r,b,a);
      dot(x+Math.cos(a)*d,y+Math.sin(a)*d,.38*r,.146*r,c,a);
    }
    dot(x,y,r*.27,r*.27,'#81362b');
    dot(x,y,r*.19,r*.19,'#f7d685');
  };
  const dust=(x,y,w,h,n,colors=['#d8d4bf','#9d907c'])=>{
    for(let j=0;j<n;j++)dot(x+rand()*w,y+rand()*h,.23+rand()*.54,.15+rand()*.33,colors[j%colors.length],rand()*6);
  };
  return {dot,rect,path,flower,rand,dust};
}

function paintDharma(g,lamps) {
  const {dot,rect,path,flower,rand,dust}=paintDharmaTools(g,lamps,'#5b3226');
  if(lamps)return;
  const cream='#ecdcbf',pine='#37553a',dark='#402e27';
  const edge=(x,y,w,h,col)=>{
    rect(x-1,y-1,w+2,h+2,cream);rect(x,y,w,h,dark);rect(x+1.2,y+1.2,w-2.4,h-2.4,col);
  };
  // Dragon among clouds on the eastern side of Poryondae.
  edge(4,4,121,65,'#2a4547');
  const wave=(x,y,r,c)=>{
    dot(x,y,r,r*.76,cream);dot(x,y,r*.91,r*.67,c);
    const pts=[];
    for(let j=0;j<19;j++){
      const a=j*.54,v=r*(.05+j*.043);
      pts.push(x+v*Math.cos(a),y+v*.74*Math.sin(a));
    }
    path('#fbecd8',1.22,...pts);
  };
  for(const [x,y,r,c] of [[15,13,9,0],[31,15,12,1],[48,12,9,2],[68,13,9,1],[88,14,11,0],[111,15,11,2],
    [16,30,9,1],[18,54,12,1],[37,57,12,2],[53,58,9,1],[72,56,12,0],[92,58,10,2],[111,55,12,1],[112,33,10,0]])wave(x,y,r,['#567e4d','#932d2a','#468291'][c]);
  const spine=[93,21,102,29,97,41,85,47,71,43,73,32,80,23,72,18,60,20,49,33,40,43,31,39,28,31,35,24];
  for(const [c,w] of [['#231c2c',10.6],['#af2826',9.8],['#477e78',7.2]])path(c,w,...spine);
  for(let i=0;i<spine.length-2;i+=2){
    const dx=spine[i+2]-spine[i],dy=spine[i+3]-spine[i+1],a=Math.atan2(dy,dx);
    for(let j=0;j<4;j++){
      const f=(j+.33)/4;
      const x=spine[i]+dx*f,y=spine[i+1]+dy*f;
      for(let k=-1;k<=1;k++)dot(x-2.16*k*Math.sin(a),y+2.16*k*Math.cos(a),1.12,.8,'#bed6bb',a);
      if(j%2)path('#e95132',0,x+3*Math.sin(a),y-3*Math.cos(a),x+6.4*Math.sin(a)-4*Math.cos(a),y-6.4*Math.cos(a)-4*Math.sin(a),x+3*Math.sin(a)-3*Math.cos(a),y-3*Math.cos(a)-3*Math.sin(a));
    }
  }
  for(const s of [-1,1]){
    path(cream,1.1,41,26,40+4*s,20,40+6*s,15,41+9*s,13);
    path('#c1d4b9',1.1,44,33,46+11*s,34,48+14*s,32,50+15*s,29);
    path('#95342c',0,43,27,38+7*s,17,41+6*s,28,43+10*s,26,46,37);
  }
  dot(43,29,7.1,5.2,'#9c4835');
  dot(41,28,2.5,2.5,cream);dot(41.7,28,1.3,1.3,dark);
  dot(48,30,2.1,2,cream);dot(48.7,30,1.2,1.1,dark);
  path(dark,2,42,33,49,32,52,34,46,38,39,35);
  for(let i=0;i<4;i++)path(cream,0,43+i*2,33,44+i*2,35,45+i*2,33);
  dot(56,34,2.3,2.3,'#ffbe54');
  // The western wall retains a tiger, a waterfall, a pine and a cliff.
  edge(130,4,122,65,'#8f9952');
  path('#e3dfc8',0,132,6,147,6,144,23,140,33,145,41,132,44);
  path('#726f61',0,132,10,138,15,136,31,132,37);
  path('#584538',0,134,41,143,35,156,43,163,66,132,66);
  path('#b78246',0,137,39,142,37,151,45,160,65,149,65);
  path('#553c28',0,238,65,247,65,250,8,234,19,220,12,219,16,236,25);
  path('#533b2c',2.6,240,6,209,14,174,11,160,18);
  for(let i=0;i<48;i++){
    const x=154+rand()*81,y=9+rand()*11;
    dot(x,y,5.4,3.76,'#bdbe6f');dot(x,y+.35,4.9,3.13,pine);
  }
  path('#352529',3.4,217,29,224,22,213,22,214,18);
  dot(201,37,22,9.4,dark,-.46);dot(201,37,20.9,9,'#d79741',-.46);
  for(const [x,y,a]of[[212,42,-.32],[206,40,.13],[189,50,.2],[196,48,-.25]]){
    dot(x,y,3.5,9.3,'#d79946',a);dot(x-8*a,y+8,3.75,1.9,cream);
    for(let i=0;i<3;i++)path(dark,1.1,x-3,y+i*2.6,x,y+.8+i*2.6);
  }
  for(let i=0;i<10;i++){
    const x=188+3.3*i,y=35-i*1.48;
    path(dark,0,x,y,x+1.95,y-.42,x+6+rand()*2,y+8.4+rand()*2.5,x+1.9,y+3.8);
  }
  dot(177,39,2.6,2.6,dark);dot(188,38,2.8,2.8,dark);
  dot(182.6,45,8,8,dark);dot(182.6,45,7,7.5,'#dd9f4a');
  for(let s of [-1,1]){
    dot(182.5+s*3,45,2.6,1.1,dark,-s*.38);
    dot(182.5+s*2.9,45,.75,.72,cream);
    dot(182.5+s*2.4,49,2.7,2,cream,-s*.3);
    for(let j=0;j<3;j++)path(dark,.6,182+s*3,48.5+j*.34,182+s*9,47+j*1.4);
    path(dark,1.2,182,43,182+s*3,41,182+s*5,41);
  }
  dot(182.5,47.5,1.7,.94,dark);
  path(dark,1,182.5,38,182.5,43);
  for(let j=0;j<3;j++){
    const x=5+j*38;
    edge(x,73,34,73,'#91aa75');
    for(let i=0;i<13;i++)dot(x+4+rand()*25,79+rand()*62,1.9,2.6,'#a2b981');
    path('#594432',1.5,x+4,77,x+17,83,x+22,89,x+28,87);
    if(j===0){
      for(let k=0;k<5;k++)dot(x+6+k*4,83+Math.sin(k)*4,3.6,2.4,pine);
      for(const [z,h,s]of[[10,115,1],[21,124,-1]]){
        path('#473837',.85,x+z,h,x+z-1,139,x+z+3,140);
        dot(x+z,h,4.2,10,cream,.35*s);
        dot(x+z-2*s,h+3,2.64,6,'#555650',.42*s);
        path('#f0ebda',1.95,x+z,h-3,x+z+3*s,h-12,x+z+s,h-19);
        dot(x+z+s,h-19,1.7,1.75,dark);
        dot(x+z+s,h-20,1,.88,'#c14535');
        path(dark,.76,x+z+2*s,h-19,x+z+6*s,h-22);
      }
    }else{
      path('#393435',0,x+3,143,x+10,123,x+17,131,x+23,125,x+29,143);
      path('#597176',0,x+8,141,x+11,126,x+16,134,x+20,137,x+23,128,x+26,141);
      for(let i=0;i<5;i++){
        const a=x+8+rand()*16,b=81+i*8.5;
        path(pine,1.3,x+20,135,x+16,117,a,b);
        dot(a-3,b+5,1.7,3.6,pine,-.97);dot(a+4,b+3,1.4,3.7,'#537441',.9);
        flower(a,b,3.5+i*.34,['#902c2a','#efc553','#98578b'][j*i%3],cream);
      }
    }
  }
  // Plaques face outwards. Each group lists characters from left to right.
  // The small artist seals and signatures are deliberately left out.
  const glyphs={
    a:[[42,7,46,19],[14,22,78,21],[22,23,15,60,9,79,3,90],[47,27,24,56],[32,40,66,36],[48,42,86,66],[25,57,30,80],[28,58,67,57,64,73,30,74],[29,66,62,65],[47,45,46,81,53,90,69,91]],
    b:[[47,5,46,20],[47,9,70,9],[17,23,75,21,87,32],[18,22,10,45],[28,32,71,31],[36,26,38,39,67,38],[27,46,23,67],[27,46,72,45,69,66,26,67],[44,46,46,64],[27,55,70,54],[17,76,74,74,70,87,20,88,17,76],[35,77,38,87],[53,76,53,87],[12,92,86,92]],
    c:[[42,5,44,16],[10,22,77,18,70,51],[13,22,18,51],[26,30,55,26,28,44,61,41],[26,27,55,43],[28,50,12,66,25,89],[25,52,35,72],[45,55,77,88],[69,61,47,85]],
    d:[[46,7,47,37],[19,15,72,14],[24,28,66,26],[18,36,77,35],[7,47,82,45,85,55],[10,46,8,57],[39,51,28,66,65,63,59,58],[46,68,46,88],[22,77,68,74],[10,91,83,89]],
    e:[[8,13,16,24],[5,38,19,36,13,66,7,76,17,71,39,87,77,92],[31,10,77,9],[42,5,43,19],[62,4,60,18],[30,28,74,26,70,52,33,53,30,28],[32,40,71,39],[51,20,52,76],[27,63,77,62]],
    f:[[43,6,48,15],[11,21,79,20,82,31],[13,21,8,31],[17,32,39,31],[29,32,28,52],[18,43,38,41],[15,54,40,50],[52,29,47,44],[52,34,76,31,72,49,49,51],[54,42,71,41],[28,60,65,58,64,78,30,79,28,60],[30,70,64,68],[36,84,13,92],[56,84,81,94]],
    g:[[11,88,14,10,34,8,33,31,14,32],[15,20,32,20],[49,30,49,10,74,8,79,90,67,88],[51,20,74,19],[51,30,72,29],[26,49,36,39,53,41,25,63],[32,45,61,62],[29,65,55,64,54,78,31,79,29,65]],
    h:[[26,9,62,7,62,34,25,36,26,9],[27,21,62,19],[23,42,11,61],[22,52,71,49],[41,41,42,87],[23,68,64,65],[8,90,82,87]],
    i:[[10,51,76,30],[40,10,39,68,49,83,68,84,78,67]],
    j:[[12,42,12,85,77,80,77,40],[43,11,44,81]],
    k:[[13,9,19,20],[5,31,29,29,6,60],[20,50,18,90],[21,50,30,62],[38,22,41,70],[41,25,76,23,74,60,41,62],[42,43,73,41],[55,7,57,93]]
  };
  for(const [n,word] of ['abc','def','ghi','gkj'].entries()){
    const y=[72,121,170,213][n],h=n<2?45:39;
    rect(117,y,136,h,n===0?'#682f27':'#b45139');
    rect(120,y+3,130,h-6,'#372823');
    for(let i=0;i<12;i++)for(let j=0;j<2;j++){
      const b=y+2+j*(h-4);
      if(n<2)flower(124+i*11,b,2.52,i%2?'#d59758':'#26706c',cream,7);
      else dot(124+i*11,b,.71,.74,dark);
    }
    for(let i=0;i<3;i++)for(const line of glyphs[word[i]]){
      const pts=line.map((v,k)=>k%2?y+5+v*(h-10)/100:125+41*i+v*.421);
      const w=[3.2,2.98,2.59,2.56][n];
      path('#ffefd3',w,...pts);
      for(let j=0;j<pts.length;j+=2)dot(pts[j],pts[j+1],w*.54,w*.43,'#ffefd3',-.24);
    }
  }
  for(let i=0;i<2;i++){
    const x=4+35*i;
    rect(x,150,33,102,'#49382e');
    rect(x+2,153,29,i?94:84,i?'#776f56':'#b5ac94');
    for(let j=0;j<8;j++)rect(x+3+j*3.56,152,1.04,i?97:88,'#342e24');
    for(let j=0;j<5;j++)for(const y of [154,189,220]){
      if(i&&y!==189)continue;
      rect(x+1,y+j*3.41,31,1,'#352f25');
    }
    if(i){
      rect(x+1,152,31,34,'#615c46');
      rect(x+1,209,31,41,'#615c46');
      for(let k=0;k<2;k++)rect(x+11+k*10,153,.72,96,'#463e2d');
    }else{
      for(let k=0;k<2;k++)wave(x+10+k*13,244,5.8,'#37676e');
      flower(x+16.5,243.8,6.2,'#af3c25','#e1a55f');
    }
  }
  rect(75,150,38,102,'#eae4d2');
  for(let i=0;i<6;i++)rect(77+i*6,150,.53,102,'#a89578');
  dust(76,152,36,97,133,['#e2d9ca','#d8cebb']);
}

// Section of eight overlapping tile runs, lotus rafter ends, diagonal
// bands on the purlins, fine combed soffit boards and faded red planking.
function paintDharmaEdge(g,lamps) {
  const {dot,rect,path,flower,rand,dust}=paintDharmaTools(g,lamps,'#723f30');
  if(lamps)return;
  rect(0,0,256,108,'#535350');
  for(let i=0;i<9;i++){
    const x=4+i*31;
    for(let j=0;j<5;j++){
      const y=5+j*20;
      if(i<8){
        rect(x,y,32,19,['#bbbab0','#c1beb0','#b9b6ad','#b2b2a6'][(i+j*5)%4]);
        rect(x+23,y,7,18,'#868781');rect(x+22,y,2,18,'#95948b');
        path('#474845',1.9,x,y+17,x+12,y+20,x+23,y+18,x+31,y+17);
        path('#d8d7ce',1.3,x+2,y+15,x+14,y+17,x+27,y+16);
      }
      rect(x-5,y-1,12,20,'#70706a');rect(x-3,y-1,7,20,'#918f84');
      rect(x-1,y-1,5,20,'#c8c6be');rect(x+2,y-1,2,20,'#e4e2d9');
      path('#555854',1.3,x-5,y+19,x-2,y+17,x+4,y+17,x+7,y+19);
      path('#d2d3cb',1,x-5,y+17,x-3,y+15,x+4,y+15,x+7,y+17);
      if(rand()>.69)dot(x+rand()*12,y+rand()*14,1.2,1.6,'#808267');
    }
  }
  dust(3,4,248,99,1220,['#d2d0c1','#8a8981','#a0a290','#acaba5']);
  rect(0,108,256,29,'#642c26');
  rect(0,111,256,20,'#316254');
  rect(0,113,256,16,'#7b3628');
  for(let i=0;i<12;i++){
    const x=14+i*20.67;
    rect(x-9,113,18,16,i%2?'#436f5f':'#805437');
    flower(x,121,7.22,i%2?'#bd402f':'#145755','#f4c895');
    path('#b74b32',.94,x-9,130,x+9,130);
  }
  rect(0,132,256,1.5,'#ebc18c');
  rect(3,138,92,39,'#5b7850');
  for(const [i,c]of ['#cfc493','#22332f','#ebcc89','#994535','#63362c','#d78746','#214844','#327073','#254d51','#ebc370','#862a25'].entries()){
    const x=18+i*6;
    path(c,0,x,138,x+8,138,x+13,145,x+16,149,x+17,157,x+13,164,x+11,177,x+3,177,x+5,165,x+9,157,x+8,148);
  }
  flower(69,158,14.5,'#a63929','#f2c28c',6);
  rect(98,138,36,39,'#865035');
  dot(116,157.6,17.5,17.4,'#e3c99c');dot(116,157.6,16,16,'#24534a');
  flower(116,157.5,15.41,'#bd3e30','#f3d16a',8);
  rect(136,138,118,39,'#6b4934');
  rect(137,140,116,34,'#e8af73');
  rect(139,141,112,32,'#385945');
  rect(142,144,106,26,'#77352b');
  for(const s of [-1,1]){
    const x=195+s*31;
    for(let j=0;j<3;j++){
      const a=x+s*j*5,c=['#e3b265','#176569','#cc6a36'][j];
      path(c,0,a,145,a+4*s,145,a+10*s,156,a+5*s,170,a-1*s,170,a+3*s,157);
    }
    dot(x-14*s,157,12,8.4,'#2e6555');flower(x-14*s,157,7.1,'#c44632','#ebb66f');
    dot(x+7*s,157,4.5,5,'#224448');
    dot(x+7*s,157,3,3,'#edbe76');
  }
  flower(195,157,10.78,'#81402f','#e4cb86');
  for(let i=0;i<2;i++){
    const x=3+73*i;
    rect(x,179,70,74,i?'#b84536':'#a9784f');
    for(let j=0;j<8;j++){
      const a=x+9*j,b=180+rand()*7;
      rect(a,180,1.09,73,i?'#7f352b':'#6d4731');
      rect(a+1.62,181,.69,70,i?'#ca624b':'#cc9560');
      for(let k=0;k<5;k++){
        const l=a+rand()*7;
        path(i?'#a43f32':'#976744',.54,l,b+rand()*15,l+.52,b+31,l+rand()*2,b+60+rand()*5);
      }
    }
  }
  rect(149,178,55,55,'#c17e43');rect(151,180,51,51,'#3b4e49');
  rect(154,183,45,45,'#974735');
  for(const x of[159,193])for(const y of [188,222])flower(x,y,5.83,'#549575','#f3c37e');
  dot(176,205,18.9,18.9,'#344d42');flower(176,205,17.32,'#bc453a','#f4ba76',10);
  flower(176,205,8.2,'#147268','#f9e3a6');
  rect(206,178,49,78,'#8eaa72');
  rect(208,178,2,78,'#354334');rect(212,178,2,78,'#f1ddbb');
  rect(246,178,2,78,'#f6dbb4');rect(249,178,2,78,'#974735');
  for(let i=0;i<60;i++)rect(214+rand()*30,180+rand()*40,.5,rand()*23,i%2?'#779362':'#a7b882');
  // The title of the small information panel. Other copy is omitted.
  rect(148,234,57,20,'#ece4d3');
  for(const p of [[150,241,158,241],[154,238,154,240],[160,238,160,250],[160,243,163,243],
    [165,238,165,249,171,249,171,238],[165,243,171,243],[174,237,174,250],
    [177,238,186,238,186,242,177,242,177,245,186,245],[181,245,181,249],[175,249,188,249],
    [198,237,198,244],[198,241,202,241],[191,245,198,245,198,249,191,249,191,245]])path('#382c24',1.45,...p);
  for(const [x,y,r] of [[154,246,3.25],[193,240.5,3.16]]){
    dot(x,y,r,r,'#382c24');
    dot(x,y,r-1.54,r-1.54,'#ece4d3');
  }
}

function paintDharmaGate(g,lamps) {
  const {dot,rect,path,rand,dust}=paintDharmaTools(g,lamps,'#645749');
  if(lamps)return;
  // Rubble bonded with small pebbles between uneven beds of larger stones.
  rect(0,0,128,114,'#6c6255');
  const rock=(x,y,w,h,k)=>{
    const p=[];
    for(let i=0;i<9;i++){
      const a=i*Math.PI/4.5,r=.76+rand()*.34;
      p.push(x+w*Math.cos(a)*r,y+h*Math.sin(a)*r);
    }
    path('#514f46',0,...p.map((q,i)=>i%2?q+1:q+1.4));
    path(['#bfb9a3','#a9aa9d','#ae9f89','#c3beac','#a79c8c'][k%5],0,...p);
    path('#dad2bb',1.3,...p.slice(10),p[0],p[1]);
    path('#867d6d',1.1,...p.slice(2,10));
    if(k%3===0)path('#8a806e',.68,x+w*.12,y-h*.77,x-.24*w,y-h*.32,x,y+h*.4);
  };
  for(let j=0;j<5;j++){
    const y=14+j*21.4;
    for(let i=0;i<4;i++){
      const x=15+i*31+(j%2?6:0);
      rock(x,y,14+rand()*2,8.6+rand()*2.4,j*12+i);
      if(i)rock(x-15,y+7,4,3.7,j*7+i+3);
    }
  }
  dust(2,2,123,110,1100,['#8a7e6c','#9d917f','#c4bba9','#dfd2bb']);
  rect(129,0,127,114,'#afafa2');
  for(let j=0;j<146;j++){
    const x=136+rand()*106,y=8+rand()*94;
    dot(x,y,2+rand()*8,1+rand()*5,['#a39f91','#b1b39f','#aaa79e','#bbbdaf'][j%4],rand()*3);
  }
  for(let i=0;i<14;i++){
    const x=134+rand()*83,y=2+rand()*85;
    path(i%2?'#9d9885':'#b7b4a6',.77,x,y,x+8,y+3,x+6,y+9,x+17,y+12,x+24,y+26);
  }
  dust(132,3,118,106,2014,['#9d9586','#cbc8b5','#8d897b','#c9c6b9']);
  // Dense pine sprays, deciduous canopies, bark and a gravel-bottomed burn.
  for(const [x,y,w,h]of[[2,116,114,78],[166,188,88,66]]){
    rect(x,y,w,h,'#56704b');
    for(let j=0;j<214;j++)dot(x+3+rand()*(w-6),y+4+rand()*(h-8),rand()*4+2,rand()*3+1.3,['#304f3f','#425739','#65794f','#7f895a'][j%4],rand()*Math.PI);
    if(x===2)for(let j=0;j<52;j++){
      const a=x+7+rand()*(w-15),b=y+8+rand()*(h-16);
      path('#475842',1.3,a-3,b+6,a-1,b+1,a+3,b-4);
      for(let c=0;c<9;c++){
        const v=c*.7;
        path(c%2?'#819267':'#658260',.72,a,b,a+6*Math.cos(v),b+4*Math.sin(v)-2);
      }
    }
  }
  rect(118,116,45,139,'#775748');
  for(let i=0;i<107;i++){
    const x=120+rand()*39,y=118+rand()*111,w=rand()*2;
    path(['#9f8165','#433a30','#584337','#89664e'][i%4],1.1+w,x,y,x+2,y+6,x-.6,y+13,x+w,y+22);
  }
  rect(165,116,91,68,'#47716b');
  for(let j=0;j<334;j++){
    const x=170+rand()*78,y=120+rand()*60;
    dot(x,y,rand()*4.4+1,rand()*2+1,['#4d756a','#667f74','#456261','#5a6e66'][j%4],rand()*.4);
    if(j%4===1)path('#a2b6a2',.57,x-2,y,x,y-.8,x+3,y);
  }
  rect(2,197,114,58,'#c8b392');
  dust(4,198,109,52,1493,['#947e66','#c9bd9e','#d5c6a4','#aa957a']);
}

// Small original landscapes for the outdoor boards and gallery windows.
// Each painting has a white mount and an aged gold edge at model scale.
function paintTuman(g,lamps) {
  if(lamps)return;
  g.fillStyle='#f4efdd';
  g.fillRect(0,0,256,256);
  const clay='#994933', white='#fff8d9', pine='#1b5145', night='#233e51', ochre='#edbf58';
  for(let i=0;i<14;i++){
    const wide=i<6;
    const X=wide?4+84*(i%3):4+63*((i-6)%4);
    const Y=wide?4+53*Math.floor(i/3):110+72*Math.floor((i-6)/4);
    const w=wide?78:57,h=wide?47:66;
    const x=v=>X+w*Math.max(0,Math.min(1,v/100));
    const y=v=>Y+h*Math.max(0,Math.min(1,v/100));
    const poly=(c,...p)=>{
      g.fillStyle=c;
      g.beginPath();
      g.moveTo(x(p[0]),y(p[1]));
      for(let n=2;n<p.length;n+=2)g.lineTo(x(p[n]),y(p[n+1]));
      g.fill();
    };
    const stroke=(c,width,...p)=>{
      g.strokeStyle=c;
      g.lineWidth=width;
      g.beginPath();
      g.moveTo(x(p[0]),y(p[1]));
      for(let j=2;j<p.length;j+=2)g.lineTo(x(p[j]),y(p[j+1]));
      g.stroke();
    };
    const dot=(a,b,r,c)=>{
      g.fillStyle=c;
      g.beginPath();
      g.arc(x(a),y(b),r,0,2*Math.PI);
      g.fill();
    };
    const sky=(a,b)=> {
      g.fillStyle=a;
      g.fillRect(X,Y,w,h);
      for(let k=0;k<7;k++){
        const j=k*13;
        if(k%2===0)poly(b,0,j+8,32,j+9,44,j+5,64,j+7,83,j+3,100,j+4,100,j+7,67,j+9,18,j+11,0,j+11);
      }
    };
    const peak=(a,b)=> {
      poly(a,0,43,14,29,19,33,29,24,39,30,53,14,59,20,64,16,74,23,85,21,100,31,100,71,0,65);
      poly(b,0,47,16,36,31,44,41,38,49,44,62,32,72,36,87,29,100,38,100,72,0,72);
    };
    const blossom=(u,v,r,c,b)=>{
      for(let n=0;n<7;n++){
        const a=n*2*Math.PI/7;
        const t=8.17*r;
        dot(u+t*Math.cos(a),v+t*Math.sin(a),3.4*r,n%3===0?b:c);
      }
      dot(u,v,3.45*r,b);dot(u,v,1.65*r,ochre);
      stroke('#aa6834',.51,u-2*r,v+2*r,u+4*r,v-r);
    };
    const wing=(u,v)=>stroke(night,.63,u-5,v-2,u-2,v-2.4,u,v+1,u+2,v-3,u+5,v-5);
    const fir=(u,v,r,col)=>{
      stroke('#463f31',1,u,v,u-.35*r,v-r,u+.05*r,v-r*4);
      for(let k=1;k<6;k++){
        const f=1.5-k*.17;
        poly(col,u-r*f,v-k*.7*r,u+.07*r,v-k*.7*r-1.7*r,u+r*f,v-r*k*.72,u+r*.15,v-r*k*.59);
      }
    };
    const sea=(c,y0)=>{
      poly(c,0,y0,100,y0,100,100,0,100);
      for(let k=0;k<30;k++){
        const u=(k*23+i*7)%95,v=y0+((k*11)%(99-y0));
        stroke(k%3?white:'#1c5768',.44,u,v,u+5+k%7,v-.97);
      }
    };
    if(i===0) {
      sky('#86b7d9','#d9e4d9');peak('#7598ac','#4f7769');
      poly('#dcece2',28,25,37,27,53,14,60,20,64,16,77,26,65,22,59,25,52,21,41,31);
      sea('#36818a',45);
      poly('#36524a',0,58,16,54,39,69,65,74,50,83,0,87);
      poly('#aaa16a',0,82,36,73,52,75,65,94,100,96,100,100,0,100);
      for(let j=0;j<7;j++)fir(6+j*7,77+j,10-j%3,pine);
    } else if(i===1){
      sky('#b2d7df',white);peak('#60939b','#4e7661');
      poly('#d5b94d',0,47,100,43,100,100,0,100);
      for(let j=0;j<13;j++){
        const n=4+7.5*j;
        poly(j%2?'#64a058':'#235d44',34+j*2,47,n+8,100,n,100);
      }
      for(let j=0;j<5;j++){
        const u=13+11*j;
        poly(white,u,43,u+8,43,u+8,50,u,50);
        poly(j%2?clay:night,u-1,44,u+2,39,u+9,40,u+10,44);
      }
    } else if(i===2){
      sky('#eb9472','#ffd68e');dot(29,30,7,white);
      poly('#c47154',0,53,12,45,31,49,46,41,67,47,89,37,100,39,100,100,0,100);
      sea('#bf6754',54);
      for(let j=0;j<8;j++)stroke(ochre,1.4,21+j%4,55+j*6,39-j*.42,56+j*6);
      poly('#414348',100,24,89,23,83,39,76,36,74,60,65,54,63,67,52,75,66,80,100,74);
      for(let j=0;j<4;j++){
        const u=12+j*12,v=73+j%2*10;
        poly(night,u-4,v,u+6,v-1,u+4,v+3,u-2,v+4);
        poly(white,u,v-2,u,v-17,u+4,v-3);
      }
      wing(52,19);wing(63,24);
    } else if(i===3){
      sky('#bad8df','#e9f2e5');sea('#427995',44);
      poly('#344e64',0,24,20,20,25,41,33,44,32,61,0,76);
      for(let n=0;n<5;n++){
        const a=36+n*9,b=26+(n*19)%23;
        poly(n%2?'#686761':'#394657',a,b,a+7,b-2,a+10,66,a-1,68);
        poly('#aaa280',a,b,a+2,b,a+4,64,a+1,67);
        stroke(white,1,a-1,68,a+3,66,a+9,67);
      }
      poly(pine,0,85,19,77,32,86,62,91,71,82,100,79,100,100,0,100);
      fir(14,90,11,pine);wing(72,18);
    } else if(i===4){
      sky('#9fbfd6','#e8f2ea');peak('#7b93a1','#4e6c6d');
      poly(white,0,41,12,34,33,45,53,42,78,47,100,40,100,100,0,100);
      poly('#3478a0',37,49,83,48,42,56,71,63,36,72,56,100,15,100,29,70,60,62,26,57);
      for(let j=0;j<5;j++)fir(5+j*6,64-j,6+j%2,night);
      for(let j=0;j<8;j++)fir(64+j*4,79+j,7+j%4,pine);
    } else if(i===5){
      sky('#f4d491','#fff1bf');peak('#b56942','#ab5035');
      sea('#7c9e96',48);
      poly('#475343',0,87,12,73,28,71,45,63,66,67,82,82,100,82,100,100,0,100);
      for(let n=0;n<4;n++)stroke(clay,1.9,36+n*8,43,36+n*8,69);
      poly('#263f43',25,39,36,41,48,26,59,41,72,38,66,47,31,47);
      poly('#a8a789',37,38,49,27,55,36);
      stroke(ochre,1,32,53,65,53);
      fir(16,85,12,pine);fir(79,81,10,pine);
    } else if(i===8||i===12) {
      sky(i===8?'#90bec3':'#d3cec2',white);sea(i===8?'#31809d':'#707d88',54);
      poly(night,0,46,21,32,40,43,62,34,100,49,100,54,0,54);
      if(i===8){
        for(const u of [33,74]){
          poly(night,u-12,72,u+18,71,u+10,77,u-5,77);
          poly(white,u-2,68,u-4,27,u+14,67);
          poly('#d8964c',u-5,39,u-18,67,u-6,68);
        }
      }else{
        stroke('#473d37',2,5,99,30,68,21,46,42,24);
        for(let j=0;j<6;j++)fir(4+j*7,93-j%2*7,8+j%3,pine);
      }
      wing(68,16);wing(45,19);
    } else {
      const [paper,a,b]=({
        6:['#d0d9be','#cf4050','#ffaaa1'],7:['#74a3a5',white,'#d9e7e1'],
        9:['#f8dfb8','#da4d26','#ffbc45'],10:['#f3e1cc','#e97083','#ffd0c2'],
        11:['#346769','#f6ce63','#e36c46'],13:['#9cc38d','#f9e1de','#fff8ed']
      })[i];
      sky(paper,paper);
      for(let j=0;j<5;j++) {
        const u=14+(23*j+i*11)%69,v=20+(j*29+i)%49;
        stroke(j%2?pine:'#3c5b43',.98,41+j*2,100,u*.53+23,v+13,u,v);
        const sign=u<51?1:-1;
        poly(j%2?'#628740':'#396348',u,v+14,u+sign*10,v+8,u+sign*21,v+12,u+sign*17,v+19);
        poly('#537e50',u,v+16,u-sign*10,v+12,u-sign*16,v+14,u-sign*8,v+20);
        blossom(u,v,.81+j%3*.12,a,b);
      }
      for(let k=0;k<6;k++) {
        const u=12+k*16;
        poly(k%2?'#74854b':'#34523e',41,100,u-3,94,u,83,u+7,94,60,100);
      }
    }
  }
}

// Six bays. The central panes stay dark behind pale linen or blue blinds.
// Only the areas below the transom emit warm or cool light after dusk.
function paintTumanEdge(g,lamps) {
  const r=(x,y,w,h,c)=>{
    g.fillStyle=c;
    g.fillRect(x,y,w,h);
  };
  r(0,0,256,256,lamps?'#000000':'#36535a');
  for(let i=0;i<6;i++){
    const x0=2+84*(i%3),y0=2+126*Math.floor(i/3),entry=i===2||i===4,warm=i===3||i===4;
    const q=(x,y,w,h,c)=>r(x+x0,y+y0,w,h,c);
    const shade=lamps?'#04070a':'#3b5860',shine=lamps?'#101113':'#edf0da',
      base=lamps?'#080b0e':'#bbccc3',wood=lamps?'#060806':'#9aaca0';
    q(0,0,82,124,shade);
    q(1,1,80,122,base);
    q(2,2,78,120,shine);
    q(3,3,76,118,wood);
    const surface=(left,top,w,h,transom,side)=>{
      const bright=!transom&&(warm||i===0&&side===0||i===2);
      const a=lamps?bright?warm?'#c8935a':'#7b9187':'#04090d':
        transom?'#273e4b':warm?'#97a6a1':'#446274';
      const b=lamps?bright?warm?'#836747':'#375554':'#010204':
        transom?'#182d39':warm?'#5c746f':'#203746';
      q(left,top,w,h,b);
      q(left+.88,top+1.4,w-1.8,h*.59,a);
      if(transom) {
        if(!lamps){
          q(left+.79,top+.76,w-1.58,2.28,'#101f2a');
          q(left+1.81,top+2.44,1.54,h-3.23,'#65818b');
        }
        return;
      }
      if(!entry){
        const cap=left+1.7;
        for(let j=0;j<6;j++){
          const s=j*4.34;
          const c=lamps?!bright?'#030607':warm?'#d99753':'#71807a':
            warm?'#b9bfb2':i===1?'#3c5d75':'#788f9c';
          const d=lamps?!bright?'#06080d':warm?'#93713f':'#415a56':
            warm?'#7a948e':'#35566d';
          const stride=side===1?4.94:4.29;
          q(cap+s,top+5.1,stride,h-10-j%4,c);
          q(cap+s,top+5.1,1.59,h-12,d);
        }
        q(left+1,top+1,w-2,4,lamps?'#0d1218':'#234055');
      }else{
        q(left+1.5,top+h*.8,w-3,h*.2,wood);
        q(left+3.5,top+h*.8+2,w-7,h*.2-4,base);
        q(left+5,top+h*.8+3,w-10,h*.2-6,shade);
        q(left+6.7,top+h*.8+4,w-13,h*.2-8,wood);
        q(left+1.5,top+h*.33,w-3,1.8,shine);
        q(left+1.5,top+h*.77,w-3,1.24,base);
      }
      if(!lamps) {
        const o=side?1.3:2.2;
        q(left+o,top+2.47,1.03,h*.69,'#adc1c3');
        q(left+w-1.63,top+2.47,.81,h*.70,'#1a393f');
      }
    };
    for(let j=0;j<2;j++){
      surface(4+38*j,4,36,24,true,j);
      surface(4+38*j,33,36,85,false,j);
    }
    q(39,3,1.21,116,base);
    q(40.21,3,1.42,116,shine);
    q(3,28,76,2.82,shine);
    q(3,31,76,1.29,shade);
    q(3,118,76,2.57,base);
  }
}

// Cast plaster, stonework and scored paving. The tiny drawings use the
// same simple curves that appear as raised geometry on the slanting wall.
function paintTumanGate(g,lamps) {
  if(lamps)return;
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(c,w,...p)=>{
    g.strokeStyle=c;
    g.lineWidth=w;
    g.beginPath();
    g.moveTo(p[0],p[1]);
    for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
    g.stroke();
  };
  const p=(c,...a)=>{
    g.fillStyle=c;
    g.beginPath();
    g.moveTo(a[0],a[1]);
    for(let j=2;j<a.length;j+=2)g.lineTo(a[j],a[j+1]);
    g.fill();
  };
  const point=(x,y,r,c)=>{
    g.fillStyle=c;
    g.beginPath();
    g.arc(x,y,r,0,2*Math.PI);
    g.fill();
  };
  const h='#b5e1bb',v='#679d82',l='#94c5a5',s='#407663',w='#def2d6';
  r(0,0,256,256,l);
  r(1,1,126,124,'#b4b1a8');
  for(let u=0;u<3;u++)for(let b=0;b<3;b++){
    const x=2+41*u,y=2+40*b;
    r(x,y,40.49,39.74,'#e8dfc9');
    r(x+.599,y+.748,39.9,38.9,['#cfcabb','#d3ccbf','#d0c8ba'][(u*2+b)%3]);
    for(let j=0;j<7;j++)r(x+2.63+j*5.39,y+1.2,.27,37.7,'#c6bdad');
  }
  let n=67;
  const rand=()=>((n=n*16807%2147483647)/2147483647);
  for(let i=0;i<297;i++)r(3+121*rand(),3+118*rand(),.33+.83*rand(),.6,i%3?'#beb8ab':'#e5dbce');
  r(129,1,28,124,'#77b198');
  for(let i=0;i<6;i++){
    const t=i*19.64+4;
    p(v,142,t,154,t+9.69,142,t+19.38,131,t+9.69);
    p(h,142,t+2.44,152,t+9.76,142,t+17.06,133,t+9.76);
    p(s,142,t+5.4,149,t+9.76,142,t+13.33,136,t+9.76);
    p(l,142,t+6.2,148,t+9.84,142,t+12.86);
    line(w,.99,133,t+9.5,142,t+2.44,152,t+9.76);
  }
  const flower=(x,y,a)=>{
    for(let j=0;j<8;j++){
      const dx=Math.sin(j*Math.PI/4)*a,dy=Math.cos(j*Math.PI/4)*a;
      point(x+dx+1.1,y+dy+1.54,a*.59,s);
      point(x+dx,y+dy,a*.56,h);
      point(x+dx-.6,y+dy-.74,a*.32,w);
    }
    point(x,y,.86*a,v);point(x-.8,y-.7,.56*a,h);
  };
  for(const u of [-1,1]) {
    const x=205;
    p(v,x,42,x+u*20,26,x+u*41,34,x+u*39,43,x+u*22,36);
    p(h,x,38,x+u*20,23,x+u*40,32,x+u*37,40,x+u*24,31);
    point(x+u*25,28,5.2,v);
    point(x+u*24-1,27,3.3,w);
    line(w,1.84,x+u*8,31,x+u*19,19,x+u*31,20,x+u*36,27);
  }
  flower(205,21,9.7);
  r(156,52,99,65,'#64ac91');
  for(const a of [-1,1]){
    const x=205;
    line(s,5.1,x,87,x+a*20,81,x+a*35,90,x+a*33,99,x+a*20,104);
    line(l,5.6,x,84,x+a*20,79,x+a*35,86,x+a*33,96,x+a*20,100);
    point(x+a*23,93,4.97,h);
    p(v,x,86,x+a*12,102,x+a*9,107,x,101);
    p(h,x,83,x+a*11,98,x+a*8,103,x,96);
    p(l,x+a*28,82,x+a*39,79,x+a*45,88,x+a*37,88);
  }
  flower(205,71,8.6);
  r(1,127,126,48,'#8fd0af');
  const band=(col,width,off)=>{
    const r=[];
    for(let k=0;k<=24;k++){
      const a=k*Math.PI/24;
      r.push(64-55*Math.cos(a),135+off+31*Math.sin(a));
    }
    line(col,width,...r);
  };
  band(s,3.31,2.3);band(h,3.84,0);
  point(7,132,2.2,w);point(121,132,2.2,w);
  point(6,165,2.4,h);point(122,165,2.4,h);
  r(1,176,126,78,'#555952');
  r(5,181,118,68,'#8d9287');
  r(6,182,116,66,'#686b65');
  for(let i=0;i<10;i++){
    const x=11.52+i*10.74;
    r(x,190,5.22,46.31,'#393d3b');
    r(x,190,1.26,45.9,'#b5ac94');
  }
  for(let k=0;k<4;k++)point(8.84+k%2*109,186+55*Math.floor(k/2),1.83,'#c5c2af');
  r(128,128,63,125,'#89bb9e');
  p(v,137,247,130,182,140,140,156,134,189,147,184,235,155,248);
  p(h,132,245,137,160,147,141,160,135,162,162,147,195,155,238);
  p(l,145,195,155,163,161,149,177,135,187,163,184,233,163,244);
  line(w,2.5,144,223,149,178,160,158,174,146);
  r(191,125,63,67,'#86bb9f');
  p(v,192,160,222,130,251,160,222,190);
  p(h,194,157,222,131,248,157,222,184);
  p(l,200,157,222,138,243,157,222,177);
  flower(222,157,9.9);
  r(191,193,62,62,'#999c90');
  for(let k=0;k<246;k++)r(192+57*rand(),194+55*rand(),.84+rand(),.49+rand(),k%2?'#bab6a5':'#7b7f73');
}

// Original hand-drawn materials for Mokchong, keyed to the gate, the hall
// and the stele shelter. The title on the stone follows NRICH record 1796.
function kaegyongBrush(g,seed) {
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const shade=(x,y,w,h,a,b,across=false)=>{
    const s=g.createLinearGradient(x,y,x+(across?w:0),y+(across?0:h));
    s.addColorStop(0,a);s.addColorStop(1,b);
    rect(x,y,w,h,s);
  };
  function line(x,y,pts,color,width=1,fill=null) {
    g.beginPath();g.moveTo(x,y);
    for(let j=0;j<pts.length;j+=2)g.lineTo(x+pts[j],y+pts[j+1]);
    if(fill){g.closePath();g.fillStyle=fill;g.fill();}
    if(width){g.lineWidth=width;g.strokeStyle=color;g.stroke();}
  }
  function dot(x,y,r,c){
    g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();
  }
  const flower=(x,y,r)=>{
    dot(x,y,r,'#281910');dot(x,y,.92*r,'#ffd991');
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      dot(x+Math.cos(a)*r*.57,y+Math.sin(a)*r*.57,r*.28,'#a63b21');
      dot(x+Math.cos(a)*r*.54,y+Math.sin(a)*r*.54,r*.145,'#f58544');
    }
    dot(x,y,r*.29,'#414b45');dot(x,y,r*.14,'#efc551');
  };
  const grit=(x,y,w,h,n,strength=.22)=>{
    for(let i=0;i<n;i++)rect(x+w*rng(),y+h*rng(),.38+rng(),.36+rng(),
      (rng()<.46?'rgba(37,20,12,':'rgba(255,250,230,')+strength+')');
  };
  const ink=(s,x,y,h,w,c)=>{
    g.font='600 '+h+'px "Noto Serif CJK KR","Noto Serif CJK JP","Batang",serif';
    g.textBaseline='middle';g.textAlign='center';g.fillStyle=c;g.fillText(s,x,y,w);
  };
  return {rng,rect,shade,dot,line,grit,flower,ink};
}

// Painted beam ends, diamond transom, lattice door, weathered shutters,
// the white loop motif of the hall posts and the pink lime panels.
function paintKaegyong(g,lamps){
  if(lamps)return;
  const {rect,shade,line,flower,grit,rng,dot}=kaegyongBrush(g,528);
  const pine='#32675b',mint='#8db69a',jade='#417862',pink='#ba4624';
  const iron='#2c2520',gold='#eac770',ivory='#ffedbd';
  rect(0,0,256,256,'#442922');
  rect(0,0,256,52,pine);rect(0,53,256,33,'#763529');
  for(const y of [4,42,56,80]){
    for(const [i,c]of [iron,ivory,'#c55b30',iron].entries())rect(1,y+i,254,1,c);
  }
  rect(8,10,240,30,mint);rect(9,11,238,28,iron);
  rect(10,12,236,26,jade);
  line(60,15,[34,0,45,5,92,5,103,0,135,0,135,20,103,20,92,15,45,15,34,20,0,20],gold,1.4,'#6f3523');
  for(const s of [-1,1]){
    g.save();if(s<0){g.translate(256,0);g.scale(-1,1);}
    for(const [i,c]of [iron,gold,pine,ivory,pink,'#314060','#e99035',iron].entries()){
      line(72+i*2.6,9,[4,5,0,5,4,11,0,11,6,16,0,21,4,21,0,27,4,27,0,32],c,2.8);
    }
    for(const i of [1,-1]){
      g.save();g.translate(42,25);g.scale(i,1);
      for(const t of [1,-1]){
        g.save();g.scale(1,t);
        line(0,0,[12,-3,19,-13,29,-10,23,-2,15,-2,13,-6,29,-4,33,0],iron,1.3,pink);
        line(4,-1,[15,-9,21,-8,19,-5,16,-6],ivory,1.25);
        g.restore();
      }
      g.restore();
    }
    flower(42,25,12);flower(10,25,6.4);
    g.restore();
  }
  for(let i=0;i<8;i++){
    const x=4+31*i;
    rect(x,60,31,20,pine);
    line(x,63,[5,0,15,-4,26,0,31,0,26,5,15,12,6,5,0,0],iron,1.5,mint);
    line(x+1,78,[8,-8,19,-8,29,0],gold,1.4,'#973f28');
    flower(x+15.5,69,8.3);
  }
  grit(0,0,255,86,2050,.16);
  // Lattice with narrow bands at the base, waist and head.
  rect(1,89,51,132,'#788c82');rect(3,91,47,127,'#c0cebb');
  shade(6,94,41,100,'#4c655f','#304645',true);
  for(let i=0;i<13;i++)rect(7+i*3.2,94,.84,100,'#a9b7a9');
  for(const x of [7,26,45])rect(x,94,1.35,101,'#ced3c5');
  for(const y of [102,142,186]){
    rect(6,y-1,41,4,'#a5b6ac');
    rect(6,y,41,1.25,'#d7ddd1');
    for(let x=8;x<47;x+=5)rect(x,y-1,1.1,3,'#5f736a');
  }
  rect(6,197,41,18,'#9b3928');
  line(10,205,[4,-4,8,-3,15,-6,23,-3,27,-4,32,0,28,4,21,3,15,6,8,3,4,4],ivory,1.35,'#87382b');
  dot(27,205,3.4,'#a65836');
  dot(45,151,1.33,'#494337');
  rect(54,89,56,132,'#af9f84');
  rect(56,91,52,105,'#d4ccb9');
  for(let i=0;i<21;i++)rect(57+2.4*i,92,.82,103,'#bdb5a6');
  for(const y of [101,133,166,187])rect(56,y,51,2.5,'#ddd9c8');
  rect(56,196,52,22,'#79bbb0');rect(60,199,44,15,'#6aa79f');
  for(let i=0;i<111;i++)rect(57+36*rng(),94+rng()*120,2+12*rng(),.86,'rgba(60,50,30,.09)');
  rect(112,88,34,133,'#823428');rect(116,89,25,131,'#37625a');
  for(let i=0;i<9;i++){
    const y=98+14*i;
    for(const s of [-1,1]){
      for(const [c,w]of [[iron,4],[ivory,2.1]]){
        line(129,y,[-4,-5*s,-9,-6*s,-11,-2*s,-10,s,-6,4*s,2,-2*s,6,-5*s,10,-4*s,11,-1*s,7,3*s,4,3*s,-2,-2*s],c,w);
      }
    }
    dot(129,y,2,pink);
  }
  shade(147,88,109,134,'#ba7359','#ecc7a2');
  for(const [j,c]of [[0,'#5a3429'],[2,'#f8d9af'],[3,'#63362a']]){
    line(151+j,94+j,[100-2*j,0,100-2*j,122-2*j,0,122-2*j,0,0],c,j===0?2:.8);
  }
  for(let i=0;i<16;i++){
    const x=161+rng()*73,y=104+rng()*80;
    line(x,y,[3,9,1.8,10,3.5,18],'#b38165',.42);
  }
  grit(1,91,252,128,2800,.17);
  rect(0,223,256,33,'#314947');
  for(let i=0;i<7;i++){
    const x=6+i*35;
    rect(x,227,34,23,'#472722');rect(x+1,228,32,21,'#455278');
    line(x+4,238,[3,-5,8,-5,13,-8,18,-5,23,-5,26,0,22,6,16,6,13,8,9,6,3,6],ivory,1.85,i%3===0?'#61402c':'#251f19');
  }
}


// Six rolls across, with staggered flat tiles. The upper edge is the ridge.
function paintKaegyongEdge(g,lamps){
  if(lamps)return;
  const {rng,rect,shade,dot,line,grit,flower}=kaegyongBrush(g,1954);
  rect(0,0,256,256,'#a69680');
  for(let i=0;i<6;i++){
    const x=3+i*29;
    shade(x,0,18,135,'#51483f','#b4ac99',true);
    shade(x+18,0,11,135,'#b4ac99','#635b4d',true);
    for(let j=0;j<10;j++){
      const y=j*14+(i%2)*3;
      line(x,y,[7,3,15,4,24,3,29,0],'#4b4643',2.4);
      line(x,y-2,[7,3,15,4,24,3,29,0],'#ccc6b3',1.6);
      if(rng()>.6)rect(x+1,y+4,27,10,'rgba(47,39,39,.15)');
    }
  }
  for(let i=0;i<=6;i++){
    const x=3+i*29;
    shade(x-4,0,6,135,'#3c3834','#9c9787',true);
    shade(x+2,0,4,135,'#b6afa2','#494542',true);
    for(let j=0;j<10;j++){
      const y=j*16+2;
      line(x-3,y,[2,-2,5,-3,9,0],'#39322f',1.4);
      line(x-3,y-1,[2,-2,5,-3,9,0],'#dad3c2',1.4);
    }
  }
  for(let i=0;i<80;i++)dot(8+rng()*165,2+rng()*128,rng()*2.6,'rgba(130,133,69,.23)');
  grit(0,0,180,133,3800,.26);
  rect(182,0,74,71,'#365c54');
  for(let i=0;i<4;i++){
    const x=186+i*16;
    shade(x,0,12,66,'#134037','#32826b',true);
    shade(x+11,0,5,66,'#a79f8c','#e8dfc9',true);
    rect(x+7,0,3,66,'#096051');
    rect(x+4,0,1,66,'#438777');
  }
  rect(181,71,75,71,'#dfd7c6');
  for(let i=0;i<30;i++)dot(186+rng()*65,76+rng()*60,rng()*5.5,'rgba(140,121,99,.11)');
  grit(182,72,72,68,2100,.34);
  // Rounded fieldstone with pale lime bedding, including dark stones.
  rect(0,136,174,73,'#f3ecdd');
  for(let j=0;j<6;j++){
    const n=[10,9,11,10,8,10][j],dx=165/n;
    let x=4;
    for(let i=0;i<n;i++){
      const end=i===n-1?169:4+dx*(i+.77+rng()*.46);
      const w=end-x-2.45,u=1+rng()*1.8,v=rng()*1.45;
      const h=7.75-v+.32*j,y=139.3+j*11.11+v*.7;
      const c=['#897969','#a1978b','#797670','#b1a794','#8c8376','#716c65','#bbb098'][Math.floor(rng()*7)];
      const p=[u,-2,w*.6,-2.2,w-2,-1.6,w,.37,w-.42,h*.71-2,w-3.13,h-2.26,2.86,h-1.97,0,h-4.27];
      line(x+.76,y+3.05,p,'#c5b6a5',.66,'#c4b7a3');
      line(x,y+2,p,'#74695c',.48,c);
      line(x+.79,y+h-1.79,[3,1,w-4.94,.83,w-1.3,-.73],'#564e45',.93);
      line(x+1.81,y+1.92,[1,-.77,w*.48,-.56,w-3.28,.04],'rgba(255,252,223,.58)',1.26);
      for(let k=0;k<4;k++)dot(x+2+rng()*(w-4),y+1.2+rng()*(h-2.5),.38+rng()*.72,
        k%2?'rgba(78,73,67,.24)':'rgba(240,228,215,.37)');
      x=end;
    }
  }
  grit(0,137,173,71,2170,.31);
  rect(175,143,81,66,'#e4d9c7');
  for(let i=0;i<160;i++)rect(177+77*rng(),144+39*rng(),rng()*.94,9+rng()*16,'rgba(58,23,9,.17)');
  rect(0,210,108,46,'#ddd5c6');
  for(let j=0;j<6;j++){
    for(let i=0;i<6;i++){
      const x=4+i*20-j%2*10,y=212+j*6.7;
      rect(Math.max(1,x),y,Math.min(18.5,106-x),5.45,rng()>.33?'#4b4743':'#575857');
    }
  }
  grit(1,211,105,44,530,.20);
  rect(109,210,147,46,'#28594d');
  for(const [y,c]of [[214,'#1f2829'],[217,'#e19646'],[222,'#5cb39a'],[239,'#88412a'],[243,'#dba14c'],[247,'#15322f']])rect(109,y,147,2,c);
  for(let i=0;i<5;i++){
    const x=128+i*27;
    line(x,216,[13,10,13,16,0,29,-13,16,-13,10],'#eeaa52',1.4,'#3b785f');
    flower(x,230,9);
  }
}

function paintKaegyongGate(g,lamps){
  if(lamps)return;
  const {rng,rect,shade,line,dot,grit,ink}=kaegyongBrush(g,1694);
  rect(0,0,256,256,'#877c68');
  shade(0,0,137,256,'#655c55','#a7a49e',true);
  for(let j=0;j<260;j++){
    let x=5+rng()*123,y=rng()*250;
    for(let i=0;i<6;i++){
      dot(x,y,rng()*3.2,i%3?'rgba(207,189,162,.15)':'rgba(49,47,43,.22)');
      x+=rng()*2-1;y+=rng()*4;
    }
  }
  // Incised title only. The small marks on the reverse represent weathering.
  for(const [i,t] of [...'穆淸殿丕啓靈慶之碑'].entries()){
    const y=31+24.4*i;
    ink(t,43,y+1,22,21,'#d3b99a');ink(t,43,y-.3,22,21,'#403528');
  }
  for(let i=0;i<13;i++){
    for(let j=0;j<20;j++)if(rng()>.25)rect(92+3*i,7+j*5,1.75,rng()*3.7,'rgba(49,42,38,.4)');
  }
  grit(2,3,131,246,4700,.25);
  // Sparse pale-green centre of the entrance lintel.
  rect(90,68,46,45,'#183d39');
  for(let j=0;j<3;j++){
    shade(91,69+j*14,44,12,'#9ecebe','#719e8e');
    rect(92,69+j*14,42,1,'#d9ccaa');
    rect(92,76+j*14,42,1,'#87af9b');
  }
  // Concentric edge cuts on the projecting shell.
  rect(89,114,47,142,'#e7e1ce');
  for(const [n,c]of [[0,'#695c4f'],[2,'#fff7de'],[7,'#847864'],[9,'#fffbe1'],[15,'#928976'],[17,'#fffae8']]){
    line(91+n*.55,126+n,[20-n*.55,-11,40-n,-1,40-n,112-2*n,20-n*.55,124-2*n,0,112-2*n,0,0],c,1.8);
  }
  grit(90,114,42,137,720,.23);
  // The real information slab has more writing than can be resolved.
  // Only the documented place name and the heritage number are given.
  rect(137,0,119,94,'#d7d8ce');rect(140,6,114,82,'#e3e2d9');
  ink('목 청 전',196,28,22,96,'#5b3426');
  rect(148,47,97,1,'#726451');
  ink('보존유적',196,59,13,90,'#363a36');
  ink('제528호',196,74,13,93,'#393b39');
  grit(138,2,116,90,1250,.2);
  rect(137,94,119,102,'#e8dcc7');
  for(let i=0;i<94;i++)dot(143+rng()*107,100+rng()*86,rng()*6.1,'rgba(110,84,64,.06)');
  grit(138,96,116,97,3370,.24);
  for(let i=0;i<75;i++)rect(141+104*rng(),96+96*rng(),.75+rng()*1.5,.6,'#9c8e73');
  // Rows of overlapping ridge caps above the fieldstone wall.
  rect(137,166,119,29,'#403d3b');
  for(let i=0;i<7;i++){
    const x=140+i*16;
    line(x,179,[5,4,10,5,15,0],'#1e1b18',8);
    line(x,178,[5,4,10,5,15,0],'#c7b8a0',4);
    line(x,175,[5,4,10,5,15,0],'#635a4e',4);
    dot(x,176,6.3,'#403b37');dot(x,175,5.4,'#9a8f80');
    dot(x,176,3.9,'#695f55');dot(x,175,2.29,'#b4a899');
  }
  grit(139,167,114,26,444,.21);
  rect(137,196,119,60,'#7c2816');
  for(let j=0;j<6;j++){
    const x=140+18.8*j;
    shade(x,197,17.7,59,j%2?'#a44424':'#9a3920','#823019',true);
    rect(x,197,1.4,59,'#be6647');
    for(const y of [205,247])rect(x+7.6,y-1.4,3.3,2.8,'#3c2b23');
  }
  grit(139,197,114,57,980,.15);
}
