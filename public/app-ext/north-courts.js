// Regional finishes for temples, steles, ramparts and public halls.
export function paintHeritage(g,cell,lamps,art) {
  if(cell===15 && art) {
    if(lamps)g.globalAlpha=.45;
    g.drawImage(art,4,4,248,164);
    return true;
  }
  const draw=cell===7?paintHaedong:cell===8?paintKwanso:cell===9?paintSongak
    :cell===11?paintSan:cell===12?paintKogo:cell===13?paintCity:null;
  if(!draw)return false;
  draw(g,lamps,art);
  return true;
}

function paintHaedong(g,lamps) {
  if(lamps)return;
  const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const p=(a,c)=>{
    g.fillStyle=c;g.beginPath();g.moveTo(a[0],a[1]);
    for(let i=2;i<a.length;i+=2)g.lineTo(a[i],a[i+1]);
    g.closePath();g.fill();
  };
  const b=(x,y,d,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,d,0,Math.PI*2);g.fill();};
  let seed=519;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const light='rgba(255,241,200,.17)',dark='rgba(33,22,18,.25)';
  function wear(x,y,w,h,n,scale=1){
    for(let i=0;i<n;i++)r(x+rand()*(w-scale*3),y+rand()*(h-1),.6+rand()*scale*2,.47+rand()*.65,rand()<.5?light:dark);
  }
  // Contrasting weathered boards at the two main entrances.
  r(0,0,256,256,'#634a3d');
  for(const x of [3,131]){
    const bright=x===3;
    r(x,3,122,35,bright?'#543126':'#302a28');
    r(x+1,4,120,33,bright?'#d3b17f':'#aea081');
    r(x+3,6,116,29,bright?'#cbaf7e':'#493c32');
    g.font='bold 27px "Noto Serif CJK KR","Batang",serif';
    g.textBaseline='middle';g.textAlign='center';
    g.fillStyle=bright?'#261d1d':'#c1ac7d';
    for(let j=0;j<3;j++)g.fillText('殿雄大'[j],x+25+36*j,20.5);
    wear(x+2,5,118,30,271);
  }
  // Fine vertical screens, diagonal fret, then plainer paper lattice.
  [3,63,123].forEach((x,k)=>{
    const wood=['#75856d','#594437','#6c4835'][k],edge=['#445044','#392824','#4e3328'][k];
    r(x,42,56,91,edge);r(x+1,43,53,88,wood);
    r(x+3,45,50,84,edge);r(x+4,46,48,64,['#b7bca4','#9d937e','#ded3b6'][k]);
    r(x+4,114,48,14,wood);
    if(k===1){
      for(let i=-12;i<12;i++)for(let j=0;j<64;j++){
        const d=i*8+j;
        if(d>=0&&d<=46)for(const q of [d,46-d])r(x+4+q,46+j,1.65,1.44,edge);
      }
    }else{
      for(let j=1;j<12;j++)r(x+4+j*4,46,1.32,64,wood);
      for(let j=1;j<8;j++)r(x+4,46+j*8,48,1.18,wood);
      for(let j=1;j<4;j++)r(x+4,46+j*16,48,1.5,edge);
    }
    for(const dy of [47,81,108,124])r(x,dy,6,1.52,'#3a332b');
    for(let j=1;j<6;j++)r(x+4+j*8,114,1,14,dark);
    b(x+49,102,1.9,'#30261f');b(x+49,102,1,'#a4865e');
    wear(x+1,44,53,86,249);
  });
  // Aewol balustrade openings. Lotuses are also picked out on the tie beams.
  r(189,42,64,31,'#783c30');r(191,44,60,27,'#aa9a66');r(193,46,56,23,'#728360');
  r(197,48,48,19,'#d0bc83');
  for(let j=0;j<6;j++)b(221+8*Math.cos(j*Math.PI/3),57.5+4*Math.sin(j*Math.PI/3),4.4,'#6d7150');
  b(221,57.5,7.54,'#2c2320');wear(191,44,60,27,79);
  r(189,77,64,56,'#3c5141');
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4,c=Math.cos(a),s=Math.sin(a);
    for(const q of [1,.75,.48])p([221+23*c*q,105+23*s*q,221+(11*c-7*s)*q,105+(11*s+7*c)*q,
      221,105,221+(11*c+7*s)*q,105+(11*s-7*c)*q],q===1?'#d0b985':q>.7?'#944134':'#52806e');
  }
  b(221,105,7.2,'#d5c499');b(221,105,5.5,'#548078');b(221,105,2.8,'#6a372b');
  wear(191,79,60,52,134);
  r(3,137,122,23,'#33473d');r(4,138,120,20,'#647b5f');r(4,139,120,18,'#3c6459');
  for(let j=0;j<5;j++){
    const x=16+24*j;
    p([x-12,148,x,139,x+12,148,x,157],'#d4af79');
    p([x-9,148,x,141,x+9,148,x,155],'#86453a');
    b(x,148,4.8,'#3b6559');b(x,148,2.1,'#cfb989');
  }
  wear(3,137,122,23,92);
  r(131,137,122,23,'#402e26');
  for(let i=0;i<6;i++){
    const x=142+i*20;
    b(x,148,9.6,'#ac926d');b(x,148,8,'#565343');b(x,148,6.9,'#947854');
    for(let j=0;j<6;j++)b(x+4*Math.cos(j*Math.PI/3),148+4*Math.sin(j*Math.PI/3),1.9,'#d2b98f');
    b(x,148,2,'#405e55');
  }
  wear(131,137,122,23,105);
  for(const x of [3,131]){
    r(x,164,122,20,x===3?'#873b2d':'#966848');
    for(let j=0;j<25;j++)r(x+rand()*91,165+rand()*18,3+rand()*27,.87,j%2?light:dark);
    wear(x,164,122,20,115);
  }
  // Irregular retaining courses, then dressed blocks under the raised halls.
  for(const x of [3,131]){
    const rough=x===3,pal=rough?['#ae9e83','#948675','#a89a88','#998671','#b8aa95']:['#b6afa3','#bbb5a8','#c3b6a6','#b3aba1','#a69e92'];
    const rows=rough?6:5;
    r(x,188,122,65,'#685e51');
    for(let i=0;i<rows;i++){
      const y=188+i*65/rows,h=65/rows;
      for(let j=0;j<121;){
        const w=Math.min(122-j,rough?10+rand()*17:j===0&&i%2?14:23+rand()*12);
        const a=x+j,t=rough?3.4:1;
        if(w>t*2){
          p([a+.2,y+t,a+t,y+.3,a+w-t,y+.6,a+w-.6,y+t,a+w-.3,y+h-t,a+w-t,y+h-.4,a+t,y+h-.8,a+.2,y+h-t],pal[Math.floor(rand()*5)]);
          r(a+t,y+.57,w-t*2,1.2,light);r(a+t,y+h-1.4,w-t*2,1,dark);
        }
        j+=w;
      }
    }
    wear(x,188,122,65,1313);
  }
}

// An unlit atlas of two stone inscriptions, painted beams and temple woodwork.
function paintKwanso(g,lamps) {
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,X,Y,c,w=1)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();};
  const noise=i=>Math.abs(Math.sin(i*13.03+4)*55175)%1;
  const red='#963927',jade='#285d4d',ink='#2e3330',cream='#eae1bf',ochre='#d9a65b';
  function title(s,x,y,dx,dy,size,color,shadow,lean=0) {
    g.font='bold '+size+'px "Noto Serif CJK KR","Noto Sans CJK KR",serif';
    g.textAlign='center';g.textBaseline='middle';
    for(let i=0;i<s.length;i++){
      g.save();g.translate(x+i*dx,y+i*dy);g.transform(1,0,lean,1,0,0);
      if(shadow){g.fillStyle=shadow;g.fillText(s[i],.77,1.65);}
      g.fillStyle=color;g.fillText(s[i],0,0);
      g.restore();
    }
  }
  function lotus(x,y,r,base,petal) {
    g.save();g.translate(x,y);g.scale(r,r);
    dot(0,0,1,ink);dot(0,0,.9,base);
    for(let i=0;i<8;i++){
      g.rotate(Math.PI/4);dot(0,.58,.245,petal);dot(0,.51,.138,ochre);
    }
    dot(0,0,.36,red);dot(0,0,.19,'#fff2cb');
    g.restore();
  }
  rect(0,0,256,256,jade);
  rect(2,2,152,37,'#756e60');
  for(let i=0;i<530;i++)rect(3+noise(i)*148,3+noise(i+7.7)*32,1.5,.9,i%2?'#5f5d52':'#888075');
  title('해주성남문',21,20,28.3,0,27,'#ddd4b9','#433f35',-.06);
  rect(155,2,99,37,'#f3ebdd');
  title('庵雲法',173,20,31,0,30,'#281e19',null,-.13);
  // Related colours but different end patterns in the two sets of purlins.
  for(const [y,h,c]of [[41,26,'#2b7163'],[69,24,'#286654'],[95,26,'#456966']]){
    rect(2,y,123,h,red);rect(2,y+2,123,h-4,ink);
    rect(2,y+3,123,h-6,c);
    for(const v of [y+5,y+h-6])rect(2,v,123,1,y===95?'#adac8f':'#c4b563');
    if(y===69){
      for(let i=0;i<6;i++){
        const x=4+i*19.84;
        rect(x,y+3,1.9,h-6,'#914138');rect(x+4,y+3,11.5,h-6,'#8d4c34');
        lotus(x+10,y+12,8.7,'#283b36',cream);
      }
    } else {
      for(const s of [-1,1]){
        const x=63.5+s*42;
        for(const k of [-1,1]){
          for(const [i,a]of ['#955242',ochre,ink,'#31606c',cream].entries())
            rect(x+k*(9+i*2),y+3,1.44,h-6,a);
        }
        lotus(x,y+h/2,8.65,y===95?'#604840':'#a33e2d',y===95?'#86a381':'#dcb890');
      }
      if(y===41)lotus(63.5,y+h/2,8.1,'#973d36','#78a883');
      else rect(44,y+8,38,9,'#35645b');
    }
  }
  // Cloud scroll on the end bay above the side window.
  rect(2,123,123,43,red);rect(5,126,117,37,'#383f39');
  for(let i=0;i<86;i++){
    const x=18+i,y=145+8*Math.sin(i*.124);
    dot(x,y,4.15,'#775428');dot(x,y,3.11,'#bc8237');
    if(i%3===0)dot(x,y-.51,1,cream);
  }
  dot(103,140,6.5,ochre);dot(104,138,1.95,ink);
  for(let i=0;i<6;i++){
    const x=12+i*18,y=i%2?133:155;
    for(let j=0;j<30;j++)dot(x+Math.cos(j*.22)*(6-j*.17),y+Math.sin(j*.22)*(6-j*.17),.98,'#829c80');
  }
  // Pan tiles with recessed dark channels between the rolls.
  rect(2,167,123,26,'#64635f');
  for(let i=0;i<8;i++){
    const x=4+i*14.875;
    for(const [offset,width,c]of [[.25,3,'#454649'],[2,2,'#898881'],[5,8,'#696a68'],[8,3,'#76746f'],[13,2,'#525354']])
      rect(x+offset,167,width,26,c);
    line(x+2,190,x+14,190,'#414345',2);line(x+4,188,x+13,188,'#898781');
  }
  // Inscription records and vertical heritage marker. Only the title is
  // lettered; oblique chisel marks stand in for the illegible lower lines.
  rect(126,40,21,93,'#d8cab6');title('해주성개축비',137,50,0,13.6,12.9,'#701f17');
  rect(150,40,33,93,'#e5dece');title('해주성',167,49,8,0,8,'#37332f');
  for(let j=0;j<10;j++)for(let i=0;i<13;i++)if(noise(i+j*178)>.13)
    rect(153+i*2,57+j*6.9,1.17,2.64,j%3?'#6e645a':'#984930');
  rect(184,40,70,93,'#a49a8b');title('海州城改築碑',245,49,-10.7,0,10,'#595348');
  for(let i=0;i<15;i++)for(let j=0;j<23;j++){
    const a=i*23+j,x=188+i*4.25,y=56+j*3.1;
    if(noise(a)<.07)continue;
    rect(x,y,2.54,.71,'#7e7265');rect(x+noise(a+56)*1.3,y,.81,2.36,'#6f645b');
    if(a%5)rect(x+.71,y+1.84,1.64,.74,'#877c6d');
  }
  rect(126,134,36,92,'#13392d');
  for(let i=0;i<8;i++){rect(128+i*4,136,1.55,89,'#268151');rect(129+i*4,136,.63,89,'#519565');}
  for(let i=0;i<=18;i++)rect(128,136+i*4.82,32,1.44,'#30865a');
  rect(126,227,36,27,'#ac3729');rect(129,230,30,20,'#1a6d51');lotus(144,240,9.6,'#c35542',cream);
  function stone(x,y,w,h,n,layers,light) {
    rect(x-1,y-1,w+3,h+3,light?'#776e60':'#695f50');
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();
    for(let j=0;j<layers;j++){
      for(let i=-1;i<n;i++){
        const u=x+(i+(j%2)*.5)*w/n,v=y+j*h/layers,t=noise(i+j*21);
        const c=light?['#d4c6af','#c9bda8','#b9ac95','#cfc1af']:['#907d65','#9c896e','#b5a48c','#a59278'];
        rect(u+.3,v+.44,w/n-.95,h/layers-1,c[Math.floor(t*4)]);
        rect(u+.9,v+.5,w/n-2.24,.92,light?'#e3d9c8':'#c6af8e');
        for(let k=0;k<8;k++)rect(u+noise(77*k+173*t)*w/n,v+noise(30*t+63*k)*h/layers,1.51,.71,light?'#998f7b':'#655b51');
      }
    }
    g.restore();
  }
  stone(4,196,119,55,4,4,true);stone(165,136,86,53,4,4,false);
  // The map at the back of the gate suggests both pools, the gate and the
  // paths. It is a small diagram drawn for the game.
  rect(163,192,91,62,'#7d9558');rect(168,207,20,17,'#80becc');rect(236,201,12,44,'#86b3bf');
  for(const i of [194,214,229])rect(i,196,2,53,'#d9cb9c');
  rect(167,227,76,2,'#f2ddaa');rect(191,207,48,2,'#d3bf87');
  for(let i=0;i<49;i++)dot(166+noise(77+i)*82,195+noise(15+i)*54,1.9,'#485e36');
  for(const [x,y]of [[172,205],[195,218],[216,197],[216,233],[233,242]]){
    rect(x-3,y-2,7,5,'#a15833');rect(x-5,y-4,11,4,'#36403a');
  }
}

function paintSongak(g,lamps) {
  if(lamps)return;
  const fill=(color,...r)=>{g.fillStyle=color;g.fillRect(...r);};
  const pen=(color,w,p)=>{
    g.lineWidth=w;g.strokeStyle=color;g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.stroke();
  };
  let state=6273;
  const random=()=>((state=(1664525*state+1013904223)>>>0)/4294967296);
  const patch=(x,y,w,h,base,colors,count=178)=>{
    fill(base,x-2,y-2,w+4,h+4);
    for(let i=0;i<count;i++){
      const u=x+random()*(w-4),v=y+random()*(h-2);
      fill(colors[i%colors.length],u,v,.38+random()**2*3.3,.42+random()*1.47);
    }
  };
  const silver=['#abaea8','#c7c8bf','#9a9986','#b2b6ae','#94988c'];
  const smoke=['#898782','#a6a696','#767473','#727468','#7f7d74'];
  const granite=['#a5a28d','#d6d0bf','#938c7a','#bcb9a5','#c2bfac'];
  // Weathered rows give an impression of the inscription at walking distance.
  patch(4,4,62,128,'#b9bcb3',silver,293);
  for(let col=0;col<19;col++)for(let row=0;row<37;row++){
    if(random()<.28)continue;
    const x=6+col*3.1,y=8+row*3.21;
    fill(random()<.58?'#989e9a':'#a8aca7',x,y,.71,2.19);
    fill('#969d97',x-.53,y+.44+random(),1.82,.57);
    if(random()<.44)fill('#cccfc4',x+.84,y,1,.99);
  }
  for(let i=0;i<42;i++){
    const x=5+random()*56,y=4+random()*123;
    fill(silver[i%5],x,y,random()*4+.49,random()*3+.7);
  }
  // Documented reverse title, one column of raised characters.
  patch(73,4,30,122,'#767365',smoke,105);
  g.font='bold 25px "Noto Serif CJK KR", serif';
  g.textAlign='center';g.textBaseline='middle';
  for(const [y,c] of [[1.5,'#474338'],[-.7,'#d1c6ae'],[0,'#b2ab9d']]) {
    g.fillStyle=c;
    [...'五龍之寺'].forEach((ch,i)=>g.fillText(ch,88,21+29.37*i+y));
  }
  // Carved scutes on the curved shell. Opposite edges meet at each seam.
  patch(111,4,76,61,'#96958a',smoke,159);
  for(let i=0;i<2;i++)for(let j=0;j<3;j++){
    const u=38/3,v=61/6,x=111+38*i,y=4+2*j*v;
    const line=[x,y+v,x+u*.5,y,x+u*1.5,y,x+2*u,y+v];
    const foot=[x,y+v,x+u*.5,y+2*v,x+u*1.5,y+2*v,x+2*u,y+v];
    for(const p of [line,foot,[x+2*u,y+v,x+3*u,y+v]]){
      pen('#b7b4a8',2.1,p.map((v,i)=>i%2?v+1.2:v));
      pen('#635f58',1.36,p);
    }
  }
  patch(111,73,76,59,'#686257',smoke,101);
  for(const [x,y,r,s] of [[130,91,15,-1],[165,109,17,1],[125,119,10,1],[174,84,9,-1],[148,85,9,1]]){
    const p=[];
    for(let i=0;i<=27;i++){
      const a=s*.466*i,t=r*(1-i/30);
      p.push(x+t*Math.cos(a),y+Math.sin(a)*t*.825);
    }
    pen('#443f39',4.4,p);pen('#aaa297',2.76,p.map((v,i)=>i%2?v-1:v));
  }
  patch(195,4,57,128,'#69533e',['#947757','#563f33','#806048','#473732'],112);
  for(let i=0;i<35;i++){
    const x=197+random()*51,y=5+random()*84;
    pen(i%4?'#49392d':'#a28c71',.4+random()*1.58,[x,y,x+1,y+16,x-1.75,y+23,x-.72,y+36]);
  }
  patch(4,140,81,52,'#b5af9f',granite);
  patch(93,140,82,52,'#878576',['#989580','#696b50','#585434','#b2a68d','#767856']);
  patch(183,140,69,52,'#856d50',['#755339','#b29872','#493f2f','#6a6250']);
  for(const [x,y,w] of [[4,140,81],[93,140,82]]){
    for(let i=0;i<78;i++){
      const u=x+1+random()*(w-4),v=y+1+random()*48;
      const l=i%5===0;
      fill(l?'#665537':'#7b7567',u,v,random()+.5,random()+.6);
      fill(l?'#c2b581':'#ccc4b1',u+.34,v+1,random()+.26,1);
    }
  }
  // Lichen spreads along cracks in the outer courses. Softer streaks on
  // the dressed arch blocks keep the dark seams legible in the shade.
  for(const [x,d] of [[4,0],[93,1]]){
    for(let i=0;i<11;i++){
      const u=x+6+random()*65, v=143+random()*39;
      const tint=d?['#5c5841','#a7a069','#7a774f','#625b4a']:['#968d7c','#aeab91','#ccbfaa','#887d6b'];
      for(let j=0;j<7;j++){
        const k=u+random()*7-3;
        fill(tint[(i+j)%4],k,v+random()*6-2,.84+random()*3.41,.91+random()*2.12);
      }
    }
    const crack=[x+11,140,x+13,149,x+10,151,x+9,160,x+6,164];
    pen(d?'#585541':'#847d6f',.94,crack);
    pen(d?'#9a956e':'#d2c4af',.67,crack.map((v,i)=>i%2?v:v-1));
    for(let i=0;i<5;i++){
      const u=x+33+random()*43,v=190-random()*6;
      pen(d?'#686353':'#a19584',random()*1.82+.58,[u,191,u-2,v-2.24,u-1,v-8.97]);
    }
    if(d){
      pen('#4e4b3e',1.2,[93,172,99,176,119,173,133,177,139,175]);
      pen('#a59f80',.78,[93,173,99,177,119,174,133,178,139,176]);
    }
  }
  patch(4,200,81,52,'#968649',['#765835','#b29760','#c9b274','#7b7143','#947345']);
  patch(93,200,82,52,'#ae936b',['#84694d','#967756','#cfb688','#ba9b77','#d1b68f']);
  patch(183,200,69,52,'#7e834b',['#6c6937','#8b8b47','#ae9e54','#5e682c','#897e49']);
  for(let i=0;i<112;i++)for(const [x0,w] of [[4,81],[183,69]]){
    const x=x0+4+random()*(w-8),y=205+random()*46;
    pen(i%2===0?'#b1a362':x0===4?'#635336':'#555928',.57,[x,y,x+random()*6-3,y-1-random()*4]);
  }
}

// Hand-painted atlas. The dark tablets differ in the layout and density of
// their weathering and incision marks. No photograph or legible text is used.
function paintSan(g,lamps){
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000000':'#cbbeaa');
  if(lamps)return;
  const dot=(x,y,r,c)=>{g.beginPath();g.fillStyle=c;g.arc(x,y,r,0,2*Math.PI);g.fill();};
  const line=(x,y,a,b,w,c)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const ink=(pts,w,c)=>{for(let i=1;i<pts.length;i++)line(...pts[i-1],...pts[i],w,c);};
  let seed=664657;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const grain=(x,y,w,h,colors,n,max)=>{
    for(let j=0;j<n;j++)dot(x+rnd()*w,y+rnd()*h,.14+max*rnd(),colors[j%colors.length]);
  };
  // Lichen, feldspar and dark mica on large rough outcrops.
  rect(0,0,86,78,'#b8b2a8');
  grain(3,3,80,72,['#bdb6ab','#d5cec6','#a79f95','#978d81','#b6ada2'],263,2.44);
  for(let i=0;i<16;i++){
    const u=3+rnd()*72,v=4+rnd()*64;
    grain(u,v,7,6,['#83855e','#90936b','#9da376','#c1c68d','#72734c','#c6be8b'],19,1.46);
  }
  grain(1,1,84,76,['#f4eddc','#756a5f','#eee6d8','#665f57','#bfb899','#f2efe4','#9fa484'],1780,.7);

  // Closely spaced, partially worn vertical cuts on the first shaft.
  rect(86,0,100,78,'#31313b');
  grain(88,2,96,74,['#3b3943','#282631','#55525e','#1c1c24','#413f4e'],632,.76);
  for(let i=0;i<15;i++)for(let j=0;j<27;j++){
    if(rnd()<.083)continue;
    const x=89+4*i,y=4+j*2.58;
    for(let k=0;k<4;k++){
      const u=x+rnd()*2.58,v=y+rnd()*1.46;
      line(u,v+.23,u+.55,v+.63,.55,'#211e2a');
      line(u,v,u+.53,v+.35,.53,k%2?'#aca899':'#847f73');
    }
  }
  // A much larger central band of incisions on the roof-capped tablet.
  for(let j=0;j<14;j++){
    const x=169,y=5+j*4.88;
    for(let i=0;i<4;i++){
      const u=x-2.32+rnd()*.93,v=y+i*.81;
      line(u,v+.15,x+2+rnd(),v,.47,'#d3cbb6');
      line(x+.4-i*.68,v+.14,x+1-i*.68,v+.91,.77,'#b8b8a5');
    }
    line(x-4,y+.2,x-5,y+3.15,.56,'#9d9a87');
    if(j>6&&j<11)line(x+6.5,y,x+6.56,y+2.89,.94,'#beb4ab');
  }
  rect(186,0,70,78,'#e3dfd4');
  for(let j=0;j<9;j++){
    const x=189+53*rnd(),y=4+61*rnd();
    ink([[x,y],[x+4,y+4],[x+9,y+6],[x+10,y+9]],.72,'#ccc6b7');
  }
  grain(188,2,66,74,['#c4bfb7','#cac7bb','#f4f2ec','#d8d2c5','#fbfbf1'],710,.69);

  // Bracken and worn paths have separate patches for an irregular boundary.
  rect(0,78,82,54,'#9ba969');
  grain(3,81,75,48,['#98a257','#a6ae6b','#849a4d','#a1a86b','#bac688','#acaa65'],281,2.56);
  for(let i=0;i<610;i++){
    const x=4+rnd()*74,y=80+rnd()*45;
    line(x,y,x+rnd()*4-2,y+1+rnd()*4,.38+rnd()*.67,['#ded095','#819953','#636f48','#8d994f','#b9b885'][i%5]);
  }
  rect(82,78,79,54,'#ba9875');
  grain(84,80,75,50,['#b59167','#c49d76','#c6a780','#b1956f','#bc9370','#ac8d67'],281,2.48);
  grain(83,79,77,52,['#bd9d78','#896d50','#e4c69d','#d3bc95','#9d835f','#8d7457'],606,.64);
  for(let i=0;i<21;i++){
    const x=85+rnd()*67,y=82+rnd()*42;
    line(x,y,x+1.86,y-1.5,.78,'#846949');
    line(x,y+.38,x+3.4,y-1.36,.86,'#efc99c');
  }
  rect(161,78,95,54,'#615c4e');
  for(let j=0;j<4;j++)for(let a=162;a<254;){
    const w=Math.min(255-a,9+rnd()*10),y=79+j*13.2,u=a+1+rnd()*3,v=a+w-1-rnd()*3;
    const c=['#bdb6a8','#a0a5a5','#c8bcb2','#b9b9ac','#959895'][Math.floor(rnd()*5)];
    for(let t=0;t<12;t++){
      const p=t<4?1-t/4:t>8?(t-8)/4:0;
      rect(a+p*(u-a),y+t,Math.max(.5,w-1.3-p*(u-a)-(a+w-v)*p),1.17,c);
    }
    line(u,y,v,y,1.4,'#e2d6c6');line(u,y,a,y+4,1.23,'#d9d2c3');
    a+=w;
  }
  grain(163,80,91,49,['#cac3b8','#8e837c','#e8ddd9','#938777'],405,.77);

  // Blue-gray clay roofing with overlapping courses and pale mortar.
  rect(0,132,79,64,'#56585a');
  for(let i=0;i<6;i++){
    const x=4.5+i*13.9;
    for(const [j,c] of ['#34332f','#59584f','#838478','#a9a79c','#8b8e86','#696960','#4b4d52'].entries())
      rect(x-3.3+j,133,1.1,62,c);
    for(let j=0;j<5;j++){
      const y=135+12.5*j;
      line(x-2.8,y,x+2.7,y,.82,'#b4b2a5');
      if(i<5)line(x+4.3,y+4,x+10,y+4,.82,'#37393d');
    }
  }
  const flower=(x,y,r)=>{
    for(let i=0;i<8;i++){
      const a=Math.PI*i/4,u=Math.cos(a),v=Math.sin(a);
      line(x,y,x+u*r,y+v*r,r*.52,'#eed289');
      line(x,y,x+u*r,y+v*r,r*.365,'#bf361f');
    }
    dot(x,y,r*.34,'#8a2821');dot(x,y,r*.216,'#ffbd58');
  };
  rect(79,132,79,64,'#1e3331');
  for(const y of [148,180]){
    for(const s of [-1,1]){
      for(const [i,c] of ['#d19e61','#b1382b','#edc27c','#16353b','#50857b'].entries())
        line(80,y+s*(12.96-i*1.12),157,y+s*(12.96-i*1.12),1.31,c);
      const end=118.5+s*34;
      for(let k=0;k<4;k++){
        const x=end-s*k*3.62;
        const a=2.6*(y===148?1:-1);
        ink([[x,y-8.8],[x-4*s,y-5],[x+s*a,y],[x-4*s,y+5],[x,y+8.8]],2.37,
          ['#179186','#ecbb65','#c54330','#eee5c7'][k]);
      }
      if(y===148)flower(118.5+s*12.8,y,4.68);
      else for(let k=0;k<3;k++)dot(118.5+s*12,y+(k-1)*5,1.68,k%2?'#ce3e2b':'#5f9a93');
    }
    if(y===148)flower(118.5,y,7.46);
    else {
      for(let j=0;j<4;j++)ink([[110+j*2,y],[118.5,y-8+j*2],[127-j*2,y],[118.5,y+8-j*2],[110+j*2,y]],
        1.9,['#3c9386','#ecd3a5','#bf4437','#faf0e3'][j]);
    }
  }
  rect(158,132,43,64,'#ece9df');
  grain(160,135,39,58,['#eee7dc','#d1d0bf','#fefef3','#d7d8cb'],283,.57);
  for(let i=0;i<4;i++)line(162+i*11.6,135,162+i*11.6,193,.6,'#cdc3af');
  rect(201,132,55,64,'#512d20');
  rect(205,136,47,56,'#79623f');
  for(let i=0;i<10;i++)line(206+i*4.93,136,206+i*4.93,192,1.66,'#4c301f');
  for(let j=0;j<14;j++)line(205,137+4.14*j,252,137+4.14*j,1.57,'#4d3320');
  for(const a of [207,215,241,249])line(a,136,a,192,1.39,'#8e5429');
  for(const b of [138,149,179,190])line(205,b,252,b,1.49,'#935e31');

  // Flowered rafter ends and a pair of angular eyes on the painted tie beam.
  rect(0,196,112,60,'#27201e');
  for(const [r,c] of [[27,'#dfb467'],[25,'#b72c1d'],[23,'#527871'],[21,'#252331']])dot(30,226,r,c);
  flower(30,226,18.8);
  rect(62,198,48,56,'#63281d');
  dot(86,227,22,'#923324');
  for(const s of [-1,1]){
    const pts=[[86,217],[86+s*6,213],[86+s*16,211],[86+s*18,207]];
    ink(pts,4.2,'#141d21');
    ink(pts.map(([x,y])=>[x,y-2.4]),1.31,'#578b80');
    dot(86+s*10,220,4.7,'#d0d2bb');
    dot(86+s*9,221,2.66,'#26272d');
    dot(86+s*10,220,.88,'#ebe7d2');
    ink([[86,230],[86+s*6,228],[86+s*18,224]],2,'#ebc783');
    ink([[86,239],[86+s*8,237],[86+s*16,231]],4,'#f9e6c1');
    for(let j=0;j<4;j++)line(86+s*3*j,236-.16*j*j,86+s*3*j,242-.23*j*j,1.03,'#5f2519');
  }
  dot(86,224,3.48,'#b74127');

  rect(112,196,57,60,'#83573f');
  for(let j=0;j<152;j++){
    const x=115+rnd()*48,y=199+rnd()*42;
    ink([[x,y],[x+2.2*rnd(),y+6],[x+1.1*rnd(),y+10+rnd()*4]],.48+rnd(),
      ['#644937','#64422e','#66412d','#3d2c20','#b08968','#95654d'][j%6]);
  }
  rect(169,196,87,60,'#cdc2b1');
  for(let j=0;j<24;j++){
    const x=173+rnd()*63,y=199+rnd()*43;
    ink([[x,y],[x+4,y+3],[x+8,y+.6],[x+13,y+2]],.64,'#b2a699');
  }
  grain(171,198,82,56,['#e2dac5','#c2b9aa','#b1a18b','#a49a8c','#897d6d','#ddd8c9'],817,.74);
}

// Cell 12. Somun Peak stone courses and the pond below Changsu Peak.
function paintKogo(g,lamps){
  if(lamps)return;
  let seed=9512808;
  const r=()=>(seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  function box(x,y,w,d,c){g.fillStyle=c;g.fillRect(x,y,w,d);}
  function stroke(x,y,u,v,w,c){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  }
  function speckle(x,y,w,h,n){
    for(let i=0;i<n;i++)box(x+w*r(),y+h*r(),.33+r()*1.77,.41+r()*.9,
      ['#473b2e60','#fffdeba3','#6c5d4649','#7787503b','#fffef7b0'][i%5]);
  }
  box(0,0,256,256,'#e2dbc9');
// Roughly dressed limestone with quartz veins, oxide stains and dark joints.
  box(0,0,84,53,'#d6cfbe');
  for(let i=0;i<135;i++){
    const x=4+57*r(),y=4+36*r();
    stroke(x,y,x+4+12*r(),y+6*r()-2,.62+r()*3.4,['#fffdf4a2','#746f6268','#ce8c376b','#908b7956'][i%4]);
  }
  speckle(2,1,77,48,683);
  for(let i=0;i<6;i++){
    let x=3+56*r(),y=3+19*r();
    for(let j=0;j<7;j++){
      const u=x+5*r()-1,v=y+4*r();
      stroke(x,y,u,v,.7,'#3f393582');
      x=u;y=v;
    }
  }
  box(84,0,120,84,'#443f38');
  for(let j=0;j<9;j++){
    const y=2+j*8.9;
    for(let x=85;x<198;){
      const width=Math.min(203-x,9+13*r()),h=7.56+1.03*r(),u=x+.55;
      const c=['#cac3b4','#f2efe2','#bdbbb0','#9f9888','#d3cbbb','#aaa99e'][Math.floor(6*r())];
      box(u,y,width-1,h,c);
      stroke(u+.35,y+1.28,x+width-1.1,y+.74,1.25,'#fff9e8b2');
      box(u,y+h-1.78,width-1,1.78,'#544d4284');
      box(u+width-2.45,y+.79,1.05,h-.57,'#44392574');
      for(let k=0;k<5;k++){
        const a=u+1+(width-3.5)*r(),b=y+1.81+4.45*r();
        stroke(a,b,a+1.4*r(),b+r(),.6+r()*1.49,['#a5723899','#817b7292','#fff8ea8c'][k%3]);
      }
      x+=width;
    }
  }
  speckle(85,2,114,78,842);
  box(204,0,52,49,'#bdaa8f');
  for(let i=0;i<94;i++){
    const x=207+42*r(),y=3+26*r();
    stroke(x,y,x+4*r(),y+3+15*r(),.51+r()*2.15,i%3?'#4135246b':'#fff5deb3');
  }
  box(0,53,84,31,'#d4d3a9');
  for(let i=0;i<328;i++){
    const x=4+71*r(),y=61+19*r();
    stroke(x,y,x+5*r()-2,y-2-r()*6,.5+r()*1.64,['#8e833d87','#fffbbdb5','#59602892'][i%3]);
  }
  box(204,49,52,35,'#d5d9a4');
  for(let i=0;i<239;i++){
    const x=207+41*r(),y=52+24*r();
    stroke(x,y,x+4*r(),y+5*r(),.9+r()*3.2,['#78814375','#fffad0c2','#68743a69'][i%3]);
  }
  // Small clusters of floating leaves mixed with open water catching skylight.
  box(0,84,94,70,'#587369');
  for(let i=0;i<406;i++){
    const x=2+80*r(),y=87+63*r();
    stroke(x,y,x+11*r(),y+1.8*r(),.45+r()*1.3,['#243e347f','#8eafc8a4','#dcf2f56b'][i%3]);
  }
  for(let i=0;i<94;i++){
    const u=8+75*r(),v=91+55*r(),c=['#729348','#aec652','#859937','#95b36c','#b0c66c'][i%5];
    for(let j=0;j<14;j++){
      const x=u+11*r()-5,y=v+10*r()-5,w=.4+r()*2.8;
      stroke(x,y+.63,x+w,y+.4,.93,'#273f3270');
      stroke(x,y,x+w,y-.2,.74+r()*.94,c);
      if(j%5===0)box(x+.1,y-.68,1.63,.51,'#f9f9d4');
    }
  }
  box(94,84,82,70,'#756f5f');
  for(let j=0;j<6;j++){
    const y=85+j*11.4;
    for(let x=95;x<172;){
      const w=Math.min(175-x,13+r()*19);
      box(x+.57,y,w-.71,10.88,['#e5e3dc','#eceadf','#f2f0eb'][j%3]);
      box(x+1,y+.5,w-1.2,.67,'#ffffffcb');
      box(x+1.2,y+10.01,w-1.59,.83,'#aea89b5e');
      x+=w;
    }
  }
  speckle(95,86,76,64,452);
  // Long highlights on pan and cover tiles. Two rows of red and blue lotuses.
  box(176,84,80,50,'#2b3940');
  for(let j=0;j<6;j++)for(let i=0;i<9;i++){
    const x=176+i*8.84,y=85+j*8;
    box(x+.2,y,8.39,7.54,'#395353');
    box(x+1.7,y,4.6,7.24,'#57706f');
    box(x+2.58,y,1.78,7.36,'#8c9990');
    box(x+.49,y,7.18,.78,'#b9c4b4');
    box(x+5.48,y+.71,1,6.03,'#39444a');
  }
  box(176,134,80,20,'#216350');
  for(let j=0;j<4;j++){
    const x=187+j*18;
    for(let k=0;k<8;k++){
      const a=k*Math.PI/4;
      stroke(x,144,x+6.95*Math.cos(a),144+6.41*Math.sin(a),3.34,'#152e43');
      stroke(x,144,x+5.94*Math.cos(a),144+5.39*Math.sin(a),1.8,k%2?'#f8d5a6':'#c9543d');
    }
    box(x-1.46,142.53,2.92,2.94,'#ffd769');
  }
  for(const y of [135.49,152.51])box(176,y,80,.94,'#ecc97d');
  box(0,154,256,102,'#e6e7e2');
  speckle(1,155,251,97,1371);
  g.textAlign='center';g.textBaseline='middle';
  g.fillStyle='#861822';
  g.font='bold 7px "Noto Serif CJK KR",Batang,serif';
  for(const [s,word] of [[1,'국보유적'],[-1,'제8호']])
    for(const [k,t] of [...word].entries())g.fillText(t,15+s*4.26,161.8+6.53*k,7.28);
  g.font='bold 11px "Noto Serif CJK KR",Batang,serif';
  for(const [k,t] of [...'대성산성'].entries())g.fillText(t,15,189.2+9.83*k,11);
  g.font='bold 7px "Noto Serif CJK KR",Batang,serif';
  for(const [k,t] of [...'大城山城'].entries())g.fillText(t,15,228.7+6.22*k,6.73);
  // Retain the titles, colour and spacing, without supplying missing small print.
  for(const [x,w,title,n,y] of [[32,94,'대 성 산 성',9,181],[133,119,'장 수 못',7,186]]){
    g.fillStyle='#2f2c29';
    g.font='bold 14px "Noto Serif CJK KR",Batang,serif';
    g.fillText(title,x+w/2,168,w-15);
    for(let j=0;j<n;j++){
      const v=y+j*6.61+(j>=3?3:0),end=x+w-6-((j===2||j===n-1)?w*.16:0);
      const c=j<3?'#812724c4':'#33312fcc';
      for(let u=x+5;u<end;u+=2.68+1.29*r()){
        box(u,v,.6+r()*1.8,.77+2.52*r(),c);
        box(u+.18,v+1.51,2.21,.7,c);
      }
    }
    for(let k=0;k<7;k++)box(x+.5*w+3.35*(k-3),243,.89+r()*1.69,2+r()*1.58,'#423d33be');
  }
}

// Hand-drawn stone relief, fretwork, cast metal and glazing for the hall and museum.
function paintCity(g,lamps){
  const {sin,cos,PI}=Math;
  const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const oval=(c,x,y,w,h,r=0)=>{
    g.beginPath();g.ellipse(x,y,w,h,r,0,2*PI);g.fillStyle=c;g.fill();
  };
  const line=(c,w,x,y,...points)=>{
    g.beginPath();g.moveTo(x,y);
    for(let i=0;i<points.length;i+=2)g.lineTo(points[i],points[i+1]);
    if(w){g.lineWidth=w;g.strokeStyle=c;g.stroke();}
    else{g.fillStyle=c;g.fill();}
  };
  const gray=(i,b=0)=>'rgb('+i+','+(i+b)+','+(i+2*b)+')';
  const stone='#e6e1d9',shadow='#86847e',light='#fffef9',gold='#f0bd52';
  if(!lamps){
    // Two shallow planes of granite, with pine boughs over mountain folds.
    fill(stone,0,0,122,66);
    for(let k=0;k<4;k++)for(let i=1;i<6;i++)fill('#cac4bc',20*i,16*k,.64,15);
    for(let i=1;i<=3;i++)fill('#bdb7b0',0,16*i,121,.64);
    for(let i=0;i<3;i++)for(const y of [2,0]){
      let x=0;
      const points=[];
      for(let j=1;j<=14;j++){
        x+=8.64;
        points.push(x,24+10*i+7*sin(j*1.53+i)+2*cos(j*8)+y);
      }
      line(y?shadow:[light,'#ece8e2','#dad3ca'][i],0,0,35+i*8+y,...points,121,62,0,62);
      line(y?'#a29f97':light,1.43,0,35+i*8+y,...points);
    }
    for(const [x,y,s] of [[25,18,1],[88,27,.78],[65,39,.54]])for(const k of [1.83,0]){
      const c=k?'#8d8c89':'#f6f4ee';
      line(c,3.25*s,x-4*s,y+35*s+k,x+4*s,y+22*s+k,x-3*s,y+9*s+k,x,y+k);
      for(let j=0;j<5;j++){
        const u=x+(j%2?-1:1)*(j?14:2)*s,r=y+j*4.51*s+k;
        line(c,1.95*s,x,y+(j+1.2)*4.78*s+k,u,r);
        for(let i=-1;i<=1;i++)oval(c,u+i*3.75*s,r+1.46*Math.abs(i),5.45*s,2.72*s,-.16*i);
      }
    }
    fill('#aba79f',0,60,120,1.24);
    for(let i=0;i<5;i++){
      line(light,1.86,1+24*i,54,6+24*i,52,15+24*i,53,21+24*i,51);
    }
    // One unit of the hollow masonry screens and a square flower capital.
    fill('#303939',122,0,68,66);
    for(const shift of [2,0]){
      const c=shift?shadow:stone;
      for(let j=0;j<3;j++){
        const y=3+j*20+shift;
        fill(c,129,y,54,4);
        for(const x of [129,179])fill(c,x,y,4,20);
        fill(c,136,y+9,40,3.4);
        for(const x of [125,182])fill(c,x,y+7,5,7);
      }
      fill(c,129,61+shift,54,3);
    }
    fill('#d5d0c7',190,0,66,66);
    for(let i=0;i<16;i++){
      const a=i*PI/8,x=223+13*cos(a),y=32+13*sin(a);
      oval(shadow,x+.71,y+1.66,11,4,a);
      oval(i%2?light:stone,x,y,11,3.26,a);
    }
    oval(shadow,223,34,7.5,7.5);oval(light,223,32,6,6);
    fill('#e8e5e0',0,66,127,70);
    for(let i=0;i<4;i++)for(let j=0;j<2;j++){
      const x=3+i*31,y=69+j*32;
      fill(shadow,x,y,28,29);fill(light,x+2,y+2,26,27);fill('#d2cec8',x+2,y+2,24,25);
      line('#f7f5eb',2,x+4,y+15,x+14,y+6,x+24,y+15,x+14,y+24,x+4,y+15);
    }
  }
  // A repeated red metal plate with the same crossed tool motif as the roof crest.
  fill(lamps?'#58120e':'#a62236',127,66,129,70);
  for(const k of [1.7,0]){
    const c=k?'#651621':lamps?'#d78934':gold;
    line(c,4.8,172,121+k,207,85+k);
    line(c,4.8,211,121+k,174,84+k);
    line(c,8,166,92+k,181,78+k);
    line(c,4.13,200,79+k,207,81+k,214,88+k,216,97+k,212,103+k,205,105+k,200,101+k);
    line(c,5.41,191,128+k,191,88+k);
    line(c,0,187,89+k,187,82+k,191,73+k,196,83+k,196,89+k);
  }
  // Warm portico doors, a blue-black shaded bay, and a tall bank of panes.
  for(const [x,w,rows,cols] of [[0,79,7,3],[79,61,4,2],[140,62,2,2]]){
    const door=x===140;
    const a=(w-6)/cols,b=112/rows;
    fill(lamps?'#0c0d0e':door?'#7b5b42':'#393f44',x,136,w,120);
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const u=x+3+i*a,v=140+j*b,k=(i+11*j+x)%7;
      const lit=door||(!x&&j>1&&k<4);
      const steel=lamps?'#211b16':door?'#ad8c65':'#868d8f';
      const c=lamps?lit?k%3?'#edc489':'#c19665':'#192331':door?k%2?'#49535a':'#545a5b':['#536573','#40525f','#6b7984'][k%3];
      fill(steel,u,v,a-.3,b-.31);
      fill(c,u+1.39,v+1.75,a-3,b-3);
      fill(lamps?'#38332d':'#243341',u+1.32,v+1.42,a-2.63,2.06);
      fill(lamps?'#68543f':'#e5e2d4',u+1.29,v+b-2,a-2.24,1.01);
      if(door)fill(lamps?'#6a5244':'#342f2d',u,v+b-7,a,5);
    }
  }
  // White stone at the top of a floodlit pier and a separate lamp diffuser.
  for(let i=0;i<52;i++)fill(lamps?gray(91+Math.round(83*sin(i*PI/52)),6):light,202+i,136,1.2,88);
  fill(lamps?'#ffdfaa':'#fff9df',202,224,54,32);
}
