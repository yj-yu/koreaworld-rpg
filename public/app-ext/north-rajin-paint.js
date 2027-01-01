// Enamel lettering, fanlights, mirror silver and goods for Rajin.
// A second small map lights the tubes and their reflections at dusk.
export const plume=[427,235,80,48];
export const paper=[497,60,0,0],shop=[5,4,182,46],salon=[199,4,181,46];
export const scale=[397,4,61,59],bulb=[479,14,7,7],lamp=[480,40,7,7];
export const glass=[4,65,165,57],tile=[179,65,94,73],silver=[287,67,129,96];
export const curtain=[428,71,79,93],bottle=[5,135,158,64];
export const scene=[5,210,178,71],apples=[192,152,84,49];
export const glassware=[193,211,132,68],cloth=[334,175,82,107],step=[428,175,78,51];

export function* paint(T){
  const card=document.createElement('canvas');
  card.width=512;card.height=288;
  const g=card.getContext('2d');
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function shade(x,y,w,h,...colors){
    const grad=g.createLinearGradient(x,y,x,y+h);
    colors.forEach((c,i)=>grad.addColorStop(i/(colors.length-1),c));
    rect(grad,x,y,w,h);
  }
  function oval(c,x,y,r,t=r){
    g.beginPath();g.ellipse(x,y,r,t,0,0,Math.PI*2);g.fillStyle=c;g.fill();
  }
  function path(c,p){
    g.beginPath();g.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
    g.fillStyle=c;g.fill();
  }
  rect('#ffffff',0,0,512,288);
  for(const [x,s]of [[1,'직매점'],[195,'리발소']]){
    shade(x,0,191,54,'#34b9bf','#7ce0d5','#44c4be');
    rect('#c6f3df',x+3,2,185,2);
    rect('#117b7e',x+2,49,187,3);
    g.font='900 38px "Noto Sans CJK KR", sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    for(let i=0;i<3;i++){
      const u=x+37+58*i;
      for(const [d,c] of [[2,'#32878b'],[1,'#edf2c8'],[0,'#142e53']]){
        g.fillStyle=c;g.fillText(s[i],u+d,26+d,42);
      }
    }
  }
  // The upright dial has a thin red needle, a black hub and brass rim.
  oval('#213d42',427,33,30);oval('#d3ab67',427,33,28);oval('#fffae4',427,33,26);
  for(let j=-20;j<=20;j++){
    const a=j*.122,r=j%5===0?20:22;
    oval('#28343a',427+Math.sin(a)*r,33-Math.cos(a)*r,j%5===0?1.44:.61);
  }
  path('#c23f31',[425,35,440,16,429,35]);oval('#392a29',427,33,2.9);
  rect('#fff3cb',472,7,22,20);rect('#f6f4e1',473,34,21,20);
  yield;

  // Sky over the glazing and the darker reflected tree line.
  shade(0,62,172,64,'#628798','#aac6c7','#69828a','#39515a');
  for(let i=0;i<105;i++){
    const h=4+(16+11*Math.sin(i*.11))*Math.abs(Math.sin(i*12.49));
    rect('#45605c',i*1.66,123-h,1.9,h);
    if(i%4===3)rect('#344e55',i*1.66,117-h,.91,h);
  }
  for(let i=0;i<3;i++){
    const x=i*51+6;
    path('#fff3',[x,121,x+34,65,x+48,65,x+14,121]);
  }
  rect('#abb6ae',175,61,102,81);
  for(let j=0;j<5;j++)for(let i=0;i<6;i++){
    const x=178+i*16,y=64+j*15;
    const colour=i===0||i===5?'#8caaa6':(i+j)%2?'#e5e1d2':'#d9d4c5';
    rect(colour,x,y,15,14.2);
    rect('#fff5',x,y,14.8,.65);
  }
  shade(283,64,137,103,'#7c9899','#b6d5cb','#eee8c9','#799687');
  rect('#dfebd9',291,81,114,39);
  for(let i=0;i<3;i++){
    const x=293+i*37;
    rect('#a4bcc0',x,84,34,34);rect('#728e93',x,84,33,6);
    rect('#e7e4c6',x+16,87,1.6,31);
    rect('#f6f4d3',x+9,73,27,2);
  }
  for(const x of [311,357,390]){
    oval('#55635d',x,135,14.2,9);
    rect('#4c5c59',x-15,134,30,15);rect('#619087',x-11,149,22,4);
    rect('#d4dad4',x-15,134,1.4,13);
  }
  path('#ffffff38',[289,156,377,68,393,68,305,156]);
  path('#ffffff29',[327,163,413,75,413,111,361,163]);
  for(let i=0;i<83;i++){
    const v=Math.round(136+38*Math.sin(i*.74)+14*Math.cos(i*.31));
    rect('rgb('+v+','+(v+45)+','+(v+25)+')',426+i,68,1,98);
  }
  yield;
  // Amber and clear bottles, paper packets and two rows of tins.
  const colors=['#4e836b','#a64033','#9c7335','#226883','#b9702f'];
  rect('#4b4237',1,131,167,72);
  for(let j=0;j<2;j++)for(let i=0;i<16;i++){
    const x=5+i*10,y=135+j*32,c=colors[(i*3+j)%5];
    rect(c,x+1,y+7,8,23);rect(c,x+3,y+2,4,6);
    rect('#d7be76',x+2.7,y+1,5,2);
    rect('#f1dfb4',x+1,y+14,8,8);rect(c,x+2,y+17,6,2);
    rect('#ffffff68',x+2,y+5,1,21);
    rect('#b28248',x,y+29,11,3);
  }
  // A small painted orchard in the window.
  shade(1,206,185,78,'#2e8cc3','#b8e3d1','#ede2a2');
  for(let i=0;i<2;i++){
    const p=[0,282];
    for(let j=0;j<31;j++)
      p.push(j*6.1,240+i*12+7*Math.cos(j*.36+i*2)-12*Math.sin(j*.72+i));
    path(i?'#539575':'#659c98',[...p,182,282]);
  }
  path('#e8c359',[1,264,81,249,51,268,184,246,184,284,1,284]);
  for(let i=0;i<9;i++){
    const x=12+19*i,y=250+11*Math.sin(3*i+1);
    rect('#6a4833',x,y,3,18);oval('#236755',x,y-1,16,11);
    oval('#539042',x+5,y-3,10,9);
    for(let j=0;j<6;j++)oval('#df4c2a',x+10*Math.sin(j*3.4),y+6*Math.cos(j*2.48),1.9);
  }
  rect('#64351c',189,149,91,56);
  for(let j=0;j<5;j++)for(let i=0;i<7;i++){
    const x=197+i*11.8+j%2*3.7,y=155+j*10.8;
    oval((i+2*j)%3?'#b03721':'#d75725',x,y,6.4,5.9);
    oval('#fad27c',x-1,y-2,1.7,1.2);oval('#778a3c',x+2,y-4,2,1);
  }
  yield;
  rect('#695046',189,208,141,76);
  for(let j=0;j<3;j++)for(let i=0;i<8;i++){
    const x=192+i*17,y=211+j*23,c=colors[(Math.floor(i/4)+j)%5];
    rect('#eadaaa',x,y,15,20);rect(c,x,y+2,15,7);
    oval(c,x+7,y+13,4,3);rect('#c69863',x-1,y+20,18,2);
    rect('#feffee8c',x+1,y+1,2,17);
  }
  rect('#f7eece',331,172,88,113);
  for(let i=-2;i<40;i++){
    const x=i*2.3+336;
    rect(i%3?'#4c8885':'#31545e',x,173,1,111);
  }
  rect('#85a39a',425,172,84,58);
  for(let i=0;i<7;i++)for(let j=0;j<4;j++){
    const x=426+12*i,y=175+13.5*j;
    rect((i+j)%2?'#bebcb1':'#cbc7b8',x,y,11.5,12.91);
    rect('#efefdc',x,y,10.9,.82);
  }
  // Fine hanging sprays share a transparent strip of the shop atlas.
  // Vary the length, split and droop of the little branchlets.
  yield;
  g.clearRect?.(423,232,89,56);
  for(let j=0;j<13;j++){
    const x=429+6.13*j,t=.851*j;
    const h=29+9*Math.sin(2.394*j)+4*Math.cos(t);
    const dx=3.491*Math.cos(t)+.274*(j-6);
    const bx=x-dx,top=234+4*Math.abs(Math.sin(t*4.12));
    const tip=x+dx*.197;
    path('#a4a79a',[bx-1.6,top,bx+1.9,top,tip+.39,top+h,tip-.34,top+h]);
    for(let i=0;i<11;i++){
      const s=i%2?1:-1,r=(i+.37)/10;
      const u=bx*(1-r)+tip*r,v=top+h*r;
      const w=s*(3.1+1.55*Math.sin(t+1.221*i)),d=5.1+2.32*Math.cos(j*.472+i);
      path(i%3?'#e7efd3':'#fdfff5',[u-s*.88,v,u+w,v+d*.31,u+w*.92,v+d,u,v+d*.43]);
    }
  }
  const map=new T.CanvasTexture(card);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

export function lamps(T){
  const data=new Uint8Array(64*36*4);
  const patch=(x,y,w,h,r,g,b)=>{
    for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)
      data.set([r,g,b,255],4*((35-j)*64+i));
  };
  patch(59,1,3,3,248,202,117);
  patch(59,4,3,3,215,246,237);
  patch(36,9,16,6,28,46,41);
  patch(1,8,20,7,17,31,38);
  const map=new T.DataTexture(data,64,36);
  map.needsUpdate=true;
  return map;
}
