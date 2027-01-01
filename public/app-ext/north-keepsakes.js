// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintUnpyong:cell===8?paintUnpyongEdge:cell===9?paintUnpyongGate
    :cell===10?paintWest:cell===11?paintWestEdge:cell===12?paintWestGate
    :cell===13?paintCapital:cell===14?paintCapitalEdge:cell===15?paintCapitalGate:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Three original 256 px studies of Unpyong-ri river stone, chips and marker.
// Fields are seeded so reloading a district never shifts the joints.
function unpyongBrush(g,seed) {
  let n=seed;
  const random=()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);
  const fill=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,width,color)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.strokeStyle=color;g.lineWidth=width;g.stroke();
  };
  const shape=(p,color)=>{
    g.beginPath();g.moveTo(...p[0]);
    for(let i=1;i<p.length;i++)g.lineTo(...p[i]);
    g.fillStyle=color;g.fill();
  };
  function sand(x,y,w,h,count,colors) {
    for(let i=0;i<count;i++) {
      const r=.56+random()*1.56;
      fill(x+w*random(),y+h*random(),r,r*(.37+random()*.68),colors[i%colors.length]);
    }
  }
  return {random,fill,line,shape,sand};
}

// Rounded boulders with broken edges, quartz and iron inclusions. The
// margins stay dark to meet the next facet beneath the loose stones.
function paintUnpyong(g,lamps) {
  if(lamps)return;
  const {random:r,fill,shape,line,sand}=unpyongBrush(g,1765);
  fill(0,0,256,256,'#65594a');
  const tones=['#ae9271','#d5bd93','#c1b297','#938878','#afa699','#8c8376',
    '#ddc59e','#cbc1b0','#998f7e','#827b72','#c3ac8b','#bbae9b','#baa485'];
  const color=()=>tones[Math.floor(tones.length*r())];
  const nodes=[];
  const field=(x,y)=>[4+27.35*x+(x===0||x===9?0:13*r()-6.5),4+20.6*y+(y===0||y===12?0:11*r()-5.5)];
  for(let i=0;i<=12;i++)nodes.push(Array.from({length:10},(_,j)=>field(j,i)));
  for(let i=0;i<12;i++)for(let j=0;j<9;j++) {
    const grid=[nodes[i][j],nodes[i][j+1],nodes[i+1][j+1],nodes[i+1][j]];
    const p=[],q=[];
    const X=grid.reduce((s,a)=>s+a[0],0)/4,Y=grid.reduce((s,a)=>s+a[1],0)/4;
    for(let t=0;t<4;t++) {
      const [a,b]=grid[t];
      for(const u of [-1,1]){
        const [c,d]=grid[(t+u+4)%4],s=.067+.28*r();
        const x=a+(c-a)*s,y=b+(d-b)*s;
        p.push([x,y]);
        const f=.51+.35*r();
        q.push([X+(x-X)*f-.93,Y+(y-Y)*f-1.08]);
      }
    }
    shape(p.map(([x,y])=>[x+1.3,y+1.57]),'#382e2c');
    shape(p,color());
    for(let t=0;t<8;t++){
      const a=(t+1)%8;
      shape([p[t],p[a],q[a],q[t]],['#fffdd15a','#ffffef3b','#fffcd030','#533d394d','#42353372','#2a211c73','#41363480','#fffffd41'][t]);
    }
    if(r()<.38) {
      const [x,y]=q[1],[u,v]=q[6];
      line(x,y,.48*(x+u)+.04*X,.5*(y+v),r()+.79,'#f9eec48c');
      line(.48*(x+u)+.04*X,.5*(y+v),u,v,r()+.34,'#f9efd780');
    }
    if(r()<.27) {
      const [x,y]=p[3];
      shape([[x-4,y+1],[x,y-2],[x+1,y+2],[x-3.7,y+3]],'#e3d3ad');
    }
  }
  sand(2,2,251,251,3652,['#2a18134b','#7069583d','#fff5d844','#f7efd862']);
}

function paintUnpyongEdge(g,lamps) {
  if(lamps)return;
  const {random:r,fill,shape,line,sand}=unpyongBrush(g,9147);
  fill(0,0,256,256,'#e7dfd2');
  for(let t=0;t<112;t++) {
    const x=6+r()*208,y=6+r()*128,w=3+r()*32,h=1.7+r()*11;
    shape([[x,y+3],[x+w*.61,y],[x+w,y+2],[x+w*.87,y+h*.87],[x+w*.16,y+h]],['#92583921','#fffeda82','#bbb3a83c','#51413b17'][t%4]);
  }
  for(let t=0;t<39;t++) {
    let x=6+188*r(),y=27+88*r();
    const f=t%5,dx=5+5*r(),dy=f===0?2+r()*4:r()*6-4;
    for(let i=0;i<8;i++) {
      const u=Math.min(249,x+dx*r()+2),v=Math.max(4,Math.min(152,y+dy+6*r()-3));
      line(x,y,u,v,.51+r()*(f?1:3),f?'#73523b56':'#fffffaad');
      if(f)line(x,y+.94,u,v+.94,.8,'#fffdeb8d');
      x=u;y=v;
    }
  }
  sand(3,3,247,149,2688,['#4d382e41','#f6edc772','#fffdfabe','#72584149']);
  // A compacted earth tread with small broken flakes, not paving.
  fill(0,157,256,99,'#d6d1bf');
  for(let i=0;i<346;i++){
    const x=5+r()*244,y=161+r()*86,w=1.05+4.06*r(),h=.93+2.51*r();
    const p=[[x-w*.56,y+.8],[x,y-h*.5],[x+w*.67,y],[x+.5*w,y+h*.5],[x-w*.36,y+h*.56]];
    shape(p.map(([a,b])=>[a,b+.73]),'#74543675');
    shape(p,['#dbd7c2','#c1bcac','#fbf0dd','#90886e','#aba480','#d7c9b5'][i%6]);
  }
  sand(3,161,248,89,2840,['#7d5f3b65','#fcf7db85','#e2cb9953','#a1805d64']);
}

// The photographed slab has a short title and small rows of type. Use
// hand-built Hangul for the site name. The smaller rows show only spacing.
function paintUnpyongGate(g,lamps) {
  if(lamps)return;
  const {random:r,fill,line,sand}=unpyongBrush(g,2682);
  fill(0,0,256,256,'#e4e8df');
  sand(3,3,248,248,2209,['#a2a69453','#7f817659','#fffded9b','#afb3b465']);
  fill(3,3,215,144,'#f6f4e8');
  const ink='#302e27';
  const letters={
    운:['306071726333222130','0595','4547','171989'],
    평:['0050','0454','1014','4044','8085','6181','6383','366677786939282736'],
    리:['015154141858','8089'],
    고:['017176','4348','0898'],
    구:['017174','0595','4549'],
    려:['005053131656','9099','6292','6595'],
    무:['1171741411','0696','4649'],
    덤:['50101454','8085','5383','1676791916'],
    떼:['20000727','50303757','7079','5373','9099']
  };
  function glyph(ch,x,y,w,h,weight) {
    for(const p of letters[ch])for(let i=2;i<p.length;i+=2)
      line(x+p[i-2]*w/9,y+p[i-1]*h/9,x+p[i]*w/9,y+p[i+1]*h/9,weight,ink);
  }
  Array.from('운평리고구려무덤떼').forEach((ch,i)=>{
    glyph(ch,48+i*13.3+(i>=3?3:0)+(i>=6?3:0),14,10.58,11.46,1.46);
    glyph(ch,229,19+i*23+(i>=3?4:0)+(i>=6?4:0),16.7,18.8,2.08);
  });
  for(let i=0;i<13;i++){
    const y=34+7.48*i,x0=15+(i===0||i===3||i===7?5:0);
    const end=i===0?138:i===2?177:i===6?151:i===12?143:207;
    const c=i<3?'#81402e':'#4b4941',w=i<3?4.46:3.66;
    for(let x=x0;x<end-w;x+=w+1+r()*1.47) {
      const u=w*(.68+r()*.27),a=y+r()*.4;
      const left=x+r(),right=x+u,up=a+1.5*r(),s=r();
      if(s<.72)line(x,up,right,up+.22,.77,c);
      if(s>.26)line(right,up,right,a+2.78+r(),.86,c);
      line(x+r(),a+3.08,right-.58*r(),a+2.7+r(),.92,c);
      if(s>.31)line(left,a,left+.74*r(),a+2.72,.94,c);
      if(s<.6)line(left+.62,up,left+1.29,a+3.41,.72,c);
      if(s>.62)line(x,a+1.55,right-.87,a+1.65,.67,c);
      if(r()<.16)x+=3.25;
    }
  }
  sand(7,7,206,135,593,['#97836a45','#fffeee5c','#77695122']);
  fill(0,152,219,104,'#d3d9d2');
  for(let i=0;i<177;i++){
    const x=6+200*r(),y=157+87*r();
    line(x,y,x+1+r()*5,y+1+r()*2,r()+.37,['#58636563','#fffbee9d','#7387806f'][i%3]);
  }
  sand(2,156,214,95,2011,['#777f827d','#fffceca1','#535c6451']);
}

// Songchon. The three large characters are redrawn in reading order
// from the right. The small, indistinct marginal inscription is omitted.
function paintWest(g,lamps) {
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  rect(0,0,256,256,lamps?'#000':'#715043');
  if(lamps)return;
  let seed=1727;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function stroke(c,w,p) {
    g.beginPath();g.moveTo(...p[0]);for(const q of p.slice(1))g.lineTo(...q);
    g.lineJoin=g.lineCap='round';g.lineWidth=w;g.strokeStyle=c;g.stroke();
  }
  function grain(y,h,n) {
    for(let j=0;j<n;j++){
      const a=5+210*rand(),b=y+rand()*h,e=Math.min(251,a+40*rand()+3);
      stroke(rand()<.5?'rgba(255,242,202,.135)':'rgba(50,29,25,.14)',.3+rand(),[[a,b],[(a+e)/2,b+rand()-.5],[e,b+.2]]);
    }
  }
  rect(2,2,252,88,'#472c25');
  rect(4,4,248,84,'#d3ae75');rect(6,6,244,80,'#5f4234');
  rect(7,7,242,78,'#d5bc87');rect(9,9,238,74,'#312926');
  rect(10,10,236,72,'#d8c697');rect(11,11,234,70,'#d3bd8d');
  for(const x of [44,91,129,165,209])rect(x,11,.7,70,'#bba57a');
  grain(11,68,174);
  const chars=[
    [
      [2,11,14,10],[9,2,8,34],[8,11,6,19,2,26],[9,15,13,20],
      [16,4,31,3,30,12,17,12],[17,4,17,12],[14,8,34,7],
      [16,15,31,14,31,20,16,20,16,15],[23,1,23,20],
      [14,24,34,23],[22,21,17,28,26,30,33,34],[29,24,26,29,21,32,12,34]
    ],
    [
      [17,1,18,6],[2,7,14,6,28,5,33,6],
      [8,11,28,10,27,19,8,20],[8,11,8,21],
      [18,20,18,31,17,34,12,32],[10,24,6,29,1,32],[24,23,30,28,32,32]
    ],
    [
      [9,1,10,6],[1,7,16,6],[5,7,5,14,6,16,15,15],
      [20,2,31,2,30,15,29,18,26,17],[20,2,20,9,18,15,14,19],
      [20,7,30,7],[20,11,30,11],
      [4,22,31,21],[17,22,17,33],[6,27,29,26],[1,34,33,33]
    ]
  ];
  for(const [i,paths]of chars.entries()){
    g.save();g.translate(21+i*74,15);g.transform(1.77,-.035,-.087,1.77,0,.7);
    for(const [k,a]of paths.entries()){
      const q=[];for(let j=0;j<a.length;j+=2)q.push([a[j],a[j+1]]);
      const width=(i===0?1.94:i===1?2.86:2.15)*(.87+.21*rand());
      const ink='#231f1a',end=q.at(-1);
      stroke(ink,width,q);
      const [p,b]=q;
      stroke('#28201a',width*1.27,[p,[p[0]*.68+b[0]*.32,p[1]*.68+b[1]*.32]]);
      if(k%3!==1)stroke(ink,width*1.43,[[end[0]-.38,end[1]-.34],end]);
    }
    g.restore();
  }
  rect(2,94,252,52,'#664b39');
  for(let i=0;i<5;i++){
    const y=95+10*i;
    rect(3,y,250,9.1,['#caa376','#ae8663','#ba9370','#c19976','#b09578'][i]);
    rect(3,y,250,.8,'#e4c296');
    const u=23+rand()*196;
    rect(u,y,1.25,9,'#655345');rect(u-4,y+3,1.4,1.4,'#695748');
  }
  grain(96,47,233);
  rect(2,149,252,37,'#784538');rect(3,151,250,32,'#995339');
  rect(3,153,251,27,'#a65d42');grain(154,25,186);
  rect(2,189,252,35,'#a5744c');rect(4,191,248,31,'#bc8e6a');
  for(let j=0;j<27;j++){
    const a=3+rand()*190,w=13+rand()*54;
    rect(a,195+rand()*14,w,2+rand()*7,'rgba(181,179,157,.16)');
  }
  grain(191,29,180);
  rect(2,228,252,26,'#655243');rect(3,229,250,23,'#9b7d5f');
  rect(3,232,250,17,'#8e7153');grain(230,21,143);
}


// Patterns for the recessed lotus ceiling, rafter ends and pierced hwaban.
function paintWestEdge(g,lamps) {
  function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
  rect(0,0,256,256,lamps?'#000':'#233c35');
  if(lamps)return;
  const ink='#231f22',red='#a74133',leaf='#42745a',lake='#225a58',peach='#e68958',paper='#edd6ac',gold='#d1a65d';
  function dot(x,y,a,b,c){
    g.beginPath();g.ellipse(x,y,a,b,0,0,2*Math.PI);g.fillStyle=c;g.fill();
  }
  function line(c,w,p) {
    g.beginPath();g.moveTo(...p[0]);for(const q of p.slice(1))g.lineTo(...q);
    g.lineJoin=g.lineCap='round';g.lineWidth=w;g.strokeStyle=c;g.stroke();
  }
  function flower(x,y,r,base) {
    g.save();g.translate(x,y);g.scale(r/33,r/33);
    for(let j=0;j<8;j++){
      g.rotate(Math.PI/4);
      for(const [w,h,c]of [[10.3,16.4,ink],[9.05,15.1,paper],[7.7,14,base],[4.9,11.8,red]])dot(0,-17,w,h,c);
      line(peach,1.6,[[-3,-18],[0,-26],[3,-18]]);
      line('#ffbd8a',1.1,[[0,-9],[0,-18]]);
      dot(11,-26,1.35,1.35,gold);
      dot(10,-22,.8,.8,paper);
    }
    for(const [r,c]of [[10.3,ink],[9,gold],[7.6,'#23403f'],[3.6,paper],[2.3,red]])dot(0,0,r,r,c);
    for(let i=0;i<8;i++){g.rotate(Math.PI/4);dot(0,-5.5,.95,.95,'#fff3ac');}
    g.restore();
  }
  for(const [d,c]of [[2,ink],[4,gold],[6,leaf],[10,lake],[11,'#d9c594'],[12,ink],[15,'#354c38']])rect(d,d,104-2*d,104-2*d,c);
  for(let j=0;j<4;j++){
    g.save();g.translate(52,52);g.rotate(Math.PI*j/2);
    line(gold,1.7,[[-35,-20],[-35,-35],[-21,-35]]);
    line(peach,1.65,[[-32,-24],[-32,-32],[-23,-32]]);
    dot(-28,-28,2.7,2.7,paper);
    dot(0,-44,3.1,2.6,ink);dot(0,-44,2.3,1.8,red);
    for(const x of [-9,-6,6,9])rect(x,-47,1.4,6,gold);
    g.restore();
  }
  flower(52,52,36,'#bc6158');
  rect(105,3,58,62,'#1b2627');
  for(const [r,c]of [[28,ink],[26.5,red],[25,gold],[23,'#204743']])dot(134,34,r,r,c);
  flower(134,34,21.5,peach);

  // A blue and gold mask fills one intercolumnar bracket. The matching
  // flower vase on the other side uses a different pierced silhouette.
  rect(167,4,86,62,lake);
  dot(210,32,35,29,'#263d42');
  for(const s of [-1,1]){
    g.save();g.translate(210,11);g.scale(s,1);
    for(const [c,w]of [[ink,6],[gold,4],[paper,1.4]])line(c,w,[[1,7],[12,1],[20,5],[33,1],[27,12],[20,10]]);
    dot(13,16,11,9,ink);dot(13,16,9,7,paper);dot(10,16,5.8,5,red);dot(9,16,4,4,ink);dot(8,15,1.8,1.8,paper);
    line(leaf,4,[[4,22],[12,24],[20,22],[25,15],[32,13],[30,19]]);
    line(paper,1.5,[[5,22],[12,25],[20,23],[26,16],[31,15]]);
    line(gold,2.6,[[8,23],[4,19],[1,15]]);
    line(ink,6,[[0,36],[11,35],[24,29],[29,33]]);
    line(red,4,[[0,34],[11,33],[24,27],[29,31]]);
    line(paper,2,[[2,37],[3,42],[5,37],[8,37],[10,41],[13,36]]);
    line(paper,3,[[18,34],[21,40],[24,29]]);
    line(gold,2.5,[[3,44],[16,45],[24,39],[33,42]]);
    g.restore();
  }
  dot(210,37,8,4,gold);dot(207,37,2,2,ink);dot(213,37,2,2,ink);
  rect(105,71,149,30,'#73372a');rect(107,74,145,24,'#234340');
  for(let i=0;i<6;i++)flower(119+24.1*i,86,10.8,i%2?gold:'#ab5043');

  rect(2,105,252,50,'#1c2a29');rect(3,107,250,46,red);
  rect(3,109,250,41,'#307662');rect(3,112,250,35,'#224c42');
  for(let i=0;i<2;i++){
    g.save();g.translate(i?254:2,130);g.scale(i?-1:1,1);
    for(let j=0;j<2;j++){
      g.save();g.scale(1,j?-1:1);
      for(const [w,c]of [[8,ink],[6,peach],[4,red],[1.35,gold]])line(c,w,[[16,3],[25,12],[36,15],[53,9],[61,10],[69,5],[78,5]]);
      line('#89a773',3,[[35,4],[55,4],[69,12],[75,10]]);
      line(paper,1.6,[[16,0],[26,6],[37,9],[49,6]]);
      g.restore();
    }
    flower(20,0,18,'#b95f38');flower(43,0,8,lake);
    dot(65,0,7,4,peach);dot(64,0,5,3,red);
    for(const [j,c,w]of [[77,ink,5],[78,paper,1],[80,gold,2],[84,ink,4],[88,red,4],[92,gold,1.5],[95,ink,2]]){
      line(c,w,[[j,-18],[j-2,-12],[j+3,0],[j-2,12],[j,18]]);
    }
    g.restore();
  }
  rect(2,159,159,54,'#1b3540');
  for(const [j,c,w]of [[7,paper,2],[10,red,6],[17,gold,2],[22,'#679b7c',3],[74,peach,4],[79,paper,1.2],[82,red,4],[89,paper,2],[94,ink,3],[100,gold,1.4],[104,'#326456',4],[111,ink,1.4]])rect(j,160,w,52,c);
  for(let i=0;i<3;i++) {
    const y=169+16*i;
    line(gold,8,[[24,y],[37,y-3],[50,y],[58,y]]);
    line(red,5.6,[[24,y],[37,y-3],[50,y],[59,y]]);
    line(peach,1.6,[[30,y],[37,y-3],[52,y]]);
    dot(64,y,3,4,paper);dot(64,y,1.9,2.8,leaf);
  }
  rect(164,159,90,54,'#652d29');
  rect(165,162,88,48,'#b34736');rect(165,166,88,40,'#203d41');
  rect(165,169,88,34,'#8e3328');rect(165,172,88,28,'#9d4833');
  for(let i=0;i<2;i++){
    g.save();g.translate(i?254:164,186);g.scale(i?-1:1,1);
    for(const [d,c,w]of [[26,ink,5],[24,gold,2],[20,lake,5],[16,ink,4],[13,paper,1.7],[11,peach,2],[8,red,4],[7,gold,1.6]]){
      line(c,w,[[d,-22],[d+9,-13],[d+9,13],[d,22]]);
    }
    dot(13,0,6.1,6.1,ink);dot(13,0,4,4,peach);dot(13,0,2.8,2.8,red);g.restore();
  }
  rect(2,218,252,36,'#612a21');rect(3,221,250,30,red);rect(3,223,250,25,lake);
  for(let i=0;i<8;i++){
    const x=19+31*i;dot(x,235,14,10,ink);dot(x,235,13,8.6,gold);dot(x,235,11,7,leaf);
    flower(x,235,7.8,peach);
  }
}


// Pan tiles and round covers. A low side light brings out each overlap.
function paintWestGate(g,lamps) {
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  box(0,0,256,256,lamps?'#000':'#33383b');
  if(lamps)return;
  let seed=1670;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function circle(x,y,r,c){
    g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();
  }
  const shade=k=>'rgb('+k+','+(k+3)+','+(k+8)+')';
  const a=248/12;
  for(let j=0;j<8;j++)for(let i=0;i<12;i++){
    const x=4+a*i,y=4+16*j,c=87+Math.floor(rnd()*22);
    box(x,y,a+.6,16.2,shade(c));box(x,y,a,1,shade(c+24));
    box(x,y+14,a,2,shade(c-39));box(x+2,y,3,16,shade(c-23));
    box(x+a-3,y+1,2,13,shade(c+15));
  }
  for(let i=0;i<12;i++)for(let j=-1;j<8;j++){
    const x=4+a*i+a*.5,y=4+j*16+8,c=103+Math.floor(rnd()*34);
    const y0=Math.max(3,y),h=Math.min(133,y+16)-y0;
    box(x-5.3,y0,11.4,h,shade(42));box(x-4,y0,8,h,shade(c-34));
    box(x-2.8,y0,5.3,h,shade(c));box(x-2,y0,2,h,shade(c+33));
    box(x-4,y0+h-2,8.4,2,shade(48));box(x-4,y0+h-2.9,7.4,1,shade(149));
  }
  for(let j=0;j<550;j++)box(4+246*rnd(),5+126*rnd(),.4+2*rnd(),.4+2.8*rnd(),rnd()<.5?'#a5a09655':'#403e4f48');
  box(2,135,252,32,'#343032');
  for(let j=0;j<8;j++){
    const x=19.5+31*j;
    for(const [r,c]of [[14.9,'#141c23'],[13.4,'#bfb8a9'],[12.2,'#575c63'],[9,'#252e30']])circle(x,150,r,c);
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4;
      circle(x+6.2*Math.sin(a),150+6.2*Math.cos(a),2.65,'#9d988c');
      circle(x+6*Math.sin(a),150+6*Math.cos(a),1.7,'#6b6561');
    }
    circle(x,150,2.6,'#c2bbaa');
  }
  box(3,170,143,83,'#633527');
  for(let i=0;i<14;i++){
    const x=4+10*i;
    box(x,171,9.1,81,['#a76b4d','#ae7354','#9e5743','#9d5c45'][i%4]);
    box(x,172,1.12,79,'#bc8969');
    for(let j=0;j<12;j++)box(x+8*rnd(),173+56*rnd(),.2+rnd(),6+17*rnd(),rnd()<.5?'#f6c29326':'#48261638');
  }
  box(150,170,103,83,'#b8ad95');
  for(let i=0;i<1246;i++)box(151+98*rnd(),171+79*rnd(),.3+2.4*rnd(),.35+1.2*rnd(),rnd()<.5?'#66473332':'#fffbe745');

  // The side of the dragon head shows a prominent rim and concentric eye.
  box(218,174,35,36,'#7b835f');
  for(const [r,c]of [[16,'#293839'],[14.6,'#d3b36b'],[12,'#3b4d48'],[10.2,'#d9d1ac'],[7.6,'#723828'],[6,'#1f211b']])circle(235.4,192,r,c);
  circle(232,189,2.3,'#f5edcf');circle(238,194,1.2,'#ddb668');
  box(218,217,35,35,'#64312d');
  for(const [d,c]of [[1,'#ddb482'],[3,'#5a302a'],[5,'#2e4947'],[7,'#934432']])box(218+d,217+d,35-2*d,35-2*d,c);
  circle(235.5,234.5,8.6,'#302526');circle(235.5,234.5,6.5,'#ccab82');circle(235.5,234.5,4.6,'#a95036');
}

// The south lawn windows have a two-leaf sash and three panes in the
// round head. The masonry wave below the eaves is a continuous spiral.
function paintCapital(g,lamps){
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const path=(a,c,w,close=false)=>{
    g.beginPath();g.moveTo(...a[0]);
    for(let j=1;j<a.length;j++)g.lineTo(...a[j]);
    if(close){g.closePath();g.fillStyle=c;g.fill();}
    else{g.strokeStyle=c;g.lineWidth=w;g.stroke();}
  };
  const blue='#82badb',hi='#c7e5f1',dark='#2c4654';
  if(!lamps)fill(0,0,256,256,'#e1d9c8');
  // A cool shadow behind the sash changes to reflected sky in the upper panes.
  for(const a of [0,1]){
    const x=4+a*126,w=a?122:118,y=a?64:4,mid=x+w*.5,h=171-y;
    const pane=(l,t,b,d,i,j)=>{
      if(lamps){
        if((a&&j>0)||(!a&&i<2))fill(l,t,b,d,j<2?'#90633e':j<4?'#a67949':'#59402e');
        else fill(l,t,b,d,j>2?'#222421':'#3a4141');
        return;
      }
      fill(l,t,b,d,dark);
      fill(l+1.9,t+2.4,b-2.4,d-2.8,(a?['#465b69','#42546a','#2c455a','#274051','#304252','#213545']:['#608093','#68889a','#617d8b','#526c7b','#455d6a','#384d5c'])[j]);
      fill(l+2.3,t+3,b*.22,d-4,'#b1ced432');
      if((j+i)%3===0)fill(l+2.4,t+2.5,b-4,d-4,'#c5dacc19');
      path([[l+3,t+d-1],[l+b-1,t+d-1],[l+b-1,t+3]],'#abcad8ab',1);
    };
    if(!lamps){
      fill(x-1,y,w+2,h+1,dark);fill(x+2,y+3,w-4,h-5,blue);
      for(const u of [x+3,mid-4,mid+2,x+w-5])fill(u,y+4,1.4,h-7,hi);
    }
    if(a){
      const arc=(r,bot)=>Array.from({length:25},(_,i)=>[mid+r*Math.cos(i*Math.PI/24),bot-r*Math.sin(i*Math.PI/24)]);
      if(!lamps){
        path(arc(61,65),dark,0,true);path(arc(59,65),blue,0,true);
        path(arc(55,65),'#344f62',0,true);path(arc(49,65),'#374c62',0,true);
        path(arc(58,65),hi,1.6);
      }else path(arc(54,65),'#574234',0,true);
      for(const u of [mid-20,mid+20]){
        fill(u-3,12,6,54,lamps?'#000':blue);
        if(!lamps)fill(u-2.4,14,1.3,51,hi);
      }
    }
    for(let i=0;i<4;i++)for(let j=0;j<(a?4:6);j++){
      const start=a?y+7:j<2?y+5:y+62,count=a?4:j<2?2:4;
      const v=(a?h-12:j<2?49:h-67)/count;
      const u=(w-14)*.25;
      pane(x+5+i*u+(i>1?6:0),start+(a?j:j%2+(j>3?2:0))*v,u-2.3,v-2.6,i,j+a*2);
    }
    if(!lamps){
      fill(x+2,a?66:61,w-4,1.4,hi);fill(x+3,a?69:64,w-6,1.2,'#31526e');
    }
  }
  if(lamps){
    fill(228,226,26,28,'#ffe3a1');
    return true;
  }
  fill(2,177,252,44,'#bcb2a3');
  for(const [dy,c,w]of [[1.6,'#796f61',5.5],[-.8,'#f4ecdd',4.5],[.4,'#ded6c7',2.4]]){
    for(let i=-1;i<=6;i++){
      const u=5+41*i,v=198+dy;
      const a=[[u-7,v+20],[u+1,v+1]];
      for(let j=0;j<=38;j++){
        const r=21-j*.49,t=Math.PI+j*.232;
        a.push([u+21+r*Math.cos(t),v+r*.91*Math.sin(t)]);
      }
      path(a,c,w);
    }
  }
  fill(0,175,256,2,'#756a5c');fill(0,219,256,2,'#f6eee1');
  // The narrow vent and the hooded lamps have separate UV islands.
  fill(3,226,217,27,'#8d8373');
  for(let i=0;i<18;i++){
    fill(6+12*i,229,9,22,'#464641');
    fill(7+12*i,231,9,3,'#343532');
    fill(6+12*i,242,10,2,'#77796e');
  }
  fill(226,225,29,30,'#fffcdf');
  return true;
}

// Broad smooth courses, the three offsets of the plinth, and slate.
// The four bands have matching borders for adjoining slabs.
function paintCapitalEdge(g,lamps){
  if(lamps)return true;
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  let seed=1923;
  const pick=n=>((seed=Math.imul(seed,16807)>>>0)%n);
  fill(0,0,256,256,'#e9e2d3');
  for(let i=0;i<4;i++){
    const y=4+i*25;
    for(let j=-1;j<5;j++){
      const u=4+49.6*j+24.8*(i%2);
      fill(u,y,49.6,25,['#ebe4d6','#eae2d4','#e8e0d1','#e9e3d5','#ece5d7'][pick(5)]);
      fill(u,y,.76,25,'#988b781d');
      for(let k=0;k<7;k++)fill(u+pick(41),y+pick(22),pick(7)+2,pick(4)+1,pick(2)?'#fff8e815':'#c7bdab19');
    }
    fill(0,y,256,1.16,'#afa494');fill(0,y+1.2,256,.84,'#fff9eb');
  }
  fill(0,104,256,1.2,'#afa494');
  fill(0,108,256,56,'#776f62');
  const stone=['#acaa9e','#bab29f','#9f9f9b','#ccc4b4','#bcad93','#c2bcb1','#929493'];
  for(let i=0;i<3;i++)for(let j=-1;j<11;j++){
    const x=4+24.8*j+12.4*(i%2),y=111+i*16;
    fill(x+.68,y+.6,23.48,14.8,stone[pick(7)]);
    fill(x+1,y+1,22.6,1.4,'#faf6e593');
    fill(x+1,y+2,.91,12.6,'#eee4cc93');
    fill(x+1,y+14,23,1.25,'#635e5680');
    for(let k=0;k<6;k++)fill(x+pick(18)+2,y+pick(10)+2,pick(4)+2,1+pick(3),pick(2)?'#f1efe042':'#7b7e7838');
  }
  fill(0,164,256,92,'#454850');
  for(let i=0;i<7;i++)for(let j=-1;j<13;j++){
    const x=4+20.667*j+10.333*(i%2),y=168+i*12;
    fill(x+.21,y+.81,20.17,11.03,['#5c6065','#626469','#626367','#696a70','#63666b'][pick(5)]);
    fill(x+.8,y+11.1,19,.71,'#95929279');
    if(!pick(4))fill(x+3,y+2,1.46,9,'#38374132');
  }
  return true;
}

// Glazing, paired timber entrance doors and the carved panel band.
// No banners or inscriptions are part of the permanent facade.
function paintCapitalGate(g,lamps){
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const disk=(x,y,w,h,a,c)=>{g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fillStyle=c;g.fill();};
  if(!lamps){
    fill(0,0,256,256,'#e3dacc');
    fill(2,2,109,128,'#5e4b3b');fill(5,5,102,122,'#cda556');
  }
  for(const x of [10,59]){
    if(!lamps){
      fill(x-2,8,47,117,'#f0d797');fill(x,10,43,113,'#cba051');
      fill(x+3,12,37,101,'#584d37');fill(x+5,13,34,99,'#435c69');
      for(let i=0;i<4;i++)fill(x+6+8*i,15,2,97,'#9bb6bf55');
      fill(x+5,56,34,3,'#dde5df3a');
      fill(x+5,115,34,4,'#957641');
    }else fill(x+5,14,34,98,x>50?'#eaaf69':'#be8858');
  }
  for(const [x,w,low]of [[116,61,0],[183,68,1]]){
    if(!lamps)fill(x,3,w,126,'#80a9bd');
    for(let j=0;j<4;j++)for(let i=0;i<2;i++){
      const u=x+4+i*(w/2-2),v=7+j*30;
      if(lamps)fill(u,v,w/2-6,26,low?'#443c2e':'#1e2220');
      else{
        fill(u,v,w/2-5.7,26.8,'#1f3546');
        fill(u+2,v+2,w/2-8.3,24.3,['#435e78','#4f667b','#334d61','#253849'][(j+low)%4]);
        fill(u+3,v+3,2,22,'#8396aa66');
      }
    }
  }
  if(lamps)return true;
  // paired volutes above the central round-headed window on the end walls
  for(const s of [-1,1]){
    for(const j of [0,1]){
      const x=66+s*(42-j*7),y=155+j*40;
      for(let i=0;i<45;i++){
        const t=1.54+i*.215,r=19-i*.39;
        const u=x+s*r*Math.cos(t),v=y+r*Math.sin(t);
        disk(u,v+3,3.8,4,0,'#827561');disk(u,v-.9,3.8,4,0,'#f1e8d8');
      }
    }
    for(const [i,c]of [[2,'#776d5b'],[-2,'#f4ecda'],[0,'#c0b7a5']]){
      disk(66+s*16+i,186,6,46,s*.28,c);disk(66+s*9+i,178,4,41,s*.09,c);
    }
  }
  for(let j=0;j<3;j++){
    const x=136+j*38;
    fill(x,135,37,40,'#9e9180');fill(x+1,136,34,37,'#f7f0df');fill(x+3,138,31,34,'#d7cbbb');
    for(let i=0;i<8;i++){
      const t=Math.PI*i/4,u=x+18.5+7*Math.cos(t),v=154+7*Math.sin(t);
      disk(u+1,v+2,5.9,3.2,t,'#837a69');disk(u,v,6,3.2,t,'#e8ddc8');
    }
    disk(x+18.5,154,3.1,3.1,0,'#fff9de');
  }
  fill(135,181,70,71,'#f0f0e9');
  for(let i=0;i<28;i++)fill(137,184+i*2.3,65,.9,'#848783');
  disk(170,216,28,28,0,'#646b70');
  for(let i=0;i<5;i++){
    const t=i*2*Math.PI/5;
    disk(170+12*Math.cos(t),216+12*Math.sin(t),12,7,t+.3,'#44494a');
  }
  for(let i=0;i<12;i++){
    const t=i*Math.PI/6;
    disk(170+17*Math.cos(t),216+17*Math.sin(t),12,1,t,'#c1c4c0');
  }
  for(let i=1;i<7;i++){
    g.beginPath();g.arc(170,216,i*4.5,0,Math.PI*2);g.strokeStyle='#b8bdb9';g.lineWidth=1;g.stroke();
  }
  disk(170,216,4,4,0,'#dbdcd8');
  fill(208,181,46,71,'#f2eee5');
  for(let i=0;i<18;i++)fill(211,185+i*3.5,40,1.9,'#707579');
  return true;
}
