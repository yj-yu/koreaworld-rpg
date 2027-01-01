import {source} from './north-kimchaek-kit.js';

export const poster=[5,170,101,45],english=[5,221,101,9],edge=[5,235,101,14];
export const bloom=[7,152,23,12],grass=[42,152,53,12],bough=[132,153,58,12];
export const led=[119,207,0,0],off=[119,242,0,0];
export const title=[4,5,229,53],band=[4,69,229,31];
export const signs=i=>[5+i%2*115,110+Math.floor(i/2)*21,107,16];
export const white=[119,223,0,0],lamp=[119,181,0,0],lit=[119,194,0,0];
export const panes=[246,5,126,155],slats=[383,5,124,155];
export const gate=[132,172,100,78],slab=[246,171,126,80],asphalt=[382,171,126,80];
function page(size){
  const a=document.createElement('canvas');
  a.width=size;a.height=size/2;
  const g=a.getContext('2d');g.scale(size/512,size/512);
  const rect=(c,...p)=>{g.fillStyle=c;g.fillRect(...p);};
  function word(c,t,x,y,w,n){
    g.fillStyle=c;g.font='bold '+n+'px sans-serif';g.textBaseline='middle';g.textAlign='center';
    g.fillText(t,x,y,w);
  }
  return {a,g,word,rect};
}
function finish(T,a){
  const map=new T.CanvasTexture(a);map.colorSpace=T.SRGBColorSpace;
  return map;
}
function lettering({g,rect,word},dark=false){
  if(!dark)g.clearRect(0,0,238,63);
  for(const [j,t]of [...'명사십리역'].entries()){
    const x=26+j*46;
    word(dark?'#f1c57f':'#764521',t,x+1.7,32,44,43);
    word(dark?'#ffdb89':'#ffda82',t,x,29.5,44,43);
  }
  if(!dark)rect('#234b91',0,64,237,40);
  word(dark?'#aaa692':'#fff7df','명 사 십 리 역',119,84,207,24);
  for(const [i,t]of ['나가는 곳','들어가는 곳','려객대합실','매표소'].entries()){
    const [x,y,w,h]=signs(i);
    if(!dark)rect('#225298',x-3,y-2,w+6,h+4);
    word(dark?'#88917e':'#fcf9de',t,x+w*.5,y+h*.52,w-4,14);
  }
}
function windows({g,rect}){
  const tone=g.createLinearGradient(240,166,254,1);
  for(const [t,c] of [[0,'#38494e'],[.16,'#537478'],[.29,'#8fb1b9'],
    [.45,'#7d9da4'],[.88,'#b2c4c8'],[1,'#5e8395']])tone.addColorStop(t,c);
  rect(tone,242,1,134,164);
  g.fillStyle='#2844517a';g.beginPath();g.moveTo(242,165);
  for(let i=0;i<34;i++)g.lineTo(242+i*4,127+4.5*Math.sin(i*.416)+2*Math.sin(i*.78));
  g.lineTo(376,165);g.fill();
  for(let j=0;j<11;j++){
    rect('#082b385b',243,5.1+j*15.45,132,1.2);
    rect('#d2e4f324',243,6.3+j*15.45,132,.7);
  }
  for(let i=0;i<7;i++)rect('#243e4791',246+i*21,3,1.1,158);
  rect('#17363a',128,168,109,87);
  const low=g.createLinearGradient(128,238,131,169);
  low.addColorStop(0,'#344641');low.addColorStop(.67,'#61838b');low.addColorStop(1,'#84a2aa');
  for(let i=0;i<4;i++){
    rect(low,133+i*25,173,23.5,61.5);
    rect('#98c9d13a',135+i*25,176,20,52);
    rect('#d3c88872',137+i*25,186,17,1.6);
  }
  rect('#1c3639',132,217,100,2);
}
export function* finishings(T){
  const pg=page(512),{rect,g}=pg,rand=source(487224);
  rect('#fff',0,0,512,256);
  lettering(pg);yield;
  // Petals and fringes share the small gutter below the door signs.
  g.clearRect(1,149,231,18);
  for(let i=0;i<3;i++){
    const x=11+i*7.23,y=i===1?156.142:158.413;
    for(let j=0;j<7;j++){
      const a=j*.898;
      g.fillStyle=j%3?'#fffbe7':'#f0efde';
      g.beginPath();g.arc(x+Math.cos(a)*2.79,y+Math.sin(a)*2.78,1.782,0,Math.PI*2);g.fill();
    }
    g.fillStyle='#ab5224';g.beginPath();g.arc(x,y,1.881,0,Math.PI*2);g.fill();
  }
  rect('#aba575',41,160,55,4);
  for(let i=0;i<65;i++){
    const x=42+rand()*52,y=153+rand()*7;
    rect(i%3?'#edebc0':'#cdcfac',x,y,.936+rand(),164-y);
  }
  rect('#bfc5a2',132,157,58,8);
  for(let i=0;i<56;i++){
    const x=132+rand()*56,y=154+rand()*7;
    g.fillStyle=i%4?'#f4ffed':'#d6dcc1';
    g.beginPath();g.arc(x,y,1.362+rand()*1.626,0,Math.PI*2);g.fill();
  }
  yield;
  windows(pg);yield;
  rect('#96a5ab',379,0,133,164);
  for(let j=0;j<10;j++){
    rect(j%3?'#fbfcfe':'#edf0f1',379,6+j*15.5,133,14.55);
    for(let i=0;i<4;i++)rect('#838e904e',383+i*31,6+j*15.5,1,14.55);
  }
  for(let j=0;j<12;j++){
    for(let i=0;i<172;i++){
      const a=rand()*126,b=rand()*80;
      rect(i%3?'#5152512b':'#42362c18',382+a,171+b,1.3,.8);
      rect(i%4?'#63675610':'#615f6b24',246+a,171+b,1.8,.77);
    }
    yield;
  }
  for(let i=0;i<8;i++)rect('#443c4153',246+i*18,171,.78,80);
  for(let j=0;j<6;j++)rect('#3d332c42',246,171+j*16,126,.88);
  // Coastal panorama for the overhead panel.
  const sky=g.createLinearGradient(0,168,0,216);
  sky.addColorStop(0,'#16274a');sky.addColorStop(.394,'#c26756');
  sky.addColorStop(.614,'#edbf6d');sky.addColorStop(1,'#36657e');
  rect(sky,1,166,111,53);
  g.fillStyle='#ffe792';g.beginPath();g.arc(68,193,4.34,0,Math.PI*2);g.fill();
  for(let j=0;j<101;j++){
    const h=3.724+Math.sin(j*.134)*2;
    rect('#434253',5+j,197-h+Math.min(j*.098,3),1.2,h);
    rect('#ede6c68f',64+rand()*8,199+rand()*14,rand()*4,.71);
  }
  rect('#523625',2,219,109,13);pg.word('#fff3b2','MYONGSASIMNI STATION',55,226,99,7.5);
  rect('#ffe8ad',2,233,108,21);
  for(let j=0;j<20;j++)rect('#6e5b3a71',6+j*5.03,236,2.6,12);
  // Texture gutters at the clock and the solid samples.
  rect('#fff',113,168,12,82);
  rect('#97ffc3',113,201,12,13);rect('#15272a',113,234,12,19);
  return finish(T,pg.a);
}
export function glow(T){
  const pg=page(128),{rect}=pg;
  rect('#000',0,0,512,256);lettering(pg,true);
  rect('#fff',113,175,13,12);rect('#bfdeed',113,189,13,11);
  rect('#55ffa6',113,201,12,13);
  rect('#553428',6,173,98,38);
  for(let i=0;i<4;i++)rect('#675946',134+i*25,176,20,53);
  for(let j=0;j<4;j++){
    for(let i=0;i<6;i++)rect((i+j)%5?'#493b2a':'#1f2520',248+i*21,96+j*15,16,10);
  }
  return finish(T,pg.a);
}
