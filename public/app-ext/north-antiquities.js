// Optional local finishes for the heritage guide.
export function paintHeritage(g,cell,lamps,art){
  const draw=cell===7?paintJewol:cell===8?paintPulji:cell===9?paintKwijin
    :cell===10?paintWonsanKiln:cell===11?paintAncestors:cell===12?paintAncestorsField
    :cell===13?paintMountainWest:cell===14?paintMountainNorth:null;
  if(draw){
    draw(g,lamps,art);
    return true;
  }
  return false;
}

// Donghae. The high ceiling of the open pavilion has painted lotus coffers.
// Use separate colours for the hermitage's older, less saturated timber.
function paintJewol(g,lamps) {
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const disk=(x,y,r,c)=>{
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  };
  function petal(c,p){
    g.beginPath();g.moveTo(...p[0]);
    for(let i=1;i<p.length;i++)g.lineTo(...p[i]);
    g.fillStyle=c;g.fill();
  }
  function bloom(x,y,r){
    const red='#a14732',ink='#20282a',blue='#356575',gold='#edca82',pale='#e7d8b0';
    disk(x,y,r,ink);disk(x,y,r*.965,gold);disk(x,y,r*.928,'#2c564a');
    for(let i=0;i<16;i++){
      const a=i*Math.PI/8;
      const point=(k,u)=>[x+r*k*Math.cos(a)-r*u*Math.sin(a),y+r*k*Math.sin(a)+r*u*Math.cos(a)];
      const p=(c,u,v,w)=>petal(c,[point(u,0),point((u+v)/2,w),point(v,0),point((u+v)/2,-w)]);
      p(i%2?blue:ink,.42,.95,.16);
      p(i%2?'#85b397':'#c06941',.51,.882,.111);
      if(i%2)continue;
      const [s,t]=point(.417,0);
      disk(s,t,r*.217,ink);disk(s,t,r*.191,pale);disk(s,t,r*.159,red);
      p('#dca25b',.15,.571,.079);
      disk(...point(.751,0),.042*r,gold);
    }
    for(const [q,c] of [[.31,ink],[.269,gold],[.223,blue],[.144,'#ddbd76'],[.088,red]])disk(x,y,r*q,c);
  }
  rect(0,0,256,256,'#28564b');
  for(let j=0;j<4;j++) {
    const a=j*Math.PI/2,dx=Math.cos(a),dy=Math.sin(a);
    const point=(u,v)=>[61+dx*u-dy*v,61+dx*v+dy*u];
    petal('#234141',[point(-58,-58),point(-8,-58),point(-58,-8)]);
    petal('#7a372c',[point(-56,-56),point(-14,-56),point(-56,-14)]);
    petal('#e4ba75',[point(-52,-52),point(-27,-52),point(-52,-27)]);
    disk(...point(-46,-46),6,'#2c675a');
    disk(...point(-46,-46),2.5,'#ded0a4');
  }
  bloom(61,61,50.5);
  bloom(155.5,33.5,29);
  rect(188,0,68,66,'#403d38');
  for(const [r,c] of [[30,'#1b1e20'],[27,'#87846f'],[25,'#424642'],[19,'#303334'],[12,'#666a5c']])
    disk(221.5,33.5,r,c);
  for(let j=0;j<8;j++){
    const a=j*Math.PI/4;
    disk(221.5+16*Math.cos(a),33.5+16*Math.sin(a),4.8,'#5f6056');
  }
  rect(123,66,133,55,'#345449');
  for(let i=0;i<3;i++)bloom(145+i*44.5,93,21-i%2*3);
  // Horizontal bands of colour are broken at the projecting blocks.
  rect(0,121,256,46,'#292d2b');
  rect(0,126,256,36,'#747843');
  rect(0,128,256,32,'#2d634e');
  rect(0,130,256,28,'#78a08a');
  rect(0,134,256,20,'#31534d');
  for(let i=0;i<11;i++) {
    const x=15+i*22.6;
    if(i%2)bloom(x,144,12);
    else{
      petal('#52948b',[[x-14,144],[x,136],[x+14,144],[x,152]]);
      disk(x,144,5.4,'#cca356');disk(x,144,3.4,'#a64d34');
    }
  }
  rect(0,168,256,33,'#1d292d');
  for(let i=0;i<7;i++) {
    const x=5+i*35.4;
    petal('#738e81',[[x,196],[x+17,172],[x+34,196]]);
    petal('#25363c',[[x+5,194],[x+17,177],[x+29,194]]);
    disk(x+17,187,3.4,'#c4b275');
  }
  rect(0,201,113,55,'#aca995');
  rect(4,204,105,46,'#cbc6ae');
  g.textAlign='center';g.textBaseline='middle';
  g.font='bold 19px "Noto Serif CJK KR",Batang,serif';
  g.fillStyle='#4d544a';g.fillText('제월루',56,218);
  for(let i=0;i<4;i++)rect(14,231+i*4,84-i%3*6,1,'#95937e');
  rect(114,201,142,55,'#ae8059');
  for(let i=0;i<33;i++){
    const x=117+81*(.5+.47*Math.sin(i*2.722)),y=203+i*1.49;
    rect(x,y,15+42*(.5+.5*Math.cos(i*3.114)),.75,i%3?'#916445':'#c18d61');
  }
}

function paintPulji(g,lamps) {
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const disk=(x,y,r,c)=>{
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fill();
  };
  function flower(x,y,r){
    for(const [q,c] of [[1,'#302a27'],[.93,'#b49a6b'],[.82,'#654138'],[.74,'#2b5050']])
      disk(x,y,q*r,c);
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,dx=Math.cos(a)*.516*r,dy=Math.sin(a)*.516*r;
      disk(x+dx,y+dy,r*.183,'#bfab86');
      disk(x+dx*1.08,y+dy*1.08,r*.127,i%2?'#933f29':'#577568');
    }
    disk(x,y,r*.311,'#1d3936');disk(x,y,r*.227,'#ae603f');disk(x,y,r*.119,'#dcc083');
  }
  rect(0,0,256,256,'#283e38');
  rect(0,0,174,65,'#59382c');
  rect(5,4,165,57,'#976f46');
  rect(7,6,161,53,'#2f211e');
  rect(11,9,153,47,'#3d2722');
  g.textAlign='center';g.textBaseline='middle';
  g.font='bold 40px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';
  for(const [i,c]of [...'庵地佛'].entries()){
    g.fillStyle='#191a18';g.fillText(c,39+i*50,35.4);
    g.fillStyle='#e4d5b6';g.fillText(c,37+i*50,33.1);
  }
  flower(214.5,39.5,35.75);
  // Aged green lattice and a dark backing behind each leaf.
  rect(0,65,105,136,'#4f352a');
  rect(6,68,96,130,'#796047');
  rect(9,71,90,124,'#212724');
  for(let i=0;i<9;i++){
    const x=12+i*10.25;
    rect(x,72,4.5,122,'#365348');
    rect(x+1,72,1.3,122,'#709280');
  }
  for(let i=0;i<12;i++){
    const y=74+i*10.45;
    rect(9,y,90,4.9,'#405d53');
    rect(9,y+1,90,1.31,'#6b8775');
  }
  for(const y of [72,84,123,133.5,172,183.5])rect(8,y,92,2.8,'#6b5140');
  for(const [j,c]of ['#90664a','#7c8769','#a99871','#27493b','#546f58'].entries()){
    rect(105,78+3*j,151,61-6*j,c);
    rect(106,200+3*j,150,56-6*j,c);
  }
  for(let j=0;j<6;j++){
    const x=115+j*26;
    flower(x,109,11+j%2*4);
    if(j%2)flower(x-6,227,18);
  }
  rect(106,141,150,59,'#ceab80');
  for(let i=0;i<127;i++){
    const x=110+140*(.5+.5*Math.sin(i*17.1326)),y=145+(i*17.61)%49;
    rect(x,y,1.3+3.1*(.5+.5*Math.cos(x*2.175)),.8,i%4?'#bf9e79':'#dec092');
  }
  rect(0,201,107,55,'#e1dbcc');
  g.font='bold 17px "Noto Serif CJK KR",Batang,serif';
  g.fillStyle='#965d4d';g.fillText('불지암',54,216);
  for(let i=0;i<4;i++)rect(12,229+i*4.61,81-i%3*6,1.8,'#727770');
}

// Kwijin. Raised members use painted strips. The lattice, rosettes and
// small mountain scene are hand-drawn studies of the surviving decoration.
function paintKwijin(g,lamps) {
  if(lamps)return;
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,c,w=1)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.lineWidth=w;g.strokeStyle=c;g.stroke();
  };
  const poly=(p,c)=>{
    g.beginPath();g.moveTo(...p[0]);for(let i=1;i<p.length;i++)g.lineTo(...p[i]);
    g.closePath();g.fillStyle=c;g.fill();
  };
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();};
  const words=(s,x,y,w,h,c)=>{
    g.fillStyle=c;g.font='bold '+h+'px "Noto Serif CJK KR","Noto Sans CJK KR",serif';
    g.textBaseline='middle';g.textAlign='center';g.fillText(s,x,y,w);
  };
  const dark='#243731',pine='#36725f',jade='#67a585',sky='#b4c9b2',red='#ad4436';
  const rose='#e27357',white='#fff1ce',gold='#deb361',blue='#365b71';
  function blossom(x,y,r,n=6,p=white,c=red) {
    g.save();g.translate(x,y);
    for(let i=0;i<n;i++){
      g.rotate(2*Math.PI/n);
      g.beginPath();g.ellipse(0,-.52*r,.32*r,.48*r,0,0,Math.PI*2);g.fillStyle=p;g.fill();
    }
    dot(0,0,.53*r,c);dot(0,0,.22*r,gold);
    g.restore();
  }
  function clip(x,y,w,h,draw){
    g.save();g.beginPath();g.rect(x,y,w,h);g.clip();draw();g.restore();
  }
  g.save();fill(0,0,256,256,dark);
  fill(3,3,118,42,'#673d28');fill(5,5,114,38,'#e59d49');
  fill(7,6,110,36,'#934c29');fill(8,8,108,32,'#2d2b24');
  for(let i=0;i<3;i++)words('殿樂極'[i],27+35*i,23.5,33,28,white);
  for(const x of [10,114])for(const y of [10,38])dot(x,y,1.2,gold);

  // The centre doors show a flowering vine. Outer leaves carry a
  // crossed lattice or closely spaced chrysanthemums on a dark recess.
  for(const [x,w,k] of [[124,46,0],[174,36,1],[214,38,2]]) {
    fill(x,4,w,120,jade);fill(x+2,6,w-4,116,pine);fill(x+3,7,w-6,114,'#172826');
    clip(x+3,7,w-6,114,()=>{
      if(k<2){
        const d=k?11:8;
        for(let i=-4;i<23;i++)for(const s of [-1,1]){
          line(x,i*d,x+w,i*d+s*w,k?jade:sky,k?3.45:2.6);
          line(x,i*d-.8,x+w,i*d+s*w-.8,k?sky:white,.67);
        }
      }
      if(k===1)for(let i=0;i<9;i++){
        const y=16+i*12;
        if(i%2===0){blossom(x+11,y,6.5);blossom(x+25,y,6.5);}
        else blossom(x+18,y,6.7);
      }
      if(k===2){
        let x0=x+18;
        for(let i=1;i<23;i++){
          const a=x+18+Math.sin(i*.645)*11,h=125-i*5;
          line(x0,h+5,a,h,jade,3.5);x0=a;
          if(i%3===0){
            const s=Math.cos(i*.645)>0?-1:1;
            poly([[a,h],[a+7*s,h-2],[a+10*s,h-9],[a+3*s,h-8]],sky);
          }
        }
        for(const [u,v] of [[9,20],[26,38],[12,63],[23,87]]){
          const a=x+u;
          for(const s of [-1,0,1]) {
            poly([[a,v+4],[a+s*6-2.4,v-2],[a+s*10,v-9],[a+s*6+2.4,v-1]],white);
            line(a,v+3,a+s*8,v-6,rose,2);
          }
          dot(a,v+3,2.7,gold);
        }
        poly([[x+5,106],[x+33,106],[x+25,116],[x+13,116]],red);
        fill(x+5,105,28,2,rose);
      }
    });
  }

  // Frieze. Peaks and pale birds occupy the centre between rosettes.
  fill(4,48,116,28,red);fill(5,50,114,24,gold);fill(7,51,110,22,sky);
  dot(76,57,4.6,'#ce6440');
  poly([[19,70],[33,57],[42,61],[52,53],[65,66],[83,56],[102,69],[102,72],[19,72]],pine);
  poly([[27,71],[43,63],[49,68],[57,60],[68,70],[85,63],[99,72]],jade);
  for(const s of [-1,1]){
    const x=62+17*s;
    poly([[x,63],[x-9,54],[x+1,58],[x+10,54],[x+3,63],[x+9,68],[x+1,65],[x-2,70]],white);
    dot(x,61,1.3,red);blossom(62+s*47,62,10,8,rose,blue);
    for(const a of [-1,1])line(62+s*36,51,62+s*36+a*3,73,white,1.7);
  }
  for(const [y,h] of [[80,23],[107,27]]){
    fill(4,y,116,h,red);fill(4,y+2,116,h-4,white);
    fill(4,y+3,116,h-6,blue);fill(4,y+4,116,h-8,pine);
    for(let i=0;i<5;i++){
      const x=15.6+23.2*i,v=y+h/2;
      poly([[x-11.3,v],[x,v-7],[x+11.3,v],[x,v+7]],jade);
      blossom(x,v,i%2===0?7:5.3,8,i%2?rose:white,red);
      if(y>100)for(const s of [-1,1])dot(x+9*s,v,2,rose);
    }
  }
  // Exposed eave caps. Rosettes on the ends alternate with the round tiles.
  fill(4,138,116,24,pine);fill(4,145,116,2.6,rose);fill(4,149,116,1.4,sky);
  for(let i=0;i<5;i++) {
    const x=15.6+23.2*i;
    for(const u of [x-5.8,x+5.8]){
      dot(u,142.8,5.6,dark);dot(u,142.8,4.7,'#888779');dot(u,142.8,3.5,'#595e5e');dot(u,142.8,1.7,'#a7a592');
    }
    blossom(x,155.4,6,8,white,rose);
    dot(x+10,155,2.6,red);dot(x+10,155,1.5,white);
    const a=x-11.6;
    fill(a,166,23.2,33,i%2?pine:jade);fill(a+2,166,3,33,dark);
    fill(a+5,166,4,33,rose);fill(a+9,166,2,33,white);
    fill(a+11,166,4,33,red);fill(a+16,166,2,33,blue);
    blossom(a+12,192,6.4);
  }
  // Uneven fieldstone joints, shared between the three terraces.
  fill(4,203,116,49,'#615745');
  const rnd=i=>Math.abs(Math.sin(i*73.83+.47))%1;
  clip(4,203,116,49,()=>{
    const stone=['#bcb198','#a89a83','#e4c995','#c1b898','#d2ccb5','#a48164','#d9b889'];
    for(let j=0;j<7;j++){
      const y=202.9+7.16*j;
      for(let i=0,x=3-j%2*8;x<121;i++){
        const k=83*j+i,w=7+15*rnd(k),b=rnd(6+k)*2;
        const p=[[x,y+b],[x+.86*w,y+.5],[x+w-.8,y+2.2],[x+w-1,y+5.9],[x+2,y+6.7],[x,y+5.42]];
        poly(p,stone[Math.floor(7*rnd(k+2))]);line(x+1,y+b+.3,x+.77*w,y+1,'#fff0c89e');
        x+=w;
      }
    }
  });
  fill(124,128,59,55,red);fill(126,130,55,51,white);fill(128,132,51,47,pine);
  for(const x of [133,174])for(const y of [137,174])blossom(x,y,5.2,6,rose);
  dot(153.5,155.5,23,dark);dot(153.5,155.5,21,sky);
  blossom(153.5,155.5,20,12,blue,white);blossom(153.5,155.5,11,8,rose,red);
  fill(187,128,65,55,jade);
  for(let i=0;i<8;i++)line(187+8.1*i,128,187+8.1*i,183,'#26513f',1.6);
  for(const y of [131,178])fill(187,y,65,2.5,pine);
  for(let i=0;i<9;i++){
    const x=124+7.55*i;
    fill(x,187,7.5,64,i%2?'#986042':'#8f573a');fill(x,187,.85,64,'#613922');
    line(x+1,187,x+1,251,'#ce926a',.8);line(x+2,195+25*rnd(i),x+4,248,'#693a2870',.9);
  }
  fill(196,187,56,64,'#e9e1cb');fill(197,188,54,62,'#76847a');fill(198,189,52,60,'#f1eddc');
  words('귀진사',224,197.5,42,12,dark);fill(202,205,44,1,red);
  fill(203,211,20,33,'#dfdbc3');
  for(const [x,y,w,h] of [[207,213,13,9],[207,234,13,7],[204,223,4,10]]) {
    fill(x,y,w,h,red);fill(x+1,y+1,w-2,h-2,pine);
  }
  for(const [i,s] of ['극락전','심검당','주악루'].entries())words(s,235.2,216+10*i,19,6.1,dark);
  g.restore();
}

// The two profile diagrams are interpretive drawings of the excavated beds.
function paintWonsanKiln(g,lamps) {
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const line=(x,y,u,v,c,w=1)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=c;g.lineWidth=w;g.stroke();
  };
  const path=(points,c)=>{
    g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
    g.closePath();g.fillStyle=c;g.fill();
  };
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,2*Math.PI);g.fillStyle=c;g.fill();};
  const label=(s,x,y,w,h,c)=>{
    g.font='bold '+h+'px "Noto Sans CJK KR",sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y,w);
  };
  const jade='#395d54',paper='#e9e3c6',cream='#fff3d4',clay='#954c32',mint='#aac3a7',ochre='#d4a16d';
  let seed=83;
  const rnd=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
  g.save();
  rect(0,0,256,256,'#67523d');
  rect(3,3,250,48,jade);rect(5,5,246,44,mint);rect(7,7,242,40,jade);
  label('원산리 가마터',128,26,175,28,cream);
  for(const x of [24,232]){
    for(const s of [-1,1]) {
      line(x,11,x+9*s,26,mint,1.3);line(x+9*s,26,x,42,mint,1.3);
      line(x,18,x+4*s,26,ochre,1.5);line(x+4*s,26,x,34,ochre,1.5);
    }
  }
  for(const [i,x,w] of [[0,4,119],[1,127,125]]){
    const c=i?jade:clay;
    rect(x,54,w,32,c);rect(x+2,56,w-4,28,paper);rect(x+3,57,w-6,26,c);
    label(i?'2호 청자가마':'1호 도기가마',x+w/2,69,w-10,18,cream);
    rect(x,90,w,72,paper);rect(x+3,93,w-6,15,c);
    label(i?'2호 청자가마':'1호 도기가마',x+w/2,100,w-11,11,cream);
  }
  // Kiln 1 has two channels through its firewall. Kiln 2 has seven
  // openings on its south side and a shorter lining within the first.
  path([[10,120],[19,115],[60,113],[82,118],[92,116],[114,118],[114,124],[86,124],
        [75,130],[65,128],[23,129],[10,125]],clay);
  path([[14,121],[23,117],[59,115],[72,119],[72,125],[56,126],[22,126],[14,124]],ochre);
  rect(78,118,11,7,ochre);rect(71,119,9,2,cream);rect(71,123,9,2,cream);
  for(let x=95;x<112;x+=4)rect(x,117,2.5,9,'#856e53');
  path([[11,133],[26,132],[65,143],[89,145],[113,145],[113,150],[11,150]],'#b18760');
  line(12,133,26,133,clay,1.8);line(26,133,68,146,clay,1.8);line(68,146,97,146,clay,1.7);
  label('9.69 m',63.5,155,70,9,clay);
  const xs=[140,156,172,188,204,220,236];
  line(137,117,237,117,clay,2.5);line(137,127,241,127,clay,2.5);
  for(const x of xs)rect(x,125,3,4,paper);
  rect(135,117,3,11,clay);rect(172,120,62,4,'#c19261');
  line(237,117,245,121,clay,2.1);line(242,127,245,123,clay,2.1);
  line(135,132,239,146,clay,2.2);
  line(239,146,239,150,clay,1.8);line(240,150,246,150,clay,2);
  dot(135,134,2.1,'#7a6354');
  label('38.9 m    /    10°',189,155,103,9,jade);
  rect(4,166,99,39,jade);rect(6,168,95,35,paper);
  label('청자 모형',53,178,88,14,jade);label('992, 993',53,194,79,12,clay);

  // A fire-reddened broken brick face, ash and the seam of the shelter.
  rect(107,166,145,39,'#643925');
  for(let i=0;i<6;i++)for(let j=0,x=107;x<251;j++){
    const y=166+i*6.5,w=Math.min(251-x,6+15*rnd()),h=5.5;
    if(w<=1)break;
    const c=['#ab6946','#ae7351','#874736','#ae7653','#c28b58','#b67548','#855439'][Math.floor(7*rnd())];
    path([[x,y+1.6],[x+1.3,y+.4],[x+w-.7,y+.11],[x+w-.3,y+h-.5],
      [x+w-1.3,y+h+.3],[x+.5,y+h]],c);
    line(x+1.4,y+.7,x+w-1.15,y+.7,'#f0c38c97',.87);
    x+=w;
  }
  rect(4,209,99,43,'#aa764e');
  for(let i=0;i<620;i++)dot(5+96*rnd(),211+39*rnd(),.21+rnd()*1.23,
      ['#f7ca8290','#71452e80','#ac784460','#f2c1a558'][i%4]);
  rect(107,209,145,43,'#657c7b');
  for(let i=0;i<10;i++){
    const x=107+14.5*i;
    rect(x,209,1.3,43,'#455355');rect(x+1.3,209,1.7,43,'#92a49d');
    rect(x+3.1,209,1.2,43,'#576b6b');
    for(let k=1;k<4;k++)dot(x+6,209+k*11,.68,'#455e55');
    line(x,244,x+14.5,244,'#293b3f70',1);
  }
  g.restore();
}

// The scrub-covered western slopes and the lower mounds in open fields.
function paintAncestors(g,lamps) {
  if(!lamps)paintAncestorsSoil(g,false);
}
function paintAncestorsField(g,lamps) {
  if(!lamps)paintAncestorsSoil(g,true);
}

function paintAncestorsSoil(g,open) {
  let seed=open?3504:1762;
  const chance=()=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const box=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h);};
  function stroke(x,y,u,v,w,color){
    g.beginPath();
    g.moveTo(x,y);
    g.lineTo(u,v);
    g.lineWidth=w;
    g.strokeStyle=color;
    g.stroke();
  }
  function grain(x,y,w,h,n,scale,colors){
    for(let i=0;i<n;i++){
      const a=(.18+chance())*scale,b=(.18+chance()*.65)*scale;
      box(x+(w-a)*chance(),y+(h-b)*chance(),a,b,colors[i%colors.length]);
    }
  }
  function scatter(x,y,w,h,n,r,colors){
    for(let i=0;i<n;i++){
      const u=x+chance()*w,v=y+chance()*h,m=(.2+chance()*.66)*r;
      const s=chance()-.5,c=colors[i%colors.length];
      for(let j=0;j<3;j++){
        const t=(j-1)*m*.42,a=u+t*s;
        stroke(a-m*(.38+chance()*.61),v+t,a+m*.525,v+t+m*s*.31,m*.64,c);
      }
    }
  }

  box(0,0,256,256,open?'#909649':'#717e41');
  scatter(15,15,127,127,80,12,['#a88c5534','#54612f36','#53593443','#bea45834','#7fa74852']);
  grain(2,2,154,154,425,3.7,['#28311540','#40503127','#f4d77739','#e5e59941']);
  for(let i=0;i<307;i++){
    const x=5+chance()*147,y=9+chance()*145,b=chance()*2-1,h=1.1+chance()*4;
    stroke(x,y,x+b*1.8,y-h,1.5,'#42422665');
    stroke(x+.81,y-.8,x+b*2.16+1.1,y-h-.7,.8,i%4?'#e6dc8883':'#ffe5a696');
  }

  box(157,0,99,115,open?'#ad905f':'#968152');
  scatter(167,11,76,91,48,9,['#71543450','#a7946d4a','#d5be8257']);
  grain(159,3,94,109,235,2.7,['#4c382a62','#eadaad7a','#66533739']);
  for(let i=0;i<38;i++){
    const x=165+chance()*80,y=5+chance()*103;
    stroke(x,y,x+3.6,y+1,2,'#594b3f63');
    stroke(x,y-.8,x+3,y-.2,.83,'#e2cda8b0');
  }
  box(158,116,98,40,open?'#c4ad65':'#bcc075');
  for(let i=0;i<57;i++){
    const x=161+chance()*87,y=126+chance()*27;
    stroke(x,y,x+2.4,y-6.77,1.43,i%2?'#eedb8caa':'#625c2a84');
  }
  box(0,156,107,100,'#ada696');
  scatter(11,167,84,76,50,10,['#494f4b49','#ece1cf58','#78795c6c','#8586623a']);
  for(let i=0;i<22;i++){
    const x=10+chance()*60,y=165+chance()*79,t=chance()*6-3;
    stroke(x,y,x+11,y+t,1.02,'#695d536a');
    stroke(x+11,y+t,x+15.4,y+t+3.1,.86,'#83746582');
    stroke(x+15.4,y+t+3.1,x+23.1,y+t+1.86,.82,'#786d6256');
  }
  grain(3,159,100,94,390,2.36,['#4d474357','#fffaf2a1','#6d655344','#534c4547']);

  box(107,156,89,100,open?'#98a85c':'#829758');
  scatter(117,166,68,76,51,8,['#3c502c4b','#51493460','#efe49046','#8baf5f75']);
  for(let i=0;i<101;i++){
    const x=114+chance()*73,y=164+chance()*81;
    stroke(x,y,x+3,y+3,1.58,'#3d461d8f');
    stroke(x+2,y+.3,x+4,y-2.1,1.18,'#d5e68580');
  }
  box(196,156,60,100,open?'#776143':'#8b6344');
  for(let i=0;i<55;i++){
    const x=200+chance()*51,y=160+chance()*60,d=5+25*chance();
    stroke(x,y,x+2,y+d,2.48,i%3?'#312a2671':'#bd8d6389');
    stroke(x-1.55,y-1.6,x+.3,y+d*.74,.83,'#e6b08091');
  }
  grain(199,158,54,95,96,2.98,['#35281868','#e0bb795e']);
}

// The six name boards read from right to left. Decorative figures are
// sketches of the small painted panels outside the main hall in Taechon.
function paintMountainWest(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#4b3027');
  if(lamps)return;
  const stroke=(x,y,u,v,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  const leaf=(x,y,w,h,a,c)=>{
    g.beginPath();g.ellipse(x,y,w,h,a,0,2*Math.PI);g.fillStyle=c;g.fill();
  };
  const circle=(x,y,w,c)=>leaf(x,y,w,w,0,c);
  const poly=(points,c)=>{
    g.beginPath();g.moveTo(...points[0]);for(const p of points.slice(1))g.lineTo(...p);
    g.closePath();g.fillStyle=c;g.fill();
  };
  const star=(x,y,r)=>{
    circle(x,y,r,'#e5c98e');
    for(let j=0;j<7;j++){
      const a=j*Math.PI*2/7;
      leaf(x+Math.cos(a)*r*.53,y+Math.sin(a)*r*.53,r*.51,r*.256,a,'#b74b28');
    }
    circle(x,y,r*.377,'#2c6552');circle(x,y,r*.189,'#e8c064');
  };
  for(const [i,t] of ['殿雄大','殿府冥','堂劍尋','門脫解','門王天','祠忠顯'].entries()){
    const x=i%3*85.32,y=Math.floor(i/3)*32,dark=i>=3,fg=dark?'#ecdebc':'#2c2121';
    rect(x,y,85.32,32,'#8b4334');rect(x+2,y+2.1,81.32,27.8,dark?'#271e20':i===2?'#b5a28a':'#e7d9bf');
    g.font='900 23px "Noto Serif CJK KR",serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;
    for(let j=0;j<3;j++){
      const a=x+17.97+j*24.38,b=y+15.62+(j===1?-.52:0);
      g.fillText(t[j],a,b);g.fillText(t[j],a+.52,b+.16);
    }
  }
  // Painted bracket frieze with cream borders, cloud curls and a lotus.
  const cream='#e7cd9a',red='#a3412a',pine='#235f52',jade='#588b75',black='#302629';
  rect(0,64,158,41,'#522828');rect(2,66,154,37,'#a04634');
  rect(2,69,154,31,pine);
  for(const y of [68,100])for(let j=0;j<15;j++){
    const x=7+j*10.27;stroke(x-4,y,x,y-1.88,1.47,cream);stroke(x,y-1.88,x+4,y,1.33,black);
  }
  for(const s of [-1,1]){
    const point=(x,y)=>[79+s*x,84+y];
    for(const h of [-1,1]){
      for(const [i,c] of [black,cream,red,black,jade].entries()){
        const t=h*(14-i*1.32),join=[[3,t],[22,t],[28,t*.51],[43,t*.49],[49,t],[71,t]];
        for(let j=0;j<join.length-1;j++)stroke(...point(...join[j]),...point(...join[j+1]),1.45,c);
      }
    }
    for(let j=0;j<6;j++){
      const x=8+j*10.03;
      for(const h of [-1,1])leaf(...point(x+(h>0?.96:0),h*3.51),5.33,1.4,-s*h*.57,j%2?cream:jade);
    }
    star(...point(18,0),6.16);star(...point(58,0),9.82);
    for(let j=0;j<3;j++){
      const x=34+j*7.12;
      circle(...point(x,0),3.42,black);circle(...point(x,0),2.16,j===1?'#d99b47':'#c3583c');
    }
  }
  star(79,84,11.56);
  rect(158,64,98,41,'#6c2d28');
  for(const s of [-1,1]){
    for(const [i,c] of [cream,red,black,pine,jade,'#b87946'].entries()){
      const t=84.5+s*(17-i*1.69);
      for(let k=0;k<4;k++){
        const a=160+k*23.36;
        stroke(a,t,a+11.67,t-3.24*s,1.8,c);stroke(a+11.67,t-3.24*s,a+23.36,t,1.78,c);
      }
    }
  }
  for(let k=0;k<4;k++)star(171.57+k*23.36,84.5,6.264);
  // Narrow strips run out along the decorated rafters.
  rect(0,105,164,37,'#672d27');
  for(let i=0;i<12;i++){
    const x=7.74+i*13.55;
    for(const [j,c] of [black,'#933a2d',cream,'#d69860'].entries())rect(x-6.25+j,106,12.51-2*j,35,c);
    for(let j=0;j<3;j++)star(x,112+j*11.45,5.11);
    for(const y of [117,128])stroke(x-5.8,y,x+5.8,y,1.31,pine);
  }
  rect(164,105,92,37,'#794438');
  for(let i=0;i<8;i++){
    const x=170.29+11.3*i;
    for(const [j,c]of [black,cream,'#b05437',pine].entries())rect(x-5.32+j,107,10.64-2*j,33,c);
    leaf(x,123.5,2.56,12,0,i%2?jade:'#4e8581');
    star(x,123,4.07);
  }
  // The two outer bays have paired red and green robes on white panels.
  const paper='#e6e2d5';
  for(const i of [0,1]){
    const X=i*42+21,Y=145;
    const p=(x,y)=>[X+x,Y+y],shape=(a,c)=>poly(a.map(q=>p(...q)),c);
    const robe=i?'#235540':'#a7452e',fold=i?'#18362e':'#722923';
    rect(i*42,142,42,114,paper);
    shape([[-7,27],[4,27],[14,34],[14,53],[10,68],[15,102],[4,103],[-15,100],[-11,76],[-14,50],[-14,34]],fold);
    shape([[-8,25],[5,27],[12,34],[10,50],[8,64],[12,99],[1,101],[-13,98],[-8,70],[-12,51],[-12,31]],robe);
    const tan='#d4aa80';
    leaf(...p(.4,21),6.61,9.32,-.3,tan);
    leaf(...p(-3.2,21.84),2.47,3.63,.47,'#f1d6aa');
    shape([[-7,18],[-9,8],[-1,4],[4,8],[7,18],[.3,14]],i?pine:'#293233');
    stroke(...p(1,20),...p(3,20.4),1.04,black);
    stroke(...p(4,22),...p(5,23),1,black);
    shape([[0,26],[6,26],[4,33],[2,36]],i?black:'#83543f');
    for(let j=0;j<3;j++)stroke(...p(-2+4*j,62),...p(-6+7*j,98),.96,fold);
    stroke(...p(-6,31),...p(1,55),1.6,i?cream:fold);
    stroke(...p(1,55),...p(11,50),1.4,i?cream:fold);
    shape([[-12,32],[-4,34],[7,45],[3,51],[-9,45]],i?'#eee1be':'#b95b40');
    circle(...p(6.5,42),2.83,tan);
    stroke(...p(-12,99),...p(11,102),1.41,'#d4b772');
    if(i){
      stroke(...p(-2,61),...p(10,58),1.42,cream);
      stroke(...p(9,59),...p(6,93),1.69,cream);
      stroke(...p(9,59),...p(12,84),1.01,cream);
    }else{
      stroke(...p(-15,17),...p(16,44),1.29,black);stroke(...p(-15,15),...p(-12,18),1.5,cream);
    }
  }
  rect(84,142,26,114,paper);
  for(let i=0;i<8;i++){
    const x=98+4.1*Math.sin(1.13*i),y=148+13.46*i;
    stroke(x,y,98+4.1*Math.sin(1.13*(i+1)),y+13.46,1.27,pine);
    if(i===1||i===5)star(x,y,6.18);
    for(const s of [-1,1])leaf(x+3.47*s,y-1.2,5.66,1.46,-s*.83,jade);
  }
  // Rectangular and diagonal lattice, and a pale vertical plank surface.
  rect(110,142,49,114,'#233833');
  for(let i=0;i<14;i++)rect(112.78+i*3.37,144,1.46,110,'#406154');
  for(let i=0;i<30;i++)rect(111,145.42+i*3.72,47,1.06,i%5?'#325144':'#729074');
  rect(159,142,49,114,'#284f45');
  for(let i=0;i<7;i++)for(let j=0;j<15;j++){
    const x=161.43+i*6.94,y=145.45+j*7.36;
    for(const s of [-1,1])stroke(x-3.46,y-3.65*s,x+3.46,y+3.65*s,1.21,'#ddc994');
    circle(x,y,1.42,'#f0e6c4');
  }
  rect(208,142,48,114,'#c7c3b5');
  for(let i=0;i<8;i++){
    const x=209+i*6;
    rect(x,143,1.02,113,'#938c7e');rect(x+1,144,.93,110,'#e1dacd');
    for(let j=0;j<4;j++)rect(x+2+(j+i)%2,145+(17*i+19*j)%72,.92,14+j*3.9,'#bbb7ab');
  }
}

function paintMountainNorth(g,lamps) {
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  rect(0,0,256,256,lamps?'#000':'#635442');
  if(lamps)return;
  const path=(pts,w,c)=>{
    g.lineWidth=w;g.strokeStyle=c;g.beginPath();g.moveTo(...pts[0]);
    for(const p of pts.slice(1))g.lineTo(...p);g.stroke();
  };
  const fill=(pts,c)=>{
    g.fillStyle=c;g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);
    g.closePath();g.fill();
  };
  const oval=(x,y,w,d,c)=>{
    g.beginPath();g.ellipse(x,y,w,d,0,0,2*Math.PI);g.fillStyle=c;g.fill();
  };
  let seed=78794;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(a.length*rand())];
  function grain(x,y,w,d,n,pal,a,b){
    for(let i=0;i<n;i++)rect(x+rand()*w,y+rand()*d,a*(.12+.88*rand()),b*(.16+.84*rand()),pick(pal));
  }
  // Fluted greys, dry wood and rough white render.
  rect(0,0,108,75,'#46433d');
  for(let i=0;i<9;i++){
    const x=12*i;
    for(const [j,c]of ['#302e2b','#69685e','#77776d','#918f87','#a09e94','#716f6a','#52524c','#44433d','#6d6c65','#939185','#ababa3','#8f8d87'].entries())
      rect(x+j,0,1.28,75,c);
    for(let j=0;j<8;j++){
      const y=j*9.63;
      path([[x+.4,y],[x+3.26,y+1.8],[x+7.27,y],[x+10.5,y-1.38],[x+11.8,y]],1.6,'#3b3835');
      path([[x+.4,y+1.16],[x+3.26,y+2.96],[x+7.27,y+1.16],[x+10.5,y-.22],[x+11.8,y+1.16]],1,'#b1aca0');
    }
  }
  rect(108,0,66,75,'#9f8267');
  for(let j=0;j<11;j++){
    rect(109+6*j,0,1,75,'#705543');rect(110+6*j,0,1.25,75,'#c3a38b');
  }
  grain(109,1,63,52,157,['#9d7157','#b89778','#866952'],.86,21);
  rect(174,0,82,75,'#efe7d5');
  grain(176,1,76,69,520,['#ddd1bc','#e7decb','#fbf5e7'],2.15,2.43);
  // Dressed plinths and the dry stone wall have separate joint patterns.
  rect(0,75,82,78,'#b4aea1');
  grain(2,76,76,72,786,['#d8cebd','#c8bda9','#a59e90','#8f897c','#aaa69e'],2.49,2.48);
  for(let j=0;j<13;j++){
    const x=3+rand()*61,y=78+rand()*59;
    path([[x,y],[x+4,y+3],[x+8,y+2],[x+12,y+5]],.63,'#938d80');
  }
  rect(82,75,94,78,'#5b5448');
  for(let j=0;j<9;j++){
    let x=82+rand()*2.43;
    while(x<172){
      const y=75+j*8.61,w=Math.min(176-x,7+rand()*13.42);
      const p=[[x+1,y+2.1],[x+3,y+.06],[x+w-1.39,y+.74],[x+w-.46,y+4.6],[x+w-2.75,y+7.61],[x+1.2,y+7.33]];
      fill(p,pick(['#9c9586','#8e897f','#b0a999','#b9b3a7','#b29f84','#877a6f']));
      path(p.slice(0,3),1.08,'#dbcdb2');path(p.slice(3),.89,'#665c50');
      x+=w;
    }
  }
  // Neutral grain keeps winter snow white on both hillsides.
  rect(176,75,80,78,'#e7e7e7');
  grain(177,77,75,72,1211,['#ededed','#f8f8f8','#cecece','#e1e1e1','#ffffff'],3.2,2.69);
  // The pond is darker at the inlet. Floating leaves break up the rim.
  for(let i=0;i<101;i++) {
    const rgb=[40+Math.floor(.47*i),63+Math.floor(.55*i),58+Math.floor(.67*i)];
    rect(0,153+i,109,1.26,'rgb('+rgb.join(',')+')');
  }
  for(let i=0;i<305;i++){
    const a=rand()*104,z=156+rand()*74,d=3.17+rand()*4.31;
    if(z>198+6*Math.sin(a*.108)&&a>19)continue;
    const c=pick(['#333e34','#3c4d44','#345044','#334941','#324941','#3c4b39']);
    rect(a,z,Math.min(d,107-a),1.3+rand()*2.03,c);
  }
  for(let i=0;i<396;i++) {
    const x=rand()*96,y=156+rand()*96;
    const c=pick(['#557369','#47615f','#6b8381','#485d58','#7e9276','#546a75']);
    path([[x,y],[x+3,y-.41],[x+4.91+rand()*7,y+.43]],rand()*.91,c);
  }
  for(let i=0;i<392;i++) {
    const a=rand()*2*Math.PI,r=.68+rand()*.26;
    if(Math.sin(a)>.1&&Math.cos(a)>.13)continue;
    oval(53+49*r*Math.cos(a),203+46*r*Math.sin(a),1+rand()*2.16,.36+rand()*.77,pick(['#80924e','#92954b','#aaab62','#b4ad62']));
  }
  rect(109,153,79,103,'#cebea2');
  grain(110,155,75,97,891,['#decdb0','#b7a486','#bfb29b','#c5b399','#ded5b9'],2.28,1.87);
  rect(188,153,68,50,'#706656');
  for(let i=0;i<11;i++) {
    const x=191+i*6;
    rect(x,154,4.71,47,'#9b9282');rect(x+1,154,2.61,47,'#b2aba0');
    for(let j=0;j<8;j++)rect(x,156+j*5.84,4.8,1,'#685e55');
  }
  rect(188,203,68,53,'#7d4431');
  for(const [i,c]of ['#ebd6ab','#55342d','#608b75','#3c6255'].entries()){
    rect(188,206+1.44*i,68,1.52,c);rect(188,251-1.44*i,68,1.5,c);
  }
  for(let i=0;i<3;i++) {
    const x=201+i*20.7;
    for(let j=0;j<7;j++){
      const a=Math.PI*2*j/7;
      oval(x+5.5*Math.sin(a),229+7.5*Math.cos(a),2.89,4.27,j%2?'#c69a61':'#dbc294');
    }
    oval(x,229,4.34,5.51,'#285845');oval(x,229,2.13,2.72,'#cca15b');
  }
}
