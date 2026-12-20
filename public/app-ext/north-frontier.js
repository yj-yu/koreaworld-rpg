// Hand-drawn masonry, weathered metal, timber and a wetland field guide.
// All cells are authored at 256 px. The posts are disused and stay unlit.
export function paintHeritage(g,cell,lamps) {
  if (cell<5 || cell>15) return false;
  if (lamps) return true;
  let n=19331+cell;
  const rand=()=>((n=Math.imul(n,1664525)+1013904223)>>>0)/4294967296;
  const pick=a=>a[Math.floor(rand()*a.length)];
  const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const poly=(color,p)=>{
    g.fillStyle=color;g.beginPath();g.moveTo(p[0],p[1]);
    for(let j=2;j<p.length;j+=2)g.lineTo(p[j],p[j+1]);
    g.closePath();g.fill();
  };
  function patch(x,y,w,h,c) {
    const a=[];
    for(let k=0;k<13;k++){
      const s=2*Math.PI*k/13,r=.51+rand()*.65;
      a.push(x+Math.cos(s)*w*r,y+Math.sin(s)*h*r);
    }
    poly(c,a);
  }
  const dust=()=> {
    for(let i=0;i<3300;i++){
      const b=rand()*1.9+.35;
      rect(rand()*256,rand()*256,b,b*.81,pick(['#fff3d136','#4e422846','#452e142c']));
    }
  };
  if(cell===5) {
    // Irregular fieldstone under limewash. The plinth holds damp,
    // the pale mortar softens towards the overhanging floor slab.
    rect(0,0,256,256,'#8d9089');
    for(let row=0;row<20;row++){
      const y=row*13;
      for(let x=-rand()*15;x<256;) {
        const w=10+rand()*16, t=y+rand(), b=y+12.45;
        poly(pick(['#c6c6bb','#b6b9b0','#a6a89d','#c7c8c0','#cccbc6','#acafa9']),
          [x+.6,t+3,x+3,t,x+w*.64,t+.5,x+w-2,t,x+w-.4,t+5,x+w-2,b-1,x+w*.48,b,x+2,b-.3,x-.6,b-5]);
        poly('#fdfcf381',[x+.6,t+3,x+3,t,x+w*.76,t+.4,x+5,t+2.1,x+1.9,t+6]);
        poly('#5c584c70',[x+3,b-2,x+w*.59,b-1,x+w-1,b-5,x+w-2,b,x+3,b+.2]);
        x+=w;
      }
    }
    for(let i=0;i<124;i++) {
      patch(rand()*256,255-26*rand()**3,3+rand()*16,6+rand()*12,pick(['#61633c37','#6253333a','#6e715842']));
      patch(rand()*256,rand()*225,1+rand()*7,2+rand()*6,'#efede629');
    }
    for(let i=0;i<36;i++)rect(rand()*256,0,1+rand()*6,2+rand()**2*67,'#4841381c');
  } else if(cell===6){
    // A paper field plate for the abandoned post. Draw both birds
    // on the same waterline, with their two flight profiles above.
    const ink='#303a3b', chalk='#fffbea';
    rect(0,0,256,256,'#e9dfc5');
    rect(9,10,238,235,'#8e8060');
    rect(10,11,236,233,'#eee7d1');
    rect(14,15,228,224,'#a2bcba');
    const sky=g.createLinearGradient(0,15,0,166);
    sky.addColorStop(0,'#a2bcba');sky.addColorStop(1,'#f2ebd0');
    rect(14,15,228,151,sky);
    rect(14,166,228,73,'#7e9d96');
    for(let i=0;i<183;i++)rect(15+rand()*200,166+rand()*71,2+rand()*24,rand()*2,pick(['#355c644b','#fff7bf74','#72919375']));
    poly('#758f89',[14,141,38,132,73,145,97,125,125,133,155,114,191,131,221,126,242,136,242,162,14,162]);
    poly('#525f4f',[14,139,41,151,92,156,143,145,194,148,242,134,242,169,14,169]);
    for(let i=0;i<96;i++){
      const x=16+222*rand(),y=164+rand()*5;
      poly(pick(['#87905b','#b8a462','#716638']),[x,y,x-2,y-22*rand(),x+1,y]);
    }
    for(const x of [69,180]){
      for(let i=0;i<21;i++)rect(x-31+49*rand(),197+29*rand(),6+16*rand(),1.53,pick(['#273f445c','#fff1c677']));
    }
    const oval=(x,y,a,b,t,c)=>{
      g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,t,0,2*Math.PI);g.fill();
    };
    const arc=(x,y,u,v,r,s,w,c)=>{
      g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(x,y);
      g.quadraticCurveTo(u,v,r,s);g.stroke();
    };
    g.lineCap='round';
    // Long, straight black legs and a white stripe behind the neck.
    for(const x of [63,77]){
      const f=x===63?59:81;
      arc(x,137,x-4,167,f,201,2.3,ink);
      oval(x-3,170,2.1,2.8,0,ink);
    }
    oval(67,129,33,20,-.12,'#dfdfca');
    oval(69,124,34,18,-.14,chalk);
    arc(91,124,71,95,86,80,12,chalk);
    arc(94,122,77,96,88,80,9,ink);
    oval(90,79,9,6,-.12,ink);
    oval(89,74,6.1,2.5,-.15,'#b32f21');
    poly('#a67b41',[97,77,122,84,97,82]);
    oval(94,78,1.3,1.3,0,'#fdcf86');
    poly(ink,[57,118,43,120,34,127,29,143,33,141,30,152,36,147,37,155,44,143,46,146,58,131]);
    oval(64,123,22,11,-.47,'#e5e3cf');
    for(let i=0;i<4;i++)oval(56+6*i,123+i*2,15,4,-.61,chalk);
    // A heron folds its neck. The pale face carries a dark crest and
    // the narrow breast streaks stop where the grey wing begins.
    for(const x of [174,188])arc(x,155,x+3,179,x-4,203,2.2,'#856335');
    oval(183,148,31,16,.27,'#eee9d8');
    poly('#303e46',[170,144,199,144,220,165,208,162,208,166,184,159]);
    oval(189,147,26,11,.38,'#75848c');
    for(let i=0;i<5;i++)oval(183+5*i,147+i*.4,10,3,.66,'#adbbbf');
    oval(171,145,6,10,.5,'#344351');
    arc(164,151,148,145,164,134,12,chalk);
    arc(164,134,182,114,157,116,9,chalk);
    oval(157,115,11,5,-.08,chalk);
    poly(ink,[151,114,160,110,168,111,184,120,167,115,158,113]);
    arc(165,112,177,116,182,122,1.4,ink);
    poly('#c7832e',[150,114,126,122,150,119]);
    oval(154,115,1.5,1.5,0,'#dea641');
    oval(154,115,.8,.8,0,ink);
    for(let i=0;i<3;i++)oval(155+3*i,143+i*4,.85,4,-.18,ink);
    // The crane extends the neck. The shorter profile has a tucked
    // neck and broader grey primaries. Both trail the feet behind.
    arc(41,53,69,48,98,50,2.1,ink);
    oval(68,52,16,4.5,-.1,chalk);
    poly(ink,[62,51,41,35,53,35,72,48,60,59,48,62]);
    poly(chalk,[63,50,51,36,51,31,53,33,54,30,70,37,75,49,70,52,60,64,47,68,54,59]);
    oval(98,49,3,2,0,ink);
    poly('#a67645',[100,48,109,51,100,50]);
    arc(170,56,186,55,209,60,2,ink);
    oval(179,54,15,5,.04,'#697783');
    oval(164,56,6,4,.17,chalk);
    poly('#ac7534',[162,55,146,57,161,58]);
    poly('#3d464b',[172,51,188,34,201,33,191,51,181,55,193,71,183,69,169,57]);
    poly('#78888b',[170,52,183,34,192,32,181,52,189,66,175,62]);
    for(const i of [16,240])for(const j of [17,237]){
      oval(i,j,3.45,3.45,0,'#78553c');
      oval(i-1,j-1,1.4,1.4,0,'#d1be85');
    }
  } else if(cell===7) {
    rect(0,0,256,256,'#59574b');
    for(let i=0;i<15;i++) {
      const y=i*18;
      for(let x=-rand()*30;x<256;) {
        const w=16+rand()*19,t=y+rand()*2;
        poly(pick(['#c3bda9','#ada898','#b4ab94','#939185','#a7a592','#c3c1af']),
          [x+4,t,x+w-6,t+.3,x+w-1,t+3,x+w-1,y+12,x+w-4,y+16,x+3,y+16,x,y+12,x+1,y+4]);
        poly('#e6dec8a4',[x+1,t+5,x+4,t,x+w-6,t+.3,x+5,t+1.8]);
        for(let l=0;l<4;l++)patch(x+4+rand()*(w-9),t+4+rand()*8,rand()*4,rand()*2,'#43372227');
        x+=w;
      }
    }
  } else if(cell===8 || cell===9) {
    // Casting marks, whitewash, irregular chips, runoff at the top edge.
    rect(0,0,256,256,cell===8?'#d2ceb8':'#737b5b');
    if(cell===9){
      for(let i=0;i<81;i++) {
        const x=rand()*256,y=rand()*256,c=pick(['#ada77f','#425449','#556248','#777c60','#858157']);
        for(let j=0;j<6;j++)rect(x+(rand()-.5)*51,y+(rand()-.5)*27,12+rand()*25,7+rand()*18,c);
      }
    }
    for(let i=0;i<4;i++) {
      const y=i*64;
      rect(0,y,256,1.5,'#443d2c64');rect(0,y+1.5,256,.7,'#fffaeb84');
      for(let j=0;j<8;j++){
        const x=j*32+15;
        rect(x,y+14,2.3,2.2,'#47473874');
        rect(x,y+16,2.3,3+rand()*19,'#7258372b');
      }
    }
    for(let j=0;j<98;j++){
      const x=rand()*256,v=rand()**3;
      patch(x,250-v*31,2+rand()*20,rand()*15,pick(['#514a3633','#423b2933','#4d502e42']));
      patch(x,rand()*15,1+rand()*5,rand()*25,'#54432635');
    }
    for(let k=0;k<3;k++) {
      let x=55+rand()*160,y=10+rand()*130;
      for(let j=0;j<26;j++) {
        const u=x+rand()*8-4,v=y+rand()*5;
        poly('#5c503985',[x,y,x+1.3,y,u+.5,v,u-.3,v]);x=u;y=v;
      }
    }
  } else if(cell===10) {
    // Faded glass. Narrow reflected hills sit above a dark lower sash.
    rect(0,0,256,256,'#61777a');
    for(let i=0;i<256;i++) {
      const y=102+19*Math.cos(i/45)+Math.sin(i/13)*8+8*rand();
      rect(i,y,1,256-y,'#384d4e');
      rect(i,y+5+rand()*85,1,160,'#26343664');
    }
    poly('#cee5e529',[18,255,96,0,131,0,63,255]);
    for(let i=0;i<45;i++)rect(rand()*256,0,rand()*6,rand()*237,'#131e261c');
    rect(0,0,256,13,'#15212475');
  } else if(cell===11) {
    rect(0,0,256,256,'#c1c2ad');
    for(let i=0;i<256;i+=8) {
      rect(i,0,3,256,'#787e76');rect(i+3,0,2,256,'#eeecda');
      for(const y of [7,82,168,246]){
        if(!(i%32))rect(i+1,y,2,2,'#4c453d');
      }
    }
    for(let i=0;i<42;i++){
      const x=rand()*256,y=rand()**4*256;
      patch(x,y,2+rand()*6,rand()*7,'#7a462467');
      rect(x,y,1+rand()*2,6+rand()*45,'#94492344');
    }
  } else if(cell===12) {
    rect(0,0,256,256,'#a39578');
    for(let i=0;i<250;i++) patch(rand()*256,rand()*256,rand()*21,rand()*15,
      pick(['#6056352d','#d3bf8e34','#73523223','#ede3b729']));
    for(let i=0;i<720;i++) patch(rand()*256,rand()*256,1+rand()*3,1+rand()*2,
      pick(['#635a48','#918573','#adb09a','#baa888','#706045']));
  } else if(cell===13) {
    rect(0,0,256,256,'#264674');
    rect(0,40,256,176,'#ecead9');rect(0,48,256,160,'#b42932');
    g.fillStyle='#edeada';g.beginPath();g.ellipse(86,128,36,71,0,0,2*Math.PI);g.fill();
    const star=[];
    for(let i=0;i<10;i++){
      const r=i%2?13:35;
      star.push(86+r*Math.sin(i*Math.PI/5),128-2*r*Math.cos(i*Math.PI/5));
    }
    poly('#b42932',star);
    return true;
  } else if(cell===15) {
    // Mineral flecks over oblique clefts. A damp fringe sits at the foot.
    rect(0,0,256,256,'#d2cfc3');
    for(let i=0;i<170;i++) {
      const x=rand()*256,y=rand()*256;
      patch(x,y,4+rand()*36,rand()*18,pick(['#31353811','#4a4c4244','#fff1cc24','#736c5c33']));
    }
    for(let i=0;i<31;i++) {
      const x=rand()*256,y=rand()*256,w=rand()*60;
      poly('#4a493f49',[x-w,y+14,x-3,y+1,x+7,y,x+w*.62,y-15,x+9,y+2,x,y+4]);
    }
    for(let i=0;i<180;i++) {
      const x=rand()*256,y=255-rand()**2*69;
      patch(x,y,2+rand()*11,2+rand()*7,pick(['#71653d61','#6f773b72','#433f2f37']));
    }
  } else {
    rect(0,0,256,256,'#99775a');
    for(let i=0;i<8;i++){
      const x=i*32;
      rect(x,0,30,256,pick(['#9b7658','#8b7158','#74614d','#79634e']));
      for(let j=0;j<14;j++)rect(x+rand()*29,rand()*230,rand()*2,25+rand()*104,'#51351c47');
      rect(x,0,1,256,'#dbc19b');rect(x+30,0,2,256,'#352d20');
    }
  }
  dust();
  return true;
}

// Only this finish has the post's cloth and reed ranges.
export { postWind } from '../dmz/wind.js';
