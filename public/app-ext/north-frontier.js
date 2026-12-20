// Four hand drawn outdoor finishes, oxidised sheet metal and field stone.
// All cells are authored at 256 px. The posts are disused and stay unlit.
export function paintHeritage(g,cell,lamps) {
  if (cell<7 || cell>15) return false;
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
  if(cell===7) {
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
