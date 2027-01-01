// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintHaedongNorth:cell===8?paintHaedongSouth:cell===9?paintSongdoWest
    :cell===10?paintSongdoEast:cell===11?paintOldCourts:cell===12?paintOldValley
    :cell===13?paintSoraeSouth:cell===14?paintSoraeWest:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Rason. Drawings of the captions and the shallow floral relief. The
// guide stone has a readable title and broken marks in place of its text.
function paintHaedongNorth(g,lamps) {
  if(lamps)return;
  const box=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const circle=(x,y,r,c)=>{
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  };
  function cut(c,p){
    g.fillStyle=c;g.beginPath();g.moveTo(...p[0]);
    for(const v of p.slice(1))g.lineTo(...v);
    g.fill();
  }
  g.save();
  g.beginPath();g.rect(0,0,256,256);g.clip();
  g.textAlign='center';g.textBaseline='middle';
  box(0,0,256,256,'#d9d7ca');
  // Pale gilding inside a narrow stepped edge. The two small fasteners
  // lie outside the three brush letters on the exposed balcony beam.
  for(const [n,c] of [[0,'#493625'],[4,'#c9a26c'],[5,'#554432'],[7,'#ac885a'],[8,'#251f1d']])
    box(n,n,169-2*n,63-2*n,c);
  for(const x of [12,157])for(const y of [13,50])circle(x,y,1.4,'#ab8356');
  function mark(x,y,c){
    const stroke=(t,p)=>{
      g.lineJoin='round';g.lineCap='round';
      g.beginPath();g.strokeStyle=c;g.lineWidth=t;g.moveTo(x+p[0],y+p[1]);
      for(let i=2;i<p.length;i+=2)g.lineTo(x+p[i],y+p[i+1]);
      g.stroke();
    };
    stroke(4.3,[20,2,21,4,15,11,7,15]);
    stroke(4.5,[20,6,33,13]);
    stroke(3.7,[4,21,9,22,34,19,38,20]);
    stroke(3.7,[17,26,13,30,15,34,21,36,28,34,31,30,29,26,22,25,17,27]);
    stroke(4.2,[49,6,53,7,67,4]);
    stroke(4.3,[60,6,57,14,49,22]);
    stroke(4.1,[57,13,65,18]);
    stroke(3.6,[67,13,76,11]);
    stroke(4.2,[74,2,78,4,76,24]);
    stroke(4.3,[57,25,58,33,79,31]);
    stroke(4.4,[114,2,117,4,116,34]);
    stroke(4,[108,5,107,31]);
    stroke(3.7,[109,17,115,16]);
    stroke(4.5,[87,8,89,25,101,21]);
    stroke(3.5,[88,8,100,6]);
  }
  mark(24,14,'#0e0e0c');mark(23,13,'#d2ae73');
  function bud(x,y,r,shade){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4;
      const at=(u,v)=>[x+r*(Math.cos(a)*u-Math.sin(a)*v),y+r*(Math.sin(a)*u+Math.cos(a)*v)];
      cut(shade,[at(.12,0),at(.43,.26),at(.76,.25),at(1,0),at(.73,-.18),at(.54,-.2)]);
      cut('#f1edde',[at(.21,.04),at(.49,.183),at(.75,.151),at(.927,0),at(.6,.038)]);
      cut('#c0bcaf',[at(.21,-.01),at(.56,-.14),at(.76,-.085),at(.88,-.055)]);
    }
    circle(x,y,r*.3,shade);circle(x,y-r*.042,r*.21,'#f4f0df');
  }
  box(169,0,87,63,'#a6a297');bud(211,31,28,'#716f66');
  box(0,62,256,42,'#c6c3b6');
  for(let i=0;i<7;i++){
    const x=20+i*36;
    if(i%2===0)bud(x,83,14,'#958e7e');
    for(const d of [-1,1]){
      cut('#9e9c94',[[x,83],[x+d*9,76],[x+d*19,76],[x+d*23,71],[x+d*16,82],[x+d*10,86]]);
      cut('#efe8d7',[[x,81],[x+d*7,75],[x+d*16,75],[x+d*23,70],[x+d*17,77],[x+d*9,78]]);
      if(i%2===0)continue;
      cut('#e1ded2',[[x,80],[x+d*9,86],[x+d*17,88],[x+d*7,90],[x,96]]);
    }
  }
  box(0,104,256,52,'#cecabf');
  for(let i=0;i<9;i++){
    const x=13+28.6*i;
    for(const [r,c] of [[14,'#696f69'],[12,'#c1bfb1'],[10,'#e4ddca'],[7,'#b3b1a4']])
      circle(x,129,r,c);
    circle(x-1,127,5,'#e1dcca');
    box(x+11.3,111,5,37,'#869991');box(x+11.7,111.8,3.4,36,'#c2cbc0');
  }
  box(0,156,256,100,'#bbb9b3');
  for(let i=0;i<870;i++){
    const x=(127.1097*i+8.2)%256,y=156+(i*54.1468)%100;
    circle(x,y,.34+(i%6)*.151,i%2?'#8f8c86':'#e9e3d6');
  }
  function inscription(s,x,y,size,col){
    g.font='bold '+size+'px "Noto Serif CJK KR",Batang,serif';g.fillStyle=col;g.fillText(s,x,y);
  }
  for(let i=0;i<3;i++){
    inscription('勝戰臺'[i],23,179+26*i,24,'#d5d2c8');
    inscription('勝戰臺'[i],22,178+26*i,24,'#a19b95');
  }
  for(let i=0;i<4;i++)inscription('승전대비'[i],65,176+20*i,18,'#8a3a32');
  inscription('승전대비',171,175,17,'#8f3a2e');
  for(let j=0;j<8;j++)for(let i=0;i<(j===7?22:32);i++){
    if((5*j+3*i+1)%13<2)continue;
    box(99+i*4.42,190+j*7,2.1+(i+j)%3*.38,2.4+(i+4*j)%4*.37,j===1?'#985240':'#686563');
  }
  g.restore();
}

// Kyongsong. The old shrine sign reads from right to left. The gate and
// side quarters use a wood grille and two different painted beam courses.
function paintHaedongSouth(g,lamps) {
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  function plane(c,p){
    g.beginPath();g.moveTo(...p[0]);
    for(const v of p.slice(1))g.lineTo(...v);
    g.fillStyle=c;g.fill();
  }
  g.save();g.beginPath();g.rect(0,0,256,256);g.clip();
  g.textAlign='center';g.textBaseline='middle';
  rect(0,0,256,256,'#574134');
  for(const [x,w,s] of [[2,121,'祠北靖'],[126,128,'堂賢養']]){
    for(const [i,c] of [[0,'#a47d51'],[2,'#5a3d25'],[3,'#c4ac80'],[4,'#282322']])
      rect(x+i,1+i,w-i*2,51-2*i,c);
    g.font='bold 32px "Noto Serif CJK KR",Batang,serif';
    for(let i=0;i<s.length;i++){
      const u=x+w/2+(i-1)*(w/3.49);
      g.fillStyle='#0e0c0c';g.fillText(s[i],u+1.6,27.2);
      g.fillStyle='#e3cba1';g.fillText(s[i],u,25.9);
    }
  }
  rect(0,52,122,45,'#2c3131');
  for(let i=0;i<20;i++){
    const x=4.2+i*5.8;
    rect(x,54,2.3,42,'#6a7159');rect(x+.6,54,.73,40,'#96937b');
  }
  for(let i=0;i<7;i++)rect(2,55+i*6.2,116,1.7,'#707258');
  rect(122,52,134,45,'#282629');
  for(let i=0;i<3;i++){
    const x=129+40.6*i;
    rect(x,58,36,33,'#c7baa1');rect(x+2,60,32,29,'#827b69');
    rect(x+4,62,28,25,'#d0c5ad');
    plane('#4d4b43',[[x+4,76],[x+12,71],[x+18,70],[x+25,72],[x+32,75],[x+23,77],[x+18,79],[x+13,77]]);
    dot(x+18,74,3,'#776c4b');
  }
  function wreath(x,y,r){
    const fill=(v,c)=>dot(x,y,r*v,c);
    fill(1,'#30292a');fill(.9,'#487363');
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,ca=Math.cos(a),sa=Math.sin(a);
      const p=(u,w)=>[x+r*(u*ca-w*sa),y+r*(u*sa+w*ca)];
      plane('#c8af78',[p(.21,0),p(.49,.31),p(.82,.228),p(.973,0),p(.82,-.209),p(.46,-.296)]);
      plane('#8f3b30',[p(.28,0),p(.56,.24),p(.81,.14),p(.88,0),p(.76,-.118),p(.51,-.212)]);
      plane('#e87c4a',[p(.36,0),p(.62,.13),p(.73,0),p(.52,-.133)]);
    }
    fill(.34,'#282924');fill(.26,'#e8b55e');fill(.171,'#a35734');
  }
  rect(0,97,256,41,'#292c2c');rect(0,99,256,37,'#b29561');
  rect(0,101,256,33,'#386052');rect(0,104,256,27,'#74a596');
  rect(0,106,256,23,'#29463b');
  for(let i=0;i<7;i++){
    const x=20+36*i;
    if(i%2){
      plane('#a0b192',[[x-20,117],[x-7,112],[x,105],[x+7,112],[x+20,117],[x,130]]);
      plane('#3b6f78',[[x-14,117],[x,110],[x+14,117],[x,126]]);
      dot(x,117,3.8,'#ccb581');
    }else wreath(x,117,16);
  }
  rect(0,138,256,64,'#31433a');
  wreath(34,170,28);
  for(let i=0;i<6;i++){
    const x=86+i*30;
    rect(x-14,143,28,50,'#2f3535');
    rect(x-13,144,25,48,'#69624e');
    for(const [r,c]of [[15,'#262826'],[13,'#aa8e6f'],[11,'#43372b'],[9,'#221f20'],[7,'#968067']])dot(x,169,r,c);
    dot(x-.3,169,4.6,'#4f4d3e');
  }
  // A chipped edge, rounded corners and staggered joints on the garden
  // wall. Each course returns to the same joint at the edge of the tile.
  const stone=['#afa188','#b9ad97','#9c8a77','#a39986','#908574','#b6a78c','#b2a08b'];
  rect(0,201,256,55,'#746658');
  for(let i=0;i<5;i++){
    const y=203+i*10.23,n=[12,10,15,11,13][i],w=247/n;
    const edge=j=>4+j*w+w*(.237*Math.cos(j*6*Math.PI/n+i)+.46*(i%2));
    for(let j=-1;j<=n;j++){
      const k=(j+n)%n+43*i,x=edge(j),b=edge(j+1),width=b-x;
      const h=.8+Math.sin(5.21*k)*1.33,r=2.3+Math.cos(k*2.54)*1.16;
      const c=stone[(k*4+i)%stone.length];
      plane(c,[[x+.9,y+3.3],[x+r,y+h],[x+width*.56,y+.3],[b-2.19,y+1.15],
        [b,y+3.43],[b-1.18,y+9.88-r*.4],[b-r-1,y+9.54],[x+4.6,y+9.8],[x+.8,y+7.06]]);
      plane('#c7b9a0',[[x+1.1,y+3.5],[x+3.51,y+1.12],[x+width*.6,y+.67],[b-3.07,y+2.2],[x+5.38,y+2.51]]);
      plane('#8e806c',[[x+.8,y+7.07],[x+4.63,y+9.8],[b-r-1,y+9.56],[b-7.3,y+8.77],[x+4.51,y+8.42]]);
      if(k%3)dot(x+width*.43,y+5.6,.71,'#958977');
    }
  }
  g.restore();
}

// The two Kaesong cells reuse the same swatches for limestone, pale
// granite and live turf. The lower right corner is unique to each site.
function paintSongdoStone(g,east){
  let s=east?82693:713623;
  const rain=()=>((s=(s*1664525+1013904223)>>>0)/4294967296);
  const box=(c,...r)=>{g.fillStyle=c;g.fillRect(...r);};
  const stroke=(c,w,path)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();
    g.moveTo(...path[0]);
    for(const p of path.slice(1))g.lineTo(...p);
    g.stroke();
  };
  const field=(x,y,w,h,c,pal,n)=>{
    box(c,x-2,y-2,w+4,h+4);
    for(let i=0;i<n;i++){
      const a=x+rain()*(w-4),b=y+rain()*(h-2);
      const length=.48+3.1*rain()**3;
      box(pal[i%pal.length],a,b,length,.51+1.19*rain());
    }
  };
  const fissure=(x,y,u,v,c)=>{
    const line=[];
    for(let i=0;i<7;i++){
      const t=i/6;
      line.push([x+u*t+rain()*2.1-1,y+v*t+rain()*2.2-1]);
    }
    stroke(c,.52+rain()*.49,line);
  };
  function grains(x,y,w,h,count,palette){
    for(let i=0;i<count;i++){
      const a=x+4+rain()*(w-8),b=y+4+rain()*(h-8);
      // Small mineral inclusions and irregular patches, clustered
      // differently on sunny granite and the shaded field stones.
      const c=palette[i%palette.length];
      for(let j=0;j<6;j++){
        const u=a+rain()*3-1.5,v=b+rain()*3-1.5;
        stroke(c,.38+rain()*.71,[[u,v],[u+.22+rain()*.92,v+.36-rain()*1.1]]);
      }
    }
  }
  box('#77705b',0,0,256,256);
  field(4,4,114,100,east?'#c6bfae':'#d4bd9f',
    ['#ece4cf','#a49b8d','#b6a387','#9b8e74','#c6af8b','#e5ddc7'],415);
  for(let i=0;i<17;i++)fissure(8+rain()*77,9+rain()*68,6+rain()*21,4+rain()*16,i%2?'#b4a08a':'#d6cbb5');
  field(126,4,126,100,'#e4e3d9',
    ['#979992','#c1bdb2','#e8e6db','#fffbed','#b7b8ad','#d2cfc7','#f9f5e7'],576);
  for(let i=0;i<8;i++)fissure(128+rain()*78,8+rain()*76,15+rain()*22,12,'#cfccc0');
  // A pale base keeps the winter snow on the top of the turf bright.
  field(4,112,137,140,'#ece9d9',['#dfd5bc','#f8f4dc','#c6c19e','#e2dfc8'],651);
  for(let i=0;i<177;i++){
    const x=11+rain()*123,y=119+rain()*126;
    const p=[x,y];
    stroke(i%3?'#fdf8e9':'#cdc5a3',.94,[[x-3,y-1],p,[x+1+rain()*3,y-3]]);
    if(i%2===1)stroke('#dcd3b9',.88,[p,[x-2,y+3]]);
  }
  grains(4,4,114,100,163,['#868276','#a08461','#f6e4c2','#b0a496']);
  grains(126,4,126,100,151,['#807963','#e8e6de','#ccc4b7','#9b9d92']);
  for(let i=0;i<198;i++){
    const u=10+rain()*124,v=118+rain()*127;
    stroke(i%2?'#d3caac':'#f9f4df',.81+rain(),[[u-1.2,v+1],[u,v],[u+3.71*rain(),v-1-rain()*2]]);
  }
  if(east){
    // Streaks follow the full height of the paired shafts. The dark
    // sheltered face is rougher and has heavier growth near the ground.
    for(let j=0;j<2;j++){
      const x=j?208:149,w=j?44:51;
      field(x,112,w,140,j?'#a2a295':'#c8c6b7',
        ['#b5af9b','#8e9084','#dfdccb','#c7c3b4','#858378','#e9e5d6'],248);
      for(let i=0;i<21;i++){
        const u=x+2+rain()*(w-9),v=116+rain()*88;
        fissure(u,v,2,14+rain()*27,i%2?'#a1a293':'#d2d1c3');
      }
      for(let i=0;i<52;i++){
        const a=x+3+rain()*(w-9),b=248-116*rain()**2;
        const p=['#77796e','#888967','#c5c1aa','#a2a486'][i%4];
        for(let t=0;t<6;t++){
          const p0=a+rain()*3.9,p1=b+rain()*2.92;
          stroke(p,.44+rain()*.74,[[p0,p1],[p0+.49,p1-.9]]);
        }
      }
      grains(x,112,w,140,177,['#cfcbbe','#948f7a','#9c9688','#e6e2d6']);
      for(let k=0;k<8;k++){
        const a=x+7+rain()*(w-15),b=128+rain()*103;
        stroke(k%2?'#908975':'#aeaa9f',.57,[[a,b],[a+2.1,b+3.6],[a+2.62,b+6.93],[a+.32,b+10.12]]);
      }
    }
    return;
  }
  field(149,112,48,140,'#29313a',['#3a4143','#4c5050','#232833','#495050'],188);
  // The photograph resolves three uneven lines on the tablet. Preserve
  // their rhythm as abrasions without supplying a conjectural inscription.
  for(let j=0;j<3;j++){
    const x=187.4-j*13.8;
    for(let i=0;i<13-j;i++){
      const y=117+9.95*(i+j);
      stroke('#706d60',.67,[[x-2.91,y+1.1+rain()],[x-1,y+2.8],[x+2.64,y+1.6]]);
      stroke('#8f8978',.71,[[x+1.44*rain(),y+.88],[x+1.12*rain(),y+5.9]]);
      for(let k=0;k<6;k++){
        const a=x+8*rain()-4,b=y+rain()*5.7;
        const c=['#aba48b','#a19a83','#716d64','#c4b99e','#60615c'][Math.floor(rain()*5)];
        stroke(c,.71+rain()*.44,[[a,b],[a+rain()*3.1-1.6,b+.61],[a+rain()*3-1,b+1.37+rain()*1.57]]);
      }
    }
  }
  field(205,112,47,68,'#c6c5b5',['#dddaca','#b4b19c','#959787','#f1efdd'],241);
  for(let i=0;i<6;i++){
    const x=206.6+i*7.91;
    stroke('#9f9d8d',1.61,[[x,114],[x-.24,146],[x+1.84,180]]);
    stroke('#e2ddcc',1.15,[[x+2,112],[x+2,146],[x+3.86,180]]);
  }
  field(205,188,47,64,'#c2bba3',['#d8cfb9','#a39c88','#f1e9d4','#988e76'],272);
  for(let i=0;i<18;i++){
    const x=206+rain()*38,y=212+rain()*35;
    box(i%2?'#77785a':'#88836b',x,y,1+rain()*5,1+rain()*3);
  }
}
function paintSongdoWest(g,lamps){
  if(!lamps)paintSongdoStone(g,false);
}
function paintSongdoEast(g,lamps){
  if(!lamps)paintSongdoStone(g,true);
}

// Hand painted studies for two very different materials, each in one cell.
// Names stay legible in the same stroke order without relying on a system font.
function oldSitePaint(g,seed) {
  const rand=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  const band=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,r,t,d,c)=>{
    g.beginPath();
    g.moveTo(x,y);
    g.lineTo(r,t);
    g.strokeStyle=c;
    g.lineWidth=d;
    g.stroke();
  };
  const polygon=(points,c)=>{
    g.beginPath();
    points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));
    g.fillStyle=c;
    g.fill();
  };
  const dust=(x,y,w,h,n,d,a,b)=>{
    for(let j=0;j<n;j++){
      const s=(rand()*.77+.23)*d;
      band(x+(w-s)*rand(),y+(h-s)*rand(),s,s*(.27+.68*rand()),rand()<.417?a:b);
    }
  };
  return {rand,band,line,polygon,dust};
}

function paintOldValley(g,lamps) {
  if(lamps)return;
  const {rand,band,line,polygon,dust}=oldSitePaint(g,1735);
  band(0,0,256,256,'#877c6a');
  // Cracked quarry faces, buff granite and narrow dark lime joints.
  const colors=['#b3a58f','#b7aea1','#b0a491','#c8b9a8','#aea99a','#9b917f','#c2b6a1','#afa393'];
  function work(x,y,w,h,n,mean,rubble) {
    band(x,y,w,h,rubble?'#686151':'#665f54');
    const step=h/n;
    for(let j=0;j<n;j++){
      const count=Math.round((w-2)/(mean*(.92+.19*rand())));
      let u=x;
      for(let i=0;i<count;i++){
        const a=u,b=u=x+w*(i===count-1?1:(i+1+(rand()-.5)*.6)/count);
        const r=(b-a)*(.106+.15*rand()),s=(rubble?.69:.225)*step;
        const q=step*(.045+.04*rand()),t=y+j*step+q,f=y+(j+1)*step-q;
        const l=a+.52,m=b-.47,k=s*(.14+.33*rand());
        const p=[[l,t+k],[l+r*.51,t+k*.12],[m-r,t],[m,t+k*.83],
          [m-.23,f-k*.7],[m-r*.84,f],[l+r*.72,f-k*.17],[l+.14,f-k]];
        polygon(p,colors[Math.floor(rand()*colors.length)]);
        line(l+r*.43,t+k*.38,m-r*.89,t+.52,.85,'#fcf1d978');
        line(l+1.42,f-k*.44,m-.69,f-k*.49,1.02,'#4b3d334b');
        if(rubble&&rand()<.35)line(l+(m-l)*.31,t+.45,l+(m-l)*.475,f-.6,.57,'#3b30204f');
      }
    }
    dust(x,y,w,h,Math.round(w*h*.22),1.38,'#f4f0e04d','#2b241c47');
  }
  work(0,0,182,126,11,21,true);
  band(183,0,73,126,'#d8cdbc');
  dust(183,0,73,126,2407,1.29,'#fff3dc8a','#42383367');
  dust(183,0,73,126,271,2.95,'#957e6219','#48392124');
  for(let j=0;j<36;j++){
    const x=189+rand()*55,y=4+rand()*112;
    line(x,y,x+rand()*5,y+.7,1,'#5145393b');
  }
  work(0,126,256,68,4,33,false);
  work(0,194,145,62,5,17.7,false);
  band(145,194,111,62,'#deddcf');
  for(let j=0;j<874;j++){
    const x=148+rand()*102,y=195+rand()*54;
    line(x,y,x+rand()*3.4-2.24,y+rand()*2.95+.87,.76+rand(),rand()<.43?'#fcfae4a2':'#6e65524f');
  }
}

function paintOldCourts(g,lamps) {
  if(lamps)return;
  const {rand,band,line,polygon,dust}=oldSitePaint(g,928);
  band(0,0,256,256,'#49312d');
  band(0,0,256,54,'#303d50');
  dust(0,0,256,54,1650,1.28,'#998d8436','#10182845');
  // The five raised letters on the present eaves board and the three
  // recessed ones on the stone at the start of the outdoor exhibit.
  const ring=(x,y,w,h)=>Array.from({length:17},(_,i)=>{
    const a=i*Math.PI/8;return [x+w*Math.sin(a),y+h*Math.cos(a)];
  }).flat();
  const r=[[1,1,6,1,6,3.25,1,3.25,1,5.7,6,5.7]],a=[[8.4,.7,8.4,6.5],[8.4,3.4,10,3.4]];
  const k=[[1,7.64,8.2,7.64,8.2,10.3]];
  const b=[[1,.8,1,5.6,6,5.6,6,.8],[1,3,6,3]];
  const glyphs={
    '락':[...r,...a,...k],
    '랑':[...r,...a,ring(4.78,8.47,3.14,1.6)],
    '박':[...b,...a,...k],
    '물':[[1.95,.7,8.02,.7,8.02,3.11,1.95,3.11,1.95,.7],[.45,4.51,9.59,4.51],[5.1,4.51,5.1,6.12],[1.59,6.18,8.21,6.18,8.21,8.1,1.59,8.1,1.59,9.98,8.63,9.98]],
    '관':[[.73,1.36,5.86,1.36,5.86,5.5],[3.03,3.64,3.03,6.4],[.52,6.4,6.45,6.4],...a,[1.65,7.84,1.65,10,8.41,10]],
    '고':[[1.74,1.38,8.51,1.38,8.51,8.68],[4.05,4.38,4.05,8.73],[.59,8.73,9.6,8.73]],
    '분':[[2.1,.62,2.1,4.04,7.84,4.04,7.84,.62],[2.1,2.41,7.84,2.41],[.48,5.65,9.62,5.65],[5.22,5.65,5.22,8.03],[1.71,7.11,1.71,10,8.15,10]],
    '떼':[[2.4,1.5,.67,1.5,.67,8.94,2.48,8.94],[5.41,1.5,3.77,1.5,3.77,8.94,5.4,8.94],[7,.67,7,10],[7,5.29,5.27,5.29],[9.32,.56,9.32,10.16]]
  };
  function letters(ch,x,y,w,h,d,c) {
    for(const points of glyphs[ch])for(let i=2;i<points.length;i+=2){
      const u=x+w*points[i-2]/10,v=y+h*points[i-1]/10;
      const p=x+w*points[i]/10,q=y+h*points[i+1]/10;
      line(u,v,p,q,d,c);
      for(const [a,b] of [[u,v],[p,q]])band(a-d*.42,b-d*.39,d*.84,d*.78,c);
    }
  }
  Array.from('락랑박물관').forEach((ch,j)=>{
    const x=14+j*47.05;
    letters(ch,x+.44,11.28,40,30,5.03,'#172031');
    letters(ch,x,9.35,40,30,4.72,'#e7d3a8');
    letters(ch,x-.48,8.87,40,30,2.32,'#ffedc3');
  });

  // Terracotta pan and cap tiles with dark ends and irregular seams.
  band(0,54,149,86,'#a45940');
  for(let j=0;j<8;j++){
    const x=3+j*17.8;
    band(x,54,4.6,86,'#6c3026');
    band(x+.48,54,1.87,86,'#ae5d42');
    band(x+3.44,54,1.62,86,'#5f3327');
    band(x+6.04,54,4.87,86,'#bb6548');
    band(x+7.51,54,2.13,86,'#ca755a');
    for(let t=0;t<6;t++){
      const y=60+t*14;
      band(x,y,5.2,.9,'#381e21');
      band(x+5.56,y+4.28,12.16,1.44,'#7b3c2e');
      band(x+6.19,y+5.82,10.62,.8,'#dc8c6a');
    }
  }
  dust(0,54,149,86,1569,1.55,'#e9986836','#572f2a4d');
  // Deep set panes and inset woodwork.
  band(149,54,72,86,'#381f1d');
  for(let j=0;j<3;j++)for(let i=0;i<5;i++){
    const x=154+i*12.42,y=58+j*25.8;
    band(x,y,11.18,24.63,'#663d32');
    band(x+.94,y+1.17,9.6,22.79,j===0?'#56606a':j===1?'#414c54':'#2a333f');
    band(x+1.5,y+1.9,1.2,21.64,'#849aad66');
    for(let q=0;q<3;q++)band(x+1,y+5.34+q*6,9.51,.82,'#242633');
    band(x+5.18,y+1.35,.94,22.31,'#202231');
  }
  band(221,54,35,86,'#bf9d7c');
  dust(221,54,35,86,610,1.41,'#edd3a67f','#4f342b78');
  Array.from('고분떼').forEach((ch,j)=>{
    letters(ch,226.45,60.8+j*24.72,22,19.74,3.3,'#e2bd98');
    letters(ch,226.2,59.77+j*24.72,22,19.74,3.1,'#5f291a');
  });

  // The brick vault exhibit alternates three horizontal courses with a
  // vertical course. A few exposed faces carry incised rings or diamonds.
  band(0,140,155,116,'#49352b');
  const brick=['#a47d63','#a88261','#917565','#967f6b','#b89778','#b28c66'];
  for(let j=0;j<3;j++){
    const top=141+j*38;
    for(let l=0;l<3;l++)for(let i=0;i<9;i++){
      const x=1+i*18-(l%2)*6,y=top+l*6.32;
      const a=Math.max(.04,x),w=Math.min(154,x+17.21)-a;
      band(a,y,w,5.52,brick[Math.floor(rand()*brick.length)]);
      band(a+.23,y+.25,w-.45,.68,'#e2c29a82');
    }
    for(let i=0;i<20;i++){
      const x=1.07+i*7.63,y=top+18.92;
      band(x,y,6.89,17.92,brick[Math.floor(rand()*brick.length)]);
      band(x+.38,y,.7,17.8,'#e6cea780');
      if(rand()<.25)for(let t=0;t<3;t++){
        const u=x+3.5,v=y+3.7+5.4*t;
        for(const s of [-1,1])for(const f of [-1,1])line(u+s*2.13,v,u,v+f*2.37,.79,'#634331');
      }
    }
  }
  dust(0,141,154,114,2896,1.41,'#ffe6ba4e','#3628254d');
  band(155,140,101,66,'#e4dfd2');
  dust(155,140,101,66,1816,1.01,'#fff8df8a','#7c68584f');
  band(155,206,101,50,'#ebeadc');
  for(let j=0;j<814;j++){
    const x=158+rand()*94,y=207+rand()*43;
    line(x,y,x+rand()*3.6-1.14,y+rand()*2.31+.47,.7+rand(),rand()<.43?'#fbfae4a2':'#74694e4b');
  }
}

// Four separate niches, a pair of lotuses and a guardian mask belong to
// the dark eastern tower. The two samples below them are stone and pine.
function paintSoraeSouth(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#53535a');
  if(lamps)return;
  let seed=189;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const dot=(x,y,w,h,a,c)=>{
    g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const stroke=(a,c,w)=>{
    g.beginPath();g.moveTo(...a[0]);
    for(const p of a.slice(1)){
      if(p.length===2)g.lineTo(...p);
      else g.bezierCurveTo(...p);
    }
    g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const dark='#292d3b',haze='#6a737e',pale='#b4b4b1',rim='#8d9291';
  const cut=(p,w=3)=>{
    stroke(p,dark,w+1.3);stroke(p,rim,w);
    g.save();g.translate(-.34,-.7);stroke(p,pale,w*.43);g.restore();
  };
  const inset=(x,y,w,h)=>{
    rect(x-1,y-1,w+2,h+2,rim);rect(x,y,w,h,dark);
    rect(x+3,y+2,w-6,h-5,'#464b59');
    stroke([[x+2,y+h-2],[x+w-2,y+h-2],[x+w-2,y+2]],haze,1.55);
  };
  g.lineCap='round';g.lineJoin='round';
  inset(4,4,112,53);
  // The horns curve right out to the edges of the pedestal.
  for(const side of [-1,1]){
    g.save();g.translate(60,4);g.scale(side,1);
    cut([[12,16],[18,2,34,16,48,5],[44,15,32,19,23,21]],3.1);
    cut([[25,22],[35,14,49,22,39,27],[36,29,26,24,33,23]],2.4);
    cut([[19,32],[32,36,35,24,46,31],[51,36,40,42,40,34]],2.9);
    cut([[1,23],[10,11,17,17,28,16]],4.2);
    dot(12,24,8,5,-.38,pale);dot(9,24,3.8,4,.1,dark);dot(8,23,1.2,1.2,0,pale);
    cut([[6,27],[5,31,13,26,10,32]],2.1);
    cut([[0,34],[13,37,15,27,20,31],[28,38,17,47,1,45]],2.4);
    for(const x of [3,8,14])stroke([[x,36-x*.09],[x+.45,x===14?42:39]],pale,2.1);
    cut([[17,40],[25,39,26,36,31,38],[38,41,30,47,26,44]],1.7);
    g.restore();
  }
  cut([[55,15],[57,6,62,6,65,15],[60,19],[55,15]],2.2);
  cut([[58,20],[57,27,52,33,60,32],[65,32,63,26,62,23]],2.5);
  inset(4,63,112,55);inset(122,91,67,59);
  const figure=(x,y,s,prayer)=>{
    g.save();g.translate(x,y);g.scale(s,s);
    dot(0,0,15,21,0,dark);dot(0,-6,10,12,0,haze);dot(0,-6,9,11,0,dark);
    dot(0,-16,3.1,3.1,0,rim);dot(0,-9,6,7.1,0,rim);
    dot(-.4,-8,4.4,5.4,0,pale);stroke([[-3,-9],[-1,-9]],dark,.9);
    stroke([[1,-9],[3,-9]],dark,.9);stroke([[-1,-5.8],[1,-5.8]],haze,.9);
    cut([[-4,-3],[-12,-2,-11,10,-17,14],[-7,18,4,20,16,14],[11,10,12,-3,4,-3]],3.6);
    cut([[-5,-2],[-3,4,3,6,7,8]],2.1);
    cut([[6,-2],[1,5,-4,6,-7,10]],1.5);
    cut([[-7,1],[-12,10,-5,13,6,10]],2);
    if(prayer)cut([[9,7],[7,11,3,8,2,2]],2.2);
    else cut([[8,6],[10,11,1,13,-7,12]],2);
    cut([[-16,18],[0,21],[16,18]],1.5);
    g.restore();
  };
  figure(33,95,.86,true);figure(86,95,.86,false);figure(155.5,119,1.17,true);
  for(let i=0;i<4;i++){
    const x=8+26*i;
    cut([[x,67],[x+7,78,x+21,78,x+26,67]],2.2);
    cut([[x,66],[x+9,72,x+18,72,x+26,66]],1.1);
    stroke([[x,67],[x+1,79]],rim,2.3);
  }
  inset(122,4,67,82);
  // A standing celestial guardian with long sleeves and swept ends.
  dot(155,31,14,20,0,dark);dot(155,30,9,13,0,haze);
  for(const s of [-1,1]){
    g.save();g.translate(155,27);g.scale(s,1);
    cut([[3,-7],[6,-15,13,-11,18,-17],[15,-6,10,-6,4,-3]],2.2);
    cut([[3,9],[15,5,12,23,23,15],[28,8,18,8,19,13]],3.2);
    cut([[14,13],[22,24,15,35,26,39],[19,47,12,37,10,30]],2.5);
    cut([[9,12],[7,23,8,36,13,48],[2,52]],3);
    cut([[4,20],[1,25,3,40,6,45]],1.5);
    g.restore();
  }
  dot(155,28,5.3,7.1,0,pale);
  stroke([[151,27],[153,27]],dark,.9);stroke([[157,27],[159,27]],dark,.9);
  stroke([[154,32],[156,32]],haze,1.1);
  cut([[149,34],[153,40],[163,38],[158,45],[148,45]],3.1);
  cut([[146,44],[155,50],[164,45]],2.2);
  cut([[154,9],[158,14],[155,21],[151,15],[154,9]],1.9);
  // Eroded votive panel. No reconstructed personal inscriptions.
  inset(196,4,55,82);
  for(let i=0;i<6;i++)for(let j=0;j<9;j++) {
    const x=201+i*7.6,y=10+j*7.6;
    stroke([[x+1,y],[x+1.8,y+5]],haze,1.41);
    if(rand()<.62)stroke([[x,y+1],[x+4,y+1.2]],rim,1);
    if(rand()<.76)stroke([[x+.7,y+4],[x+5,y+3]],rim,1);
  }
  inset(196,91,55,59);
  for(const side of [-1,1]){
    g.save();g.translate(223.5,118);g.scale(side,1);
    cut([[3,-8],[4,-21,14,-12,21,-21],[21,-10,13,-7,7,-2]],2.4);
    cut([[3,-6],[14,-9,12,3,20,4],[16,12,6,9,5,3]],2);
    dot(7,-1,3.5,3.1,0,pale);dot(6.7,0,1.5,1.9,0,dark);
    cut([[1,3],[8,9,3,14,18,12],[19,18,9,24,1,19]],2.2);
    g.restore();
  }
  rect(3,123,114,29,'#424955');
  for(let i=0;i<4;i++){
    const x=18+i*28;
    cut([[x-12,128],[x-5,122,x+7,123,x+12,128],[x+12,137,x+9,142,x,149],[x-9,142,x-13,137,x-12,128]],2.7);
    cut([[x,128],[x+2,136,x,139,x,143]],2.4);
  }
  for(let i=0;i<1850;i++)dot(3+rand()*248,4+rand()*146,.44+rand()*.8,.5,0,i%2?'#221f2237':'#eee7d533');
  rect(0,0,256,153,'#54678063');
  // Speckled granite and rain-stained boards. Both run without emission.
  rect(0,155,127,101,'#cac7bf');rect(127,155,129,101,'#9a8f7e');
  for(let i=0;i<2500;i++){
    const x=rand()*127,y=158+rand()*98,r=Math.pow(rand(),4);
    dot(x,y,.71+6*r,.61+3*r,rand()-.4,rand()<.59?'#36343126':'#fff8eb4b');
  }

  // A thin faded painted band and flower-shaped beam ends are visible
  // behind the blue tower in the 2015 detail photograph.
  rect(127,155,129,33,'#492e2c');rect(127,157,129,3,'#68847c');
  rect(127,161,129,1.6,'#baa179');rect(127,182,129,3,'#aa7661');
  const bloom=(x,y,r)=>{
    for(let i=0;i<7;i++){
      const a=i*2*Math.PI/7;
      const u=x+.53*r*Math.cos(a),v=y+.53*r*Math.sin(a);
      dot(u,v,r*.54,r*.286,a,'#ceb888');dot(u,v,r*.47,r*.22,a,'#983727');
    }
    dot(x,y,.27*r,.27*r,0,'#e3c78d');dot(x,y,.125*r,.125*r,0,'#80442a');
  };
  for(let i=0;i<6;i++){
    const x=140+i*20;
    stroke([[x-10,163],[x-10,188,x+10,188,x+10,163]],'#a65441',2.6);
    stroke([[x-9,162],[x-6,175,x+6,175,x+9,162]],'#67766b',1.5);
    bloom(x,170,5.4);
  }
  rect(219,191,37,61,'#513c31');bloom(235,208,14);
  dot(235,239,11,11,0,'#231f20');dot(235,239,9.5,9.5,0,'#3b3a3c');
  for(let i=0;i<6;i++){
    const a=i*Math.PI/3;dot(235+4.2*Math.cos(a),239+4.2*Math.sin(a),3.9,1.65,a,'#737373');
  }
  rect(126,188,93,68,'#ab9781');
  for(let i=0;i<420;i++){
    const x=128+rand()*88,y=188+rand()*60;
    stroke([[x,y],[x+.73*rand(),y+rand()*25+4]],i%3?'#775f452b':'#f5efdd4b',rand()*1.15+.36);
  }
  for(let i=0;i<6;i++){
    const x=128+17*i;
    stroke([[x,188],[x+.35,254]],'#746151',.91);stroke([[x+1,188],[x+1.2,254]],'#ccbb9e',.61);
    stroke([[x+4,232+rand()*11],[x+3,253]],'#5f47376b',.76);
    if(i===2)dot(x+7,197+rand()*48,.93,2.5,-.14,'#8e7556');
  }
  // Keep the lichen speckle independent of the architectural timber.
  rect(4,158,118,93,'#74819337');
  for(let j=0;j<10;j++){
    const x=8+rand()*109,y=162+rand()*85;
    for(let i=0;i<20;i++)dot(x+14*rand()-7,y+8*rand()-4,1.9*rand(),1.42*rand(),rand(),'#dcc79a55');
  }
}

function paintSoraeWest(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(0,0,256,256,lamps?'#000':'#84786c');
  if(lamps)return;
  let seed=814;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const dot=(x,y,w,h,c)=>{
    g.beginPath();g.ellipse(x,y,w,h,rnd()*2,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const line=(x,z,a,b,c,w=1)=>{
    g.beginPath();g.moveTo(x,z);g.lineTo(a,b);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  // The west tower has a warm, granular rind. Its south face retains a date.
  for(const [x,y,w,h]of [[0,0,95,135],[95,0,90,96],[95,96,90,39]]){
    fill(x,y,w,h,'#d5d1c3');
    for(let i=0;i<650;i++){
      const u=x+4+rnd()*(w-8),v=y+4+rnd()*(h-8),s=Math.pow(rnd(),5);
      dot(u,v,.4+s*5,.4+s*4,i%3?'#615c593a':'#fdfbf5a1');
    }
    for(let i=0;i<21;i++){
      const u=x+6+rnd()*(w-12),v=y+6+rnd()*(h-12);
      for(let j=0;j<18;j++){
        dot(u+7*rnd()-3.5,v+8*rnd()-4,.8+rnd()*2,1+rnd(),j%3?'#93592439':'#cf8b2a77');
      }
    }
  }
  for(const x of [10,83]){
    line(x,6,x,131,'#62584f',1.45);line(x+2,8,x+2,131,'#e6dfcf',1.15);
  }
  for(const x of [19,27,64,71])for(let i=0;i<12;i++){
    const y=9+i*9.7;
    line(x,y,x+.6,y+6,'#827568bb',1.32);
    if(rnd()<.74)line(x-3,y+2,x+3,y+1,'#645b4d99');
  }
  g.textAlign='center';g.textBaseline='middle';
  g.font='bold 22px "Noto Serif CJK KR", serif';
  for(const [i,t] of [...'萬曆四年立'].entries()){
    g.fillStyle='#fbf4df';g.fillText(t,46,22+i*23,21);
    g.fillStyle='#514b47';g.fillText(t,45,21+i*23,21);
  }
  for(const [x,y,w,h]of [[187,1,68,134],[1,137,78,118]]){
    fill(x,y,w,h,'#6c5540');fill(x+2,y+2,w-4,h-4,'#302b2a');
    fill(x+5,y+5,w-10,h-10,'#8a7c66');
    const t=y+7,b=y+h-(x===1?8:36);
    fill(x+7,t,w-14,b-t,'#242529');
    for(let v=t+4;v<b;v+=6)line(x+7,v,x+w-7,v,'#695b4e',1.4);
    for(let u=x+9;u<x+w-8;u+=5.4){
      line(u,t,u,b,'#594637',2.6);line(u+.42,t,u+.42,b,'#877462',.91);
    }
    if(x!==1){
      fill(x+6,b+3,w-12,25,'#362e26');
      fill(x+10,b+6,w-20,19,'#5c4838');
      line(x+12,b+7,x+w-12,b+7,'#997e60',1.2);
      dot(x+w-6,b-6,2.1,2.2,'#b18d61');
    }
  }
  // Curved clay pans. Dark exposed ends are modelled separately.
  fill(81,137,84,119,'#6c7171');
  for(let i=0;i<5;i++) {
    const x=81+i*17;
    for(let j=0;j<5;j++){
      const y=137+j*24;
      fill(x+1,y,13,22,j%2?'#565962':'#605f61');
      line(x+1,y+22,x+14,y+22,'#303338',1.9);
      line(x+1,y+21,x+14,y+21,'#a09c90',.86);
      fill(x+11,y,4,24,'#3a3c43');fill(x+13,y,4,22,'#888786');
      line(x+14,y+2,x+14,y+21,'#aeaeab',1.3);
    }
  }
  fill(166,137,90,119,'#f0efec');
  for(let i=0;i<1400;i++){
    const x=168+rnd()*87,y=138+rnd()*116;
    dot(x,y,.56+rnd(),.51+rnd()*1.38,i%3?'#82818633':'#ffffffee');
  }
}
