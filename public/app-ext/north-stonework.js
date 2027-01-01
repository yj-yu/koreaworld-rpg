// Surface details used only at the two mausoleums and their grounds.
export function paintHeritage(g,cell,lamps){
  const draw=cell===7?paintKangdong:cell===8?paintKangdongStele:cell===9?paintEastKing:null;
  if(!draw)return false;
  draw(g,lamps);
  return true;
}

// Relief cuts at Kangdong and the painted entrance beam at Ryokpho.
// All paths are original. Each cell uses fixed coordinates and a local seed.
function eastStoneBrush(g,seed) {
  const rnd=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const fill=(v,c)=>{
    g.fillStyle=c;g.beginPath();g.moveTo(v[0],v[1]);
    for(let i=2;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);
    g.fill();
  };
  const line=(v,w,c)=>{
    g.lineWidth=w;g.strokeStyle=c;
    for(let i=2;i<v.length;i+=2){
      g.beginPath();g.moveTo(v[i-2],v[i-1]);g.lineTo(v[i],v[i+1]);g.stroke();
    }
  };
  const curve=(f,n=14)=>Array.from({length:n+1},(_,q)=>f(q/n)).flat();
  const disc=(x,y,r,h,c)=>fill(curve(t=>[x+r*Math.cos(6.283*t),y+h*Math.sin(6.283*t)],12),c);
  const grit=(x,y,w,h,n)=>{
    for(let i=0;i<n;i++)box(x+rnd()*w,y+rnd()*h,.4+1.036*rnd(),.52+.984*rnd(),rnd()>.46?'#fffef593':'#897f703b');
  };
  box(0,0,256,256,'#eeeae3');
  return {rnd,box,fill,line,curve,disc,grit};
}
function paintKangdong(g,lamps) {
  if(lamps)return;
  const {rnd,box,fill,line,grit}=eastStoneBrush(g,22879);
  // Polished ashlar with a pale bevel and faint traces of runoff.
  for(const x of [0,128]){
    box(x,0,128,64,'#f5f4f1');
    for(let i=0;i<(x?22:9);i++){
      const a=4+x+110*rnd(),b=7+24*rnd(),c=.89+5*rnd();
      fill([a,4,a+c,4,a+c*.257,b,a-.47,b*1.65],'#9f9588'+(x?'26':'15'));
    }
    grit(x+2,3,122,56,512);
    box(x+3,4,122,1.3,'#d9d4ca');
    box(x+3,58.5,122,1.5,'#fefdf9');
    box(x+3,4,1.2,55,'#b9b4ac');
    box(x+123,4,1.3,55,'#fffefb');
  }
  // The rough core under a polished tiger is visibly struck by a point.
  box(1,64,126,101,'#ddd8ce');
  for(let i=0;i<288;i++){
    const x=8+110*rnd(),y=71+86*rnd(),w=1.23+4.27*rnd(),h=1.79+3.15*rnd();
    fill([x-w,y,x,y-h,x+w,y-.26,x+.33*w,y+h],'#bbb5ab');
    fill([x-w,y,x+.4*w,y+h,x+w,y-.26,x+.61*w,y+h+1.6,x-w,y+1.54],'#fffef7');
    fill([x-w,y,x,y-h,x+w,y-.26,x-1,y-h*.329],'#8b84787d');
  }
  grit(3,66,120,95,1200);
  // Larger fractures in the roughly split gate pillars.
  box(128,64,128,101,'#efeee9');
  for(let j=0;j<75;j++){
    const x=140+104*rnd(),y=76+70*rnd(),r=2+8*rnd(),v=3.41+12*rnd();
    fill([x-r,y+2,x+.72*r,y-v*.68,x+r,y+v*.39,x-r*.23,y+v],'#827e7927');
    fill([x-r,y+2,x+.72*r,y-v*.68,x+r,y+v*.39,x+r*.4,y-1],'#fffdfb9c');
    if(j%2)line([x-r,y+2,x-r*.36,y+v*.91,x+.19*r,y+v],1.03,'#817d714f');
  }
  grit(130,66,121,94,934);
  // Short granite steps and the drainage bed around the stepped sides.
  box(0,165,256,38,'#e2e1df');
  for(let j=0;j<2;j++){
    const y=165+j*19;
    for(let i=0;i<8;i++){
      const x=1+31.7*i;
      box(x,y,31,18.42,['#e1e2df','#f4f2ef','#e8e7df','#f2efee'][(5*i+j*2)%4]);
      box(x+.61,y+1,1.06,16.91,'#aca9a5');
      box(x+2.06,y+1,.91,16.91,'#fffefd');
    }
    grit(1,y+1,250,15,460);
  }
  box(0,203,256,53,'#b9ad9a');
  for(let i=0;i<737;i++){
    const x=5+245*rnd(),y=207+44*rnd(),w=1+3.41*rnd(),h=1.24+2.43*rnd();
    const c=['#e0d5ba','#c9b39b','#f7ece0','#b5aca3','#ded8ce','#efe7d8'][i%6];
    fill([x-w,y+.63,x-.42*w,y-h,x+w,y-h*.471,x+.93*w,y+1,x,y+h+1],'#756c60');
    fill([x-w,y,x-.42*w,y-h,x+w,y-h*.471,x+.73*w,y,x-.24*w,y+h*.8],c);
    box(x-.38,y-.83,.91,.66,'#fff9e6');
  }
  box(0,203,256,53,'#ddd2bd6a');
}
function paintKangdongStele(g,lamps) {
  if(lamps)return;
  const {rnd,box,line,fill,curve,grit}=eastStoneBrush(g,904237);
  box(1,1,84,254,'#e3e0db');
  grit(3,3,79,248,2353);
  // Only the legible heading of the small explanatory tablet. The five
  // columns next to it use the density of the cuts, without inventing text.
  const title=[
    [[1,2,7,2],[1,2,1,7,7,7],[10,1,10,9],[10,4,13,4],[3,9,3,13,11,13]],
    [[2,2,11,2,11,6],[1,7,13,7],[7,7,7,10],[3,9,3,13,12,13]],
    [[2,1,11,1,11,3,2,3,2,5,11,5],[1,7,13,7],[5,9,9,9,11,11,9,13,5,13,3,11,5,9]],
    [[1,3,7,3,7,7,5,10,1,12],[11,1,11,13]],
    [[1,2,7,2],[4,2,4,5,1,8],[4,5,7,8],[7,5,10,5],[10,1,10,8],[2,10,10,10,10,14]],
    [[1,2,1,11,7,11,7,2],[1,6,7,6],[11,1,11,13]],
    [[4,1,4,4,1,7],[4,4,7,7],[7,4,11,4],[11,1,11,7],[3,9,11,9,11,11,3,11,3,13,12,13]],
    [[1,2,6,2,6,7,1,7,1,2],[6,3,10,3],[6,6,10,6],[10,1,10,8],[5,9,9,9,11,11,9,13,5,13,3,11,5,9]],
    [[3,1,11,1,11,5,3,5,3,1],[1,7,13,7],[7,7,7,10],[3,9,3,13,11,13]]
  ];
  for(const [i,ch] of title.entries())for(const stroke of ch){
    const p=stroke.map((v,j)=>v+(j%2?50+i*15.31+Math.floor(i/3)*5:59.6));
    line(p.map((q,j)=>j%2?q+.81:q+.62),1.88,'#fff6dd');
    line(p,1.44,'#352f29');
  }
  for(let i=0;i<5;i++)for(let j=0;j<25-(i===0?2:0);j++){
    if((i*12+j)%51===48)continue;
    const x=12+i*9.3,y=21.6+j*7.68+(i%2)*3.1;
    for(let a=0;a<4;a++)box(x+3.47*rnd(),y+3.01*rnd(),1.079+1.46*rnd(),.77+1.871*rnd(),'#544b41cd');
  }
  // Horizontal lines on the monument and the washed-out older slab.
  box(88,2,110,162,'#f2f3ef');
  grit(90,3,104,157,985);
  for(let i=0;i<14;i++){
    const y=41+6.881*i;
    for(let j=0;j<17;j++){
      if((i*17+j)%23===18)continue;
      const x=102+4.713*j;
      box(x,y+1.039,3,.84,'#fcfcf7');
      for(let a=0;a<3;a++)box(x+1.63*rnd(),y+2.2*rnd(),1.95,.76+1.02*rnd(),'#89807599');
    }
  }
  for(let i=0;i<8;i++)box(115+i*7.33,27,5.1,3.46,'#8e8374be');
  box(200,1,55,163,'#fff6d8');
  for(let i=0;i<55;i++){
    const x=202+47*rnd(),h=23+116*rnd();
    fill([x,6,x+3.3,5,x+1,h,x-.677,h*.81],'#b4905222');
  }
  for(let i=0;i<8;i++)for(let j=0;j<22;j++){
    const x=209+i*4.66,y=18+j*5.83;
    box(x+rnd(),y,1.86,1.349,'#88705024');
    box(x,y+1.29,.878,2.53*rnd()+.75,'#977b532a');
  }
  grit(202,4,47,155,755);
  // Diagonals under the square lantern and post mouldings.
  box(87,165,168,40,'#eae7e0');
  for(let i=0;i<4;i++)for(const s of [-1,1]){
    const p=[107.54+41*i,197,107.54+41*i+19.83*s,173];
    line([p[0],198,p[2],174],3.11,'#fffefa');
    line(p,2.23,'#948878');
    line([p[0],191,p[2],167],1.16,'#aba396');
  }
  box(87,166,168,1.24,'#b6a997');
  box(87,201,168,1.78,'#b6a997');
  // Individual leaves on the clipped edges, kept light for winter.
  box(87,206,168,49,'#d3d0b6');
  for(let j=0;j<433;j++){
    const x=92+rnd()*156,y=212+rnd()*37,d=2.1+3.13*rnd(),a=(rnd()-.5)*5;
    fill([x,y,x-2,y-d*.66,x+a,y-d,x+2,y-d*.217],['#ebe6be','#fdfdf3','#96917e','#fff7de'][j%4]);
  }
}
function paintEastKing(g,lamps) {
  if(lamps)return;
  const {rnd,box,line,fill,curve,disc,grit}=eastStoneBrush(g,942671);
  const earth='#763b30',night='#352e2b',leaf='#79905c',gold='#e1bb73',light='#fff3c4';
  // The centre beam has a mirrored climbing vine, split leaves and a lotus.
  box(0,0,256,39,night);
  box(4,6,248,28,'#9d5038');
  for(const y of [4,7,31,34])box(3,y,250,y%2?1:1.87,y%2?gold:light);
  for(const s of [-1,1]){
    const pos=(x,y)=>[128+s*x,y];
    const vine=curve(t=>pos(119*t,20+7.96*Math.cos(t*13.624)),74);
    for(const [w,c] of [[5.2,night],[3.66,gold],[1.62,leaf]])line(vine,w,c);
    for(let j=0;j<4;j++){
      const x=23+j*26.32,y=19.51,top=j%2===0?1:-1;
      const curl=curve(t=>pos(x+(9-8*t)*Math.cos(t*6.66),y+top*(8-7*t)*Math.sin(t*6.66)),25);
      line(curl,2.61,light);line(curl,1.014,gold);
      const petal=[...pos(x,y),...pos(x-6,y-.47*top),...pos(x-8,y-7*top),...pos(x-4,y-4*top),...pos(x-2,y-5*top)];
      fill(petal,leaf);line(petal,.9,light);
      disc(...pos(x,y),1.74,1.74,'#db713c');
    }
    fill([...pos(0,24),...pos(9,19),...pos(11,12),...pos(5,14),...pos(3,11)],gold);
    line([...pos(0,24),...pos(9,19),...pos(11,12)],1.08,light);
    fill([...pos(0,22),...pos(5,17),...pos(0,9)],'#c95c37');
  }
  // Sine band with ochre flame tips immediately below the eave ends.
  box(0,39,256,28,night);
  for(const y of [42,62])box(2,y,252,1.27,gold);
  for(let i=0;i<12;i++){
    const x=14+i*20.72,s=i%2?1:-1;
    fill([x-7,52+8*s,x-3,52+2*s,x+2,52+5*s,x+5,52+7*s,x+8,52+8*s],'#d28c40');
    disc(x,52+6*s,1.77,1.45,light);
  }
  line(curve(t=>[3+250*t,52-6.48*Math.sin(37.69*t)],132),1.79,light);
  box(1,68,49,57,night);box(6,73,39,47,light);
  for(let j=0;j<8;j++){
    const a=j*.7854;
    disc(25+8.35*Math.cos(a),89+8.35*Math.sin(a),4.5,4.87,'#55291e');
  }
  disc(25,89,6.359,6.359,night);
  fill([21,93,25,82,29,93,25,91],light);
  for(const s of [-1,1]){
    line([25,97,25,112,25+s*6,115,25+s*12,110,25+s*10,105,25+s*6,106,25+s*7,109],2.68,night);
  }
  box(51,68,69,57,earth);
  for(const s of [-1,1]){
    line([85,115,85+s*27,99,85+s*30,79,85+s*19,76,85+s*11,86,85+s*19,94,85+s*24,89],3.04,gold);
    line([85,109,85+s*20,97,85+s*10,91,85+s*6,79],1.87,light);
  }
  disc(85,91,4.31,4.48,light);
  // Rounded ends to the scales on the soldiers and the two caparisoned horses.
  box(122,68,134,57,'#ddd9ce');
  for(let j=0;j<4;j++)for(let i=0;i<8;i++){
    const x=124+16*i,y=71+13*j;
    fill([x,y,x+15,y,x+14,y+10,x+10,y+12,x+5,y+12,x+1,y+10],'#f3efe4');
    line([x,y,x+1,y+10,x+5,y+12,x+10,y+12,x+14,y+10,x+15,y],.93,'#847e70');
    line([x+2,y+1,x+2,y+8,x+5,y+10,x+10,y+10],1.17,'#fffef9');
  }
  box(122,68,134,57,'#f5f2e958');
  // Reading stones and earlier steles. Incised columns only.
  for(const x of [1,85]){
    box(x,127,82,128,x===1?'#fbf9f1':'#c7c0b4');
    grit(x+2,129,76,122,477);
    for(let j=0;j<11;j++)for(let k=0;k<18;k++){
      if((j*25+k)%37===21)continue;
      const u=x+5+6.788*j,v=135+6.155*k;
      for(let p=0;p<3;p++)box(u+2.34*rnd(),v+2.435*rnd(),1.3+rnd(),.873+rnd()*1.076,x===1?'#94887a81':'#fff8e8cc');
    }
  }
  // Small paired scrolls and concentric borders on the ashlar and harness.
  box(169,127,86,128,'#d9d5cb');
  for(let i=0;i<3;i++)for(let j=0;j<2;j++){
    const x=191+41*j,y=149+41*i;
    for(const [r,c]of [[18,'#b4ac9b'],[16,'#fdfaf1'],[14,'#d8d2c4']])disc(x,y,r,r,c);
    for(const s of [-1,1]){
      const curl=curve(t=>[x+s*(5.56+(6.22-5*t)*Math.sin(t*7.78)),y+s*(8.6-7.4*t)*Math.cos(t*7.78)],27);
      line(curl,2.63,'#938778');
      line(curl.map((v,i)=>i%2?v-.94:v-.43),1.69,'#fcf8ed');
    }
  }
}
