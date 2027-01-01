// River pavilions, coastal sites and the northern plateau share one atlas.
export function paintHeritage(g,cell,lamps) {
  const draw=cell===7?paintMoran:cell===8?paintRazon:cell===9?paintHwang2:
    cell===11?paintPlateau:cell===12?paintPyongan:null;
  if(!draw)return false;
  draw(g,lamps);
  return true;
}

// Cell 7. Hand-painted timber patterns, tiles, stonework and pond ripples.
function paintMoran(g,lamps){
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const oval=(x,y,w,h,c,a=0)=>{
    g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const path=(color,w,x,y,...xy)=>{
    g.beginPath();g.moveTo(x,y);
    for(let i=0;i<xy.length;i+=2)g.lineTo(xy[i],xy[i+1]);
    if(w){g.lineWidth=w;g.strokeStyle=color;g.stroke();}
    else{g.fillStyle=color;g.fill();}
  };
  let seed=1759;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296;
  const navy='#172933',jade='#26705f',fir='#154943',salt='#c1d8b1',moss='#7d9876';
  const red='#a3362a',orange='#e5734f',brass='#d4994b',gold='#f2cd82',black='#211c1e';
  function flower(x,y,r,pale=false){
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,dx=Math.cos(a),dy=Math.sin(a);
      oval(x+r*.57*dx,y+r*.57*dy,r*.47,r*.217,pale?salt:gold,a);
      oval(x+r*.6*dx,y+r*.6*dy,r*.381,r*.142,pale?moss:i%2?red:orange,a);
      if(r>8)oval(x+r*.56*dx,y+r*.56*dy,r*.073,r*.08,pale?salt:'#ffbf68');
    }
    oval(x,y,r*.33,r*.33,pale?fir:black);
    oval(x,y,r*.243,r*.243,pale?salt:gold);
    oval(x,y,r*.106,r*.106,pale?moss:red);
  }
  if(!lamps){
    fill(0,0,256,256,navy);
    // Deep blue beams have scrolls at the shoulders and lotus bosses.
    for(const s of [-1,1]){
      const u=x=>128+s*(128-x),v=a=>22+a;
      for(const [j,c] of [brass,red,navy,jade,gold].entries())fill(0,v(s*(19-j*1.54))-.72,256,1.48,c);
      for(const dy of [-1,1]){
        const arc=(c,w,...a)=>path(c,w,...a.map((p,i)=>i%2?v(dy*p):u(p)));
        arc(brass,1.4,11,10,24,7,31,1,44,1,52,9,58,10,63,5,59,3,55,6);
        arc(gold,1.2,58,11,70,9,84,2,102,4,109,9,104,11,99,9);
        arc(jade,0,24,11,32,3,44,4,45,7,36,10,32,7);
        arc(salt,1,27,10,35,5,43,6);
        arc('#597a63',0,69,13,81,7,84,9,94,7,99,11);
        arc(gold,1,71,13,82,9,94,9);
      }
      flower(u(14),22,6);
      flower(u(87),22,7);
    }
    flower(128,22,10.8);
    // The gate has bolder ochre outlines and red end grain.
    fill(0,43,256,43,fir);
    fill(0,47,256,34,'#21302b');
    for(const s of [-1,1]){
      for(const [j,c] of [red,gold,'#102b2e',jade,salt].entries())fill(0,64+s*(19-j*1.56)-.83,256,1.62,c);
      const u=x=>128+(x-128)*s;
      for(const [i,c] of [red,black,gold,red,jade,gold,navy].entries()){
        const xx=34+i*3.09;
        path(c,0,u(xx),51,u(xx+4.1),51,u(xx+.042),64,u(xx+4),77,u(xx),77,u(xx-4.12),64);
      }
      for(const k of [-1,1]){
        const y=v=>64+v*k;
        path(gold,1.8,u(57),y(10),u(67),y(7),u(70),y(.3),u(77),y(.3),u(88),y(8),u(102),y(9),u(111),y(4));
        path(red,0,u(94),y(.9),u(83),y(1),u(95),y(7),u(104),y(6));
        path(moss,0,u(78),y(8),u(72),y(3),u(69),y(9),u(61),y(12),u(83),y(12));
      }
      flower(u(18),64,11);
    }
    flower(128,64,11.73);
    // Weathered grey-green paint at the pond.
    fill(0,86,256,28,'#98aaa5');
    for(const s of [-1,1]){
      fill(0,100+s*8.1,256,1.3,'#d5d0b2');
      fill(0,100+s*6.5,256,1.14,'#688376');
    }
    for(let i=0;i<770;i++){
      const x=4+random()*236,y=88+random()*23;
      fill(x,y,random()*14,.53,i%2?'#819b9478':'#bdc5a875');
    }
    for(let j=0;j<5;j++){
      const x=26+51*j;
      for(const s of [-1,1]){
        oval(x+s*14,100,9,2.68,'#739080');
        oval(x+s*14,100,6.91,1.69,'#9db3a6');
      }
      flower(x,100,6.55,true);
    }
    fill(0,114,256,43,black);
    for(let i=0;i<2;i++){
      const x=211+i*28;
      oval(x,135,12.5,12.5,i?'#576d64':'#163b3f');
      oval(x,135,11.2,11.2,i?'#c0c9b9':brass);
      oval(x,135,10.12,10.12,i?'#899e94':'#163436');
      flower(x,135,8.82,!!i);
    }
    // Red clay barrel tiles, six flutes across a sun-bleached section.
    fill(0,157,128,47,'#7d5045');
    for(let j=0;j<5;j++){
      const y=158+j*10;
      for(let i=0;i<6;i++){
        const x=3+i*20.15;
        fill(x,y,20.42,9.4,['#ac7058','#bf8765','#a3705a','#a56c58','#98725e'][Math.floor(random()*5)]);
        fill(x+2,y,16,1.121,'#e5ad83');
        fill(x-1.5,y,4.4,10,'#67473e');
        fill(x-.74,y,2.6,10,'#c99072');
      }
    }
    for(let i=0;i<98;i++)oval(2+random()*121,159+random()*41,random()*1.53,.67,i%2?'#744e43':'#c0916d');
    // Varied courses of pale warm masonry below the arch.
    fill(128,157,128,47,'#847460');
    for(let j=0;j<5;j++){
      const y=159+8.82*j;
      for(let i=0;i<5;i++){
        const x=130+i*30.55-(j%2?13.41:0),a=Math.max(128,x),b=Math.min(255,x+29.73);
        if(b-a<1)continue;
        const c=['#dbbc8f','#e9cc9b','#d5c098','#e4d1aa','#bda37e'][Math.floor(random()*5)];
        fill(a,y,b-a,8.26,c);
        fill(a,y,b-a,.73,'#f0d4a8');
        fill(a,y+7.51,b-a,.83,'#af936c');
      }
    }
    for(let i=0;i<1320;i++){
      const x=129+random()*125,y=158+random()*44;
      fill(x,y,random()*2.6,.38+random()*.839,i%2?'#6c63493b':'#f1dcac6e');
    }
    // Broken surface highlights and ripples. Colour is modulated near the banks.
    fill(0,204,128,52,'#5c8980');
    for(let i=0;i<255;i++){
      const x=random()*116,y=205+random()*49,w=2+random()*14;
      path(['#88aba6','#668e7c','#4d796a','#94aaa0','#7fa394'][i%5],.27+random()*.7,x,y,x+w*.37,y-.51,Math.min(x+w,127),y+.12);
    }
    fill(128,204,128,52,'#203a39');
    for(let i=0;i<8;i++){
      const x=137+i*13.07;
      fill(x-5.22,205,10,17,'#844034');
      oval(x,215,4.09,4.14,'#291d1c');flower(x,215,3.33);
      fill(x-5.85,224,11.56,28,'#206858');
      fill(x-5.26,224,10.65,28,'#46876d');
      fill(x-4.51,224,8.43,28,'#c6bfa2');
      fill(x-4.24,224,8.3,28,'#405f4d');
    }
    fill(130,223,105,2,brass);
    fill(130,229,105,1.2,red);
    fill(130,248,105,1.5,brass);
  }
  // The pale strip is neutral in daylight. Its second map gives the
  // gate's masonry a soft pool of light above each curb lamp.
  if(!lamps)fill(198,148,58,9,'#ffffff');
  else{
    for(let j=0;j<9;j++){
      const k=j/8;
      for(let i=0;i<58;i++){
        const d=(i-32.6)/(15.8-9.3*k);
        const v=(13+86*k*k)*Math.exp(-d*d);
        const color=[v,v*.713,v*.442].map(Math.round);
        fill(198+i,148+j,1,1,'rgb('+color.join(',')+')');
      }
    }
    for(let i=0;i<34;i++){
      const x=4+i*3.249,y=211+17.3*(1+Math.sin(i*2.37));
      path('#0f1b1b',.47,x,y,x+7.32,y-.73);
    }
  }
  for(const [i,text] of ['亭流淸','애련당'].entries()){
    const x=99*i;
    if(!lamps){
      fill(x+2,115,95,41,'#c19d67');fill(x+3.27,116.31,92.46,38.28,'#222221');
    }
    g.fillStyle=lamps?'#675033':'#fff3d8';
    g.font='bold 29px "Noto Serif CJK KR",Batang,serif';
    g.textAlign='center';g.textBaseline='middle';
    for(let j=0;j<text.length;j++)g.fillText(text[j],x+20+29.65*j,135.78,28.42);
  }
  fill(238,205,18,51,lamps?'#ffe3a6':'#fff8e3');
}

// A row of landscape studies, six smaller panels, entrance lettering,
// hotel windows, sea wall stones and the plaza's scored concrete paving.
function paintRazon(g,lamps){
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{
    g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  };
  const shape=(c,w,...p)=>{
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    if(w){g.strokeStyle=c;g.lineWidth=w;g.stroke();}
    else {g.fillStyle=c;g.fill();}
  };
  let seed=915492;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const label=(s,y,h,w,c)=>{
    g.fillStyle=c;g.font='bold '+h+'px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(s,80,y,w);
  };
  rect(0,0,256,256,lamps?'#000':'#4b4340');
  if(!lamps)rect(0,128,160,45,'#926450');
  label('엠페러오락호텔',152,21,148,lamps?'#4c3921':'#673f29');
  label('엠페러오락호텔',150,21,148,lamps?'#cb8b41':'#f1d49c');
  rect(162,128,94,45,lamps?'#000':'#957f70');
  for(let i=0;i<3;i++){
    const x=164+i*30;
    rect(x,130,29,41,lamps?'#000':'#403933');
    rect(x+1,131,27,39,lamps?'#ffc67a':'#33454a');
    rect(x+2,132,25,4,lamps?'#e59a51':'#2b3437');
    if(i!==1){
      for(let j=0;j<4;j++){
        const a=i?x+26-5*j:x+2+5*j;
        rect(a,133,j%2?2:3,36,lamps?'#df9a59':j%2?'#745f55':'#958278');
      }
    }
  }
  if(lamps){
    rect(205,179,48,68,'#f7ca8b');
    for(const x of [215,230,244])rect(x,179,2,68,'#301d07');
    rect(205,194,48,2,'#40240a');
    return;
  }
  const blue='#325974',pine='#20413b',white='#fff3d4';
  const field=(x,y,w,d,c)=>{
    rect(x,y,w,d,'#a77c3c');rect(x+1,y+1,w-2,d-2,white);rect(x+3,y+3,w-6,d-6,c);
  };
  const boat=(x,y,k)=>{
    shape('#372d31',0,x-8*k,y,x+8*k,y-k,x+5*k,y+2*k,x-5*k,y+3*k);
    shape('#443e30',1,x,y,x,y-13*k);
    shape(white,0,x+k,y-2*k,x+k,y-13*k,x+6*k,y-2*k);
    shape('#b33d27',0,x-k,y-2*k,x-k,y-10*k,x-6*k,y-k);
  };
  // Open sea, coastal mountains, fields and the harbour. Each study is a
  // new drawing, with its own horizon, paper colour and brush marks.
  for(let i=0;i<4;i++){
    const x=i*64;
    field(x,0,64,50,['#93cede','#dec7ad','#eadbad','#e69867'][i]);
    dot(x+(i===2?17:44),13,5,i===3?'#ffe395':'#fff8cd');
    for(let j=0;j<6;j++)rect(x+7+4*j,7+2*(j%2),8+rand()*8,1,white);
    shape('#628596',0,x+3,24,x+10,16,x+18,21,x+24,12+5*i,x+29,17,x+39,23,x+48,18,x+61,22,x+61,30,x+3,30);
    shape(i===2?'#729448':'#395769',0,x+3,19,x+14,24,x+18,22,x+33,26,x+51,27,x+61,23,x+61,31,x+3,31);
    rect(x+3,28,58,19,i===2?'#b4bf60':i===3?'#b35f4c':'#4c91ad');
    for(let j=0;j<29;j++){
      if(i===2){
        const u=x+4+j*1.97;
        shape(j%2?'#385e28':'#e3d75d',1,u,46,x+28+.22*j,29);
      }else rect(x+4+47*rand(),29+16*rand(),2+6*rand(),1,j%3?'#d2dcbc':'#467187');
    }
    if(i===1){
      shape('#734a35',0,x+3,25,x+13,16,x+18,18,x+23,32,x+37,36,x+35,39,x+3,38);
      shape('#ac7757',0,x+4,25,x+12,18,x+15,34,x+8,29);
      for(const u of [8,14,17])shape(pine,0,x+u-3,20,x+u,10+(u%2)*4,x+u+3,21);
    }else if(i===2){
      for(let j=0;j<3;j++){
        const u=x+14+10*j;
        rect(u,25,8,5,'#f4e8c1');shape('#88423b',0,u-1,25,u+4,21,u+9,25);
      }
    }else{
      boat(x+24,37,1.11);
      boat(x+47,32,.65);
      if(i===3)shape('#383741',2,x+5,28,x+5,17,x+19,17,x+12,20);
    }
  }
  for(let j=0;j<6;j++){
    const x=j*42+2;
    field(x,52,42,74,['#e8e0aa','#70bdc2','#eee0c8','#e6b273','#c2d6ce','#344d5a'][j]);
    if(j%2===0){
      const c=['#be382f','#ea8a46','#eaebdb'][j/2];
      for(let i=0;i<4;i++){
        const u=x+8+7*i,b=68+8*(i%3);
        shape('#436842',1.6,x+19,119,u,b);
        shape('#699351',0,u,96,u-3,83,u+9,93,u+4,99);
        for(let k=0;k<6;k++)dot(u+3*Math.cos(k*1.047),b+3*Math.sin(k*1.047),2.51,c);
        dot(u,b,1.76,'#f7d36f');
      }
      shape(j?'#5e91a0':'#ad6642',0,x+12,96,x+29,96,x+26,118,x+16,118);
      rect(x+13,100,15,2,white);
    }else{
      const dusk=j===5;
      dot(x+28,67,6,dusk?'#fad57d':'#fff3b2');
      shape(blue,0,x+3,88,x+14,70,x+21,81,x+28,74,x+39,85,x+39,96,x+3,96);
      shape(dusk?'#141f33':pine,0,x+3,85,x+11,77,x+18,96,x+30,85,x+39,80,x+39,123,x+3,123);
      shape(dusk?'#546478':'#80bbbc',0,x+9,120,x+19,96,x+35,96,x+24,104,x+34,120);
      for(let i=0;i<11;i++)rect(x+17+6*rand(),99+18*rand(),3,1,dusk?'#eccd84':white);
      if(j===1)boat(x+20,112,.81);
      else for(let i=0;i<4;i++)shape('#142c2e',0,x+5+i*2,116-i*5,x+8+i*2,88-i*4,x+11+i*2,116-i*5);
    }
  }
  rect(0,175,100,81,'#504941');
  for(let j=0;j<6;j++)for(let x=0;x<98;){
    const u=Math.min(99,x+12+rand()*19),y=175+j*13.4,k=rand();
    shape(k<.31?'#6c6359':k<.7?'#988670':'#827870',0,x+1,y+2,x+5,y,u-2,y+1,u,y+10,u-4,y+13,x+3,y+12);
    shape('#b9a790',1,x+2,y+3,x+6,y+1,u-4,y+2);
    x=u;
  }
  rect(102,175,98,81,'#a39d94');
  for(let j=0;j<5;j++)for(let i=0;i<6;i++){
    const x=102+i*16.4,y=175+j*16.2;
    rect(x,y,15.4,15.3,rand()>.53?'#e1dcd3':'#ddd7cb');
    rect(x+.3,y,15.1,.76,'#d3ccc1');
  }
  for(let i=0;i<788;i++)rect(1+196*rand(),176+79*rand(),1+rand(),.9,i%2?'rgba(71,67,65,.081)':'rgba(244,222,189,.117)');
  rect(202,175,54,81,'#353735');
  rect(204,177,50,75,'#517481');
  shape('#8dadaf',0,204,198,236,177,252,177,204,214);
  shape('#334950',0,204,226,214,216,228,229,239,208,254,222,254,252,204,252);
  for(const x of [215,230,244])rect(x,177,2,76,'#907964');
  rect(204,194,50,2,'#a28d79');
}

// Painted timber, carved reliefs, wet granite and wind-marked sand.
function paintHwang2(g,lamps) {
  if(lamps)return;
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const pen=(x,y,u,v,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  };
  let seed=119303;
  const rand=()=>{seed=48271*seed%2147483647;return seed/2147483647;};
  const timber='#573625',jade='#476951',brass='#bfa264',chalk='#d9cab0',shadow='#352a21';
  for(const [left,w,glass,frame] of [[2,48,'#2b3030','#584134'],[52,42,'#c9c2ac','#694731']]) {
    rect(left,1,w,66,shadow);
    rect(left+2,4,w-4,44,glass);
    for(let j=1;j<9;j++){
      rect(left+w*j/9,5,1,43,frame);
      if(j<7)rect(left+2,4+j*6.3,w-4,1,frame);
    }
    for(let i=0;i<3;i++) {
      const x=left+i*w/3;
      rect(x,1,2.1,66,timber);rect(x+2,47,w/3-2,17,frame);
      rect(x+4,50,w/3-6,12,'#412d24');rect(x+5,51,w/3-8,10,'#593e2a');
    }
    rect(left,4,w,2,timber);rect(left,46,w,2,timber);
  }
  rect(96,1,113,33,timber);rect(98,3,109,29,'#231b15');
  g.fillStyle=chalk;g.font='bold 25px "Noto Serif CJK KR", "AppleMyungjo", serif';
  g.textAlign='center';g.textBaseline='middle';g.fillText('殿 雄 大',152,17);
  rect(96,35,113,31,'#524628');rect(96,37,113,27,'#273d32');
  for(let j=0;j<6;j++) {
    const x=105+19*j;
    for(let i=0;i<8;i++){
      const t=Math.PI*i/4;
      dot(x+6.4*Math.cos(t),50.2+7.2*Math.sin(t),3.16,i%2?'#3c7060':'#90492c');
    }
    dot(x,50,5.17,brass);dot(x,50,4.28,jade);dot(x,50,1.7,chalk);
  }
  rect(211,1,44,66,'#35291e');
  for(let j=0;j<5;j++) {
    const x=213+j*8;
    rect(x,2,6.1,62,'#5a3a25');rect(x,2,2.5,63,'#764e2d');
    for(let i=0;i<4;i++)rect(x,5+i*4,6.2,2.3,i%2?jade:brass);
    dot(x+3,60,2.74,'#a4916f');
  }
  // Incised guardian and lotus patterns. The relief has two depth tones.
  const granite=['#8f8878','#bdb6a7','#a6a193','#ded8cd'];
  rect(1,68,155,48,'#bab2a1');
  for(let j=0;j<650;j++)dot(3+151*rand(),70+43*rand(),.37+rand()*.69,granite[j%4]);
  for(const e of [-1,1]) {
    const c=e<0?'#7e796d':'#dad2bf',dark='#7e796d';
    const line=(x,y,a,b,w=1.51)=>pen(x+.68*e,y,a+.68*e,b,w,c);
    dot(21+e,78,5.41,c);dot(21+e,73,2.54,c);
    for(const s of [-1,1]) {
      line(21,82,21+9*s,86,2);line(21+9*s,86,21+7*s,91);
      line(21+7*s,91,21,101,2);line(21+9*s,96,21,99,2);
      line(21+7*s,97,21+10*s,109,2);line(21+10*s,109,21+2*s,105);
      line(21+3*s,105,21+3*s,111,2.35);line(21+3*s,111,21+7*s,111,2.26);
      line(21+9*s,85,21+12*s,94,2);line(21+12*s,94,21+11*s,102,2);
      for(let j=0;j<2;j++){
        line(59+4*s*j,72,59+s*(9+j*4),86,2);
        line(59+s*(9+j*4),86,59+s*(8+j*3),101,2);
        line(59+s*(8+j*3),101,59,112,1.7);
      }
    }
    line(14,87,26,93,2);line(14,90,25,96);
    line(29,80,35,106,1.4);dot(28,79,1.9,dark);
  }
  // Pine needles and leaves at the edge of the sand.
  rect(158,68,97,48,'#294b37');
  for(let i=0;i<510;i++){
    const x=162+88*rand(),y=71+41*rand(),s=rand()-.5;
    pen(x,y,x+6*s,y-3+5*rand(),.8+rand()*1.29,['#496b42','#708343','#42664e','#223d2d'][i%4]);
  }
  rect(1,117,90,137,'#d0c4b4');
  for(let j=0;j<1030;j++) {
    const u=4+81*rand(),v=120+126*rand(),d=2.46*rand();
    pen(u,v,u+1.21*d,v+2*d,.48+.59*rand(),['#aea393','#d8d0c6','#bdb6ae','#e7dece','#c7bbac'][j%5]);
  }
  for(let i=0;i<4;i++)for(let j=0;j<10;j++) {
    const x=6+20*i+4*Math.sin(i+j*.68),y=120+12*j;
    pen(x,y,x+3.66,y+12,.96,'#afa99c');
  }
  rect(92,117,55,86,'#bfd6db');
  for(let i=0;i<229;i++){
    const x=94+49*rand(),y=120+61*rand(),d=2+17*rand();
    pen(x,y,x+1.62*rand(),y+d,.64+1.23*rand(),['#90abb6','#f8fbf9','#dae6e6','#b2cbd2'][i%4]);
  }
  rect(92,205,55,49,'#deebe9');
  for(let i=0;i<216;i++)dot(96+47*rand(),208+42*rand(),.7+1.6*rand(),['#bdd4d5','#ebf1ed','#ffffff','#d2e4e4'][i%4]);
  rect(149,117,106,86,'#ecdab9');
  for(let j=0;j<652;j++)dot(151+101*rand(),118+83*rand(),.26+.58*rand(),['#e4d0aa','#efe4cb','#decead','#d8c7a8'][j%4]);
  for(let i=0;i<7;i++)for(let j=0;j<10;j++) {
    const y=j=>121+i*12+1.79*Math.sin(j*.728+3.22*i),x=152+j*9.88;
    pen(x,y(j),x+9.91,y(j+1),.91,'#e0cfae');
    pen(x,y(j)+1.38,x+9.91,y(j+1)+1.38,.85,'#f3e6ca');
  }
  rect(149,205,106,49,'#446654');
  for(let j=0;j<327;j++){
    const x=150+100*rand(),y=207+42*rand();
    pen(x,y,x+3.5*rand(),y+2.47*rand(),1.84,['#395945','#547445','#598057','#88944b'][j%4]);
  }
}

// Three upper river exteriors. The eaves and corbels share the temple UV coordinates.
function paintPlateau(g,lamps) {

  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const dot=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();};
  const stroke=(a,b,x,y,w,c)=>{
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(a,b);g.lineTo(x,y);g.stroke();
  };
  let n=95073;
  const rand=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296);
  const cream='#f8eebb',gold='#e5a461',pink='#f59673',wine='#742724',red='#a6332a';
  const blue='#2b4451',jade='#255953',mint='#77a391',green='#387058',ink='#291e1b';
  function lotus(x,y,r,k){
    for(let j=0;j<8;j++){
      const a=j*Math.PI/4+k,u=x+r*.69*Math.cos(a),v=y+r*.69*Math.sin(a);
      dot(u,v,.325*r,cream);dot(u,v,.23*r,j%2?pink:red);
    }
    dot(x,y,r*.52,gold);dot(x,y,r*.379,jade);dot(x,y,r*.231,cream);dot(x,y,r*.12,red);
  }
  rect(0,0,256,256,'#160f0c');

  if(lamps){
    rect(0,0,256,256,'#000000');
    rect(120,205,130,19,'#333333');
    return;
  }
  // Fractured basalt around the springs. Dry faces use the same joints
  // without the green cast of the watercourse.
  rect(2,2,113,131,'#cbceca');
  for(let i=0;i<314;i++){
    const x=4+rand()*106,y=6+rand()*121;
    stroke(x,y,x+.74-rand()*2,Math.min(131,y+22*rand()),rand()*4+.71,
      ['#adb2b2','#c8cec2','#eeeae1','#ebece1','#fbfcf8'][i%5]);
  }
  for(let i=0;i<71;i++){
    let u=5+rand()*101,v=4+rand()*107;
    for(let j=0;j<9;j++){
      const x=u+(i%3?rand()*2-1:4.98),y=v+(i%3?2+rand()*3:rand()*3-1.4);
      if(x<4||x>111||y<3||y>129)break;
      stroke(u+.8,v-.6,x+.8,y-.6,.85,'#fffdf1');
      stroke(u,v,x,y,.46+rand()*.83,j%2?'#94988b':'#848980');
      u=x;v=y;
    }
  }
  for(let i=0;i<4;i++){
    const x=136+32*i;
    rect(x-16,2,32,35,red);rect(x-16,4,32,31,gold);rect(x-16,6,32,27,jade);
    rect(x-15,10,30,20,blue);
    for(const s of [-1,1])for(const t of [-1,1]){
      dot(x+s*11,19.5+t*7,6,mint);dot(x+s*11,19.5+t*7,4.31,wine);
      dot(x+s*11,19.5+t*7,2.69,gold);
    }
    dot(x,19.5,13,blue);lotus(x,19.5,11.96,i*.29);
  }
  rect(118,39,136,25,jade);
  for(let i=0;i<8;i++){
    const x=129+16*i;
    rect(x-7,39.5,14,23,wine);rect(x-6,40.5,12,21,green);
    dot(x,51,7.935,blue);lotus(x,51,7.21,.257*i);
  }
  rect(118,66,50,66,green);
  for(let j=0;j<5;j++){
    const v=66+j*13,w=46-4*j,x=143-w/2;
    rect(x,v,w,12.7,wine);rect(x+1,v+1,w-2,10.6,mint);
    rect(x+2,v+2,w-4,8.9,j%2?blue:red);lotus(143,v+6.5,5.67,j*.39);
  }

  // The first and last samples match as the streams descend.
  rect(170,65,83,69,'#e5eef2');
  for(let j=0;j<236;j++){
    const x=172+77.4*rand(),y=67+64*rand(),len=4+rand()*22;
    const c=['#ecfaff','#f7fdfc','#ffffff','#aac9d8','#f2f6ff'][j%5],w=.37+1.86*rand();
    stroke(x,y,x,Math.min(131,y+len),w,c);
    if(y+len>131)stroke(x,67,x,y+len-64,w,c);
  }
  rect(1,136,113,25,'#c2dfdb');
  for(let i=0;i<149;i++){
    const x=3+93*rand(),y=138+20*rand();
    stroke(x,y,x+4+12*rand(),y+.57-rand(),.53+rand(),i%2?'#e6f5f5':'#acccc9');
  }
  // Long stains on the bridge piers, plus split masonry beside the steps.
  rect(2,164,58,90,'#f4efe6');
  for(let i=0;i<162;i++){
    const u=4+51*rand(),v=166+rand()*68;
    stroke(u,v,u+.64*rand()-.32,Math.min(252,v+rand()*29),.42+rand()*1.94,
      ['#f8f1df','#cac9c3','#ded4cc','#d5c5b7','#faefdf'][i%5]);
  }
  for(const y of [181,204,244]){
    rect(3,y,56,1.4,'#b2a69a');rect(3,y+1.4,56,1,'#f8ede2');
    for(let i=0;i<8;i++){
      const x=4+53*rand();
      stroke(x,y,x+.37,y+7*rand(),.63,'#afa091');
    }
  }
  rect(63,164,51,50,'#ede8db');
  for(let i=0;i<482;i++)rect(64+rand()*47,166+rand()*44,rand()*2.6,.43+rand(),i%3?'#d5d2cb':'#fefef9');
  // The pale rail panels seen from below have a dark lobed cloud.
  // Their accents alternate with timber uprights.
  rect(117,136,136,35,wine);rect(119,138,132,31,'#edc07f');rect(121,140,128,27,'#cad7cb');
  for(const s of [-1,1]){
    dot(185+s*39,153.5,8.08,red);dot(185+s*35,153.5,8.39,ink);
    dot(185+s*23,153.5,10.212,ink);dot(185+s*10,153.5,11.17,ink);
    dot(185+s*47,153.5,4.257,gold);dot(185+s*47,153.5,2.49,red);
  }
  // Rolled sections of the steel trusses, with their riveted cover plates.
  rect(62,216,52,37,'#9a796a');rect(64,224,48,20,'#574641');
  for(let i=0;i<83;i++){
    const x=64+46*rand(),y=217+rand()*34;
    rect(x,y,1.47,rand()*2.1,['#865947','#635454','#ad876a'][i%3]);
  }
  for(let i=0;i<5;i++)for(const y of [219,248]){
    dot(68+10*i,y+.6,1.92,'#342821');dot(68+10*i,y-.26,1.81,'#c4987a');
  }
  g.textAlign='center';g.textBaseline='middle';
  function label(x,y,w,h,text,sz,bg,c){
    rect(x,y,w,h,bg);g.fillStyle=c;g.font='bold '+sz+'px "Noto Serif CJK KR",Batang,AppleMyungjo,serif';
    for(let j=0;j<text.length;j++)g.fillText(text[j],x+(j+.5)*w/text.length,y+h*.5,w/text.length-1.2);
  }
  label(117,174,136,26,'리명수폭포',22,'#e3dbc2','#842a1f');
  label(117,202,136,25,'괘궁정',21,'#d6cfbc','#652d27');
  rect(117,229,136,25,'#e2b576');
  for(let j=0;j<42;j++){
    const x=119+rand()*121,y=231+rand()*20;
    stroke(x,y,Math.min(252,x+19*rand()),y+.7-rand(),.43+rand(),j%2?'#bd884c':'#edcd89');
  }
}

// All motifs drawn in the regional cell. Read the three major tablets from right to left.
function paintPyongan(g,lamps) {
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  fill(0,0,256,256,lamps?'#000':'#453429');
  if(lamps)return;
  const ellipse=(x,y,w,h,a,c)=>{
    g.beginPath();g.ellipse(x,y,w,h,a,0,Math.PI*2);g.fillStyle=c;g.fill();
  };
  const dot=(x,y,r,c)=>ellipse(x,y,r,r,0,c);
  const line=(v,c,t=0)=>{
    g.beginPath();g.moveTo(v[0],v[1]);
    for(let j=2;j<v.length;j+=2)g.lineTo(v[j],v[j+1]);
    if(t){g.lineWidth=t;g.strokeStyle=c;g.stroke();}
    else {g.closePath();g.fillStyle=c;g.fill();}
  };
  const ink='#1a2234',cream='#f2e2c3',gold='#f1b55a',carmine='#a6442b',jade='#2d7661';
  g.textAlign='center';g.textBaseline='middle';
  const title=(x,y,w,h,str,f,b,size)=>{
    fill(x-1,y-1,w+2,h+2,'#392d2d');fill(x+1,y+1,w-2,h-2,b);
    g.font='bold '+size+'px "Noto Serif CJK KR",serif';g.fillStyle=f;
    g.fillText(str,x+w/2,y+h*.462,w-4);
  };
  title(4,4,145,36,'關一第東海',ink,'#f1ede0',28);
  title(4,45,86,31,'殿光普','#201c1c','#f4ddb3',24);
  // Seal-script lower tablet of the gate. The forked ends of the vertical
  // strokes and the square paired enclosures survive the small atlas size.
  fill(153,3,99,38,'#4a2830');fill(155,5,95,34,'#ebe9de');
  g.save();g.translate(161,10);g.lineJoin='round';g.lineCap='round';
  const stroke=v=>line(v,'#211a25',2.34);
  stroke([1,20,1,10,10,10,10,21]);stroke([5.4,0,5.4,23]);
  stroke([1,2,1,5,10,5,10,2]);
  stroke([13,1,23,1,23,8,13,8,13,4.5,25,4.5]);
  stroke([14,11,24,11,24,15,14,15,14,21,25,21]);stroke([19,9,19,14,24,18]);stroke([15,24,22,16]);
  g.translate(29,0);
  for(const x of [1.5,8.4,15.2,21.6])stroke([x,0,x,3.4]);
  stroke([1.5,3.4,21.6,3.4]);stroke([12,4,12,16]);stroke([.7,9,23.5,9]);
  stroke([3.5,6.2,20.5,6.2]);stroke([3.5,12.4,20.5,12.4]);stroke([2.4,15.7,21.3,15.7]);
  stroke([1,22.7,10.9,17.8,21.8,22.7]);stroke([1,18,6.5,18]);stroke([17,18,22,18]);
  g.translate(29,0);
  stroke([12.4,0,12.4,23]);stroke([1,4,23,4]);stroke([2.5,6,1.2,12.2,8.8,8.6,8.8,6]);
  stroke([16,6,16,8.6,23.5,12.2,22.1,6]);stroke([1.5,21,1.5,17.3,12.4,11.8,22.8,17.3,22.8,20.9]);
  g.restore();
  fill(95,44,18,68,'#eee8d8');
  g.font='bold 12px "Noto Sans CJK KR",sans-serif';g.fillStyle='#91362b';
  for(let i=0;i<4;i++)g.fillText('의주남문'[i],104,54+15.2*i);
  // Dark strokes suggest the couplets on the four columns. The text of
  // their lower halves is obscured by the railing in published views.
  fill(116,44,20,68,'#eee7d5');
  for(let i=0;i<6;i++){
    const y=48.4+i*10;
    line([120,y+1,124,y,129,y+1,125,y+4,131,y+6],ink,1.45);
    line([123,y-1,124,y+2,120,y+6],ink,1.6);
    if(i%2)line([129,y-1,129,y+4,125,y+6],ink,1.4);
    else line([120,y+3,132,y+2.4],ink,1.2);
  }
  const bloom=(x,y,r,n=6,bg=carmine)=>{
    for(let i=0;i<n;i++){
      const a=(i/n+.25)*Math.PI*2,dx=r*Math.cos(a),dy=r*Math.sin(a);
      ellipse(x+dx*.54,y+dy*.54,r*.47,r*.278,a,cream);
      ellipse(x+dx*.47,y+dy*.47,r*.395,r*.179,a,bg);
    }
    dot(x,y,r*.4,jade);dot(x,y,r*.25,gold);dot(x,y,r*.115,'#793521');
  };
  // The raised bay in the small pavilion carries two intertwined cloud scrolls.
  fill(3,80,87,64,'#6a291e');fill(6,83,81,58,'#dcaa66');
  fill(8,85,77,54,'#132e33');fill(10,87,73,50,'#562c25');
  for(const s of [-1,1]){
    g.save();g.translate(46,112);g.scale(s,s);
    for(let j=0;j<29;j++){
      const a=j*.158;
      const x=14+Math.cos(a)*(10+j*.35),y=6+Math.sin(a)*(5+j*.386);
      dot(x,y,4,'#182b2c');dot(x,y,3.21,j%3?gold:'#cc783c');dot(x,y,1.91,jade);
    }
    for(let i=0;i<6;i++){
      const x=2+i*5;
      line([x,-7,x+5,-15,x+7,-9,x+10,-14],i%2?cream:gold,1.22);
    }
    bloom(-24,-14,6.85,6);
    line([14,1,9,-6,9,0,2,-6,3,4,14,8],cream);
    line([12,1,8,-2,5,-2,4,4,12,6],jade);
    dot(6,1,1.42,ink);dot(11,2.5,1.2,carmine);g.restore();
  }
  // Frieze with blue-green central panel and two painted ends.
  fill(139,44,113,32,'#6b3026');fill(140,47,111,26,'#233f38');
  fill(145,50,101,20,'#588274');fill(147,53,97,14,'#95b1a2');
  for(const s of [-1,1]){
    g.save();g.translate(s>0?139:252,60);g.scale(s,1);
    for(const [n,c] of [[34,'#5f3d30'],[31,'#e3984f'],[28,'#21486a'],[25,'#ddbf83'],[21,'#933729']]){
      line([0,-13,n-6,-13,n,-7,n-4,-1,n,8,n-6,13,0,13],c);
    }
    bloom(10.4,0,9.1,8,'#337978');dot(21.3,0,2.6,'#c56441');g.restore();
  }
  fill(139,79,113,26,'#6a2828');
  for(let j=0;j<8;j++){
    const x=147+j*13.86;
    dot(x,87,6.08,'#1f4548');dot(x,87,4.7,'#b18143');dot(x,87,3.3,'#923427');
    dot(x,87,1.7,'#e0c076');dot(x,99,4.38,jade);dot(x,99,2.6,'#a8c0a1');
    dot(x,99,1.19,'#ecab5c');
  }
  fill(139,108,113,25,'#6c6968');
  for(let j=0;j<8;j++){
    const x=140+13.89*j;
    fill(x,109,4.1,23,'#3d3e42');fill(x+3.76,109,4.42,23,'#9c958c');
    fill(x+8,109,2.1,23,'#827d74');fill(x+11,109,2.5,23,'#4d5150');
  }
  fill(94,115,42,29,'#512b20');bloom(115,129.8,13,8,'#327867');
  fill(139,136,113,23,'#302b2c');
  for(let i=0;i<8;i++){
    const x=140+i*13.87;
    line([x,139,x+12,139,x+12,151,x+4,151,x+4,144,x+8,144,x+8,148],jade,2.8);
    line([x+1,139,x+1,156,x+13,156],cream,1.42);
  }
  // Alternate leaves of the flower lattice, two green stalks with
  // six-petal rosettes framing a narrow, ochre dragon on the central pair.
  for(const x of [4,50]){
    fill(x-1,148,44,104,'#7d2b1f');fill(x+2,151,38,98,'#132f29');
    for(let i=0;i<9;i++){
      const y=156+10.7*i;
      line([x+3,y,x+36,y+4],jade,2.1);
      line([x+3,y+4,x+36,y],'#487952',1.7);
    }
    for(let i=0;i<2;i++){
      const k=x+10.5+21*i;
      for(let j=0;j<6;j++){
        let u=k+2*Math.sin(2*j),v=159.3+16.1*j;
        line([k+1,v-7,k-1,v,k+2,v+7],'#9a9b54',1.4);
        ellipse(u+2.6,v+6,4,1.7,2.32,j%2?'#6cab70':'#599360');
        if(j%2===i||x===4)bloom(u,v,5.25,6,j%2?'#d05d44':'#a63924');
      }
    }
    if(x===50){
      for(let j=0;j<58;j++){
        const u=x+20+Math.sin(j*.283)*6,v=237-j*1.17;
        dot(u,v,3.4,'#78412e');dot(u,v,2.58,j%3?gold:'#d18134');
      }
      line([x+15,176,x+8,162,x+18,167,x+22,158,x+25,169,x+32,164,x+26,176],gold);
      dot(x+16,171,2.2,ink);dot(x+24,170,1.8,ink);dot(x+22,175,2.6,carmine);
    }
    fill(x+19,151,3,98,x===4?'#5a2c1c':'#83452755');
    fill(x+2,245,38,3,jade);
  }
  // Two stone courses. The sides of the ramp are less regular than the
  // dressed blocks on either side of the arch.
  let seed=6341;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(const [v,h,rough] of [[164,40,false],[209,42,true]]){
    fill(96,v-1,156,h+2,rough?'#64584e':'#796e60');
    g.save();g.beginPath();g.rect(97,v,154,h);g.clip();
    for(let j=0;j<4;j++){
      const y=v+j*h*.25;
      for(let x=95-rnd()*22;x<251;){
        const w=(rough?6:13)+rnd()*18,a=(rough?1.8:.4)+rnd()*(rough?2.5:1.4);
        const b=y+h*.25-.42,c=(rough?154:179)+Math.floor(rnd()*58),t=Math.floor(rnd()*21);
        line([x,y+a,x+a,y+.5,x+w-2,y+.65,x+w-.48,b-a,x+w-a,b,x+1.2,b],
          'rgb('+c+','+(c-9-t*.38)+','+(c-18-t)+')');
        line([x+.53,y+a,x+a,y+1,x+w-2,y+.85],'#f9e8d68c',.77);x+=w;
      }
    }
    g.restore();
  }
}
