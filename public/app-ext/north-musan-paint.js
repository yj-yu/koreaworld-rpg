// All lettering, print and surface wear on a single local canvas.
export const blank=[450,104,0,0],title=[5,5,295,54],paving=[5,129,193,87];
export const roll=[5,68,68,50],mat=[80,68,68,50],boards=[155,68,68,50];
export const harvest=[230,68,68,50],dial=[214,136,70,70];
export const packet=[306,133,197,39],stack=[306,181,197,34];
export const tag=i=>[313+(i%2)*98,4+Math.floor(i/2)*30,87,23];
export const sections=['옷감','신발','일용품','수산물','식료품','남새','알곡'];
const {cos,sin,PI}=Math,tau=PI*2;
export function random(seed){
  return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)>>>8)/16777216;
}

// Raised blue lettering on the cream lintel. The four square panels
// read 무산시장 even if the device has no local Korean font.
function letters(g){
  for(const [dx,dy,color] of [[2,2,'#abb6ad'],[0,0,'#164961']]){
    let x=25;
    const p=(u,v)=>[x+u+dx,10+v+dy];
    g.strokeStyle=color;
    g.lineWidth=5.54;g.lineCap='square';g.lineJoin='miter';
    function line(a,b,c,d){
      g.beginPath();g.moveTo(...p(a,b));g.lineTo(...p(c,d));g.stroke();
    }
    for(const h of [4,19])line(7,h,34,h);
    for(const u of [7,34])line(u,4,u,19);
    line(3,27,38,27);line(20,27,20,41);
    x+=71;
    line(14,4,14,8);line(14,8,4,24);line(14,11,24,22);
    line(33,3,33,30);line(33,14,40,14);
    line(8,31,8,41);line(8,41,35,41);
    x+=71;
    line(15,6,15,15);line(15,15,4,35);line(15,17,26,33);
    line(36,3,36,41);
    x+=71;
    line(4,5,24,5);line(15,6,5,22);line(13,11,23,20);
    line(33,3,33,21);line(33,11,40,11);
    g.beginPath();g.ellipse(...p(22,33.5),12,7.4,0,0,tau);g.stroke();
  }
  g.lineCap='butt';
}

export function* paint(T){
  const page=document.createElement('canvas');
  page.width=512;page.height=224;
  const g=page.getContext('2d'),rnd=random(1112243829);
  function rect(col,x,y,w,h){g.fillStyle=col;g.fillRect(x,y,w,h);}
  function dot(col,x,y,w,h=w){
    g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fill();
  }
  function line(col,x,y,a,b,w){
    g.strokeStyle=col;g.lineWidth=w;
    g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.stroke();
  }
  rect('#fff',0,0,512,224);
  rect('#f4ecd6',0,0,305,63);
  letters(g);
  for(let i=0;i<sections.length;i++){
    const [u,v,w,h]=tag(i);
    rect(i<3?'#255d6b':i===3?'#35587c':'#894738',u-3,v-3,w+6,h+6);
    g.textAlign='center';g.textBaseline='middle';
    g.font='900 18px "Noto Sans CJK KR",sans-serif';g.fillStyle='#fff8d9';
    g.fillText?.(sections[i],u+w*.5,v+h*.543,w-6);
  }
  yield;

  rect('#f1efe6',1,65,74,57);
  for(let i=0;i<4;i++){
    rect('#58506e63',2+19*i,65,6,57);
    rect('#793c4b73',2,66+14*i,72,4);
    rect('#46384f9c',2+19*i,65,1,57);
    rect('#413e5b97',2,66+14*i,72,1);
  }
  rect('#dcbc87',77,65,74,57);
  for(let j=0;j<10;j++)for(let i=0;i<9;i++)
    rect((i+j)%2?'#855e3691':'#fff7cd8b',77+8*i,65+j*5.5,7,5);
  rect('#dcc3a5',152,65,74,57);
  for(let i=0;i<5;i++)rect('#624538',152,65+i*13,74,1);
  for(let i=0;i<48;i++)rect('#644b334b',152+rnd()*49,67+rnd()*51,3+rnd()*22,1);
  rect('#846a36',227,65,74,57);
  for(let i=0;i<195;i++){
    const x=231+rnd()*66,y=68+rnd()*51;
    dot('#614423',x,y,3.8,3.2);
    dot('#fff1b9',x-.54,y-.84,3.1,2.4);
  }
  yield;

  rect('#a8a695',1,125,201,96);
  for(let i=0;i<4;i++)for(let j=0;j<2;j++)
    rect(['#c5c1b2','#c8c4b6','#cecab9'][(i+j*2)%3],5+48.25*i,129+43.5*j,47.32,42.68);
  for(let i=0;i<483;i++)
    dot(i%3?'#44391d14':'#fffcef29',5+rnd()*193,129+rnd()*87,.6+rnd()*1.9,.58+rnd());
  dot('#fdf6d9',249,171,39);
  for(let i=0;i<41;i++){
    const a=(i-20)*.117,x=sin(a),y=-cos(a),r=i%5?28:24;
    line('#323733',249+x*r,171+y*r,249+x*32,171+y*32,i%5?1:2.3);
  }
  line('#b32b1d',249,171,229,156,2.7);
  dot('#494135',249,171,3.9);
  for(let j=0;j<2;j++){
    const y=j?179:131;
    rect('#47372d',303,y,204,43);
    for(let i=0;i<15;i++){
      const x=305+13.35*i,high=27+11*rnd(),v=y+41-high;
      const ink=['#dc944c','#6e9e86','#a57874','#fff1ca','#abc8d2','#ccc06c'][(i*5+j)%6];
      rect(ink,x,v,12,high);
      rect('#0000003b',x+9,v,3,high);
      rect('#f7eaca',x,v+3,11,3);
      if(j)for(let n=1;n<4;n++)rect('#63532f93',x,v+n*7,12,1.5);
      else dot(i%2?'#9c4533':'#577680',x+5,v+14,4.5);
    }
  }
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
