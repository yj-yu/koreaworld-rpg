// Painted reflections across the blue corner, folded gauze curtains,
// the aluminium grille of a condenser and the checkerboard door screen.
export const mirror=[5,5,75,245],stone=[92,5,124,108],shade=[93,126,70,120];
export const screen=[172,127,47,119],cooler=[231,7,68,64],leaves=[311,7,68,93];
export const fern=[234,84,62,122],bush=[309,115,71,64],grit=[394,6,109,113];
export const plaster=[395,133,104,107],banner=[308,196,72,36],white=[268,230,0,0];

// The tall sign reads downwards. Fixed paths keep it legible when
// the client has no font with Korean characters.
const letters={
  H:'0009 9099 0494',U:'000729799790',I:'1090 5059 1999',C:'9070200118297998',
  O:'207091987929180120',N:'09009990',T:'0090 5059',E:'90000999 0585',L:'000999'
};
const hangul=[
  '17,1 17,19/3,3 10,3/1,6 12,6/4,8 9,8 11,10 10,12 8,13 5,13 3,12 2,10 4,8/0,16 13,16',
  '14,2 14,13/10,8 14,8/4,2 8,2/1,5 11,5/6,5 5,8 1,11/5,8 10,11/4,13 4,18 17,18',
  '1,3 8,3 8,9 2,9 2,16 10,16/11,6 16,6/11,12 16,12/16,1 16,19',
  '2,3 10,3 10,8/6,7 6,11/1,11 12,11/14,2 14,14/14,7 18,7/5,14 5,18 16,18'
];

export function* paint(T){
  const page=document.createElement('canvas');
  page.width=512;page.height=256;
  const g=page.getContext('2d');
  let seed=544613471;
  const rand=()=>((seed=1664525*seed+1013904223>>>0)>>>8)/16777216;
  function grad(y,h,...colors){
    const p=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((c,i)=>p.addColorStop(i/(colors.length-1),c));return p;
  }
  function dot(x,y,r,color){
    g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
  }
  function rect(x,y,w,h,color){
    g.fillStyle=color;g.fillRect(x,y,w,h);
  }
  function line(x,y,u,v,color,w=1){
    g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke();
  }
  rect(252,218,34,28,'#ffffff');
  rect(2,2,81,252,grad(3,248,'#86bfe1','#5498cb','#336b9a','#173348','#102732','#112339'));
  for(let i=0;i<90;i++){
    const x=3+rand()*77,h=105+rand()*37+Math.sin(.112*x)*21;
    line(x,h,x-1,202,'#1525365c',.84);
    for(let j=0;j<9;j++)dot(x,h+j*6,1.4+rand()*2.4,'#14243269');
  }
  for(let i=0;i<6;i++)line(5+15*i,5,5+15*i,250,'#0a263a8c',.8);
  for(let i=0;i<11;i++)line(4,5+24.4*i,81,5+24.4*i,'#0d213b6d',.8);
  for(const [offset,col,weight]of [[1.62,'#202c42',2.39],[0,'#ffe294',1.9]]){
    for(const [i,row]of hangul.entries())for(const a of row.split('/')){
      const p=a.split(' ').map(v=>v.split(',').map(Number));
      for(let j=1;j<p.length;j++){
        const [x,y]=p[j-1],[u,v]=p[j],ox=42+offset,oy=31+36*i+offset;
        line(ox+x*1.22,oy+y*1.34,ox+u*1.22,oy+v*1.34,col,weight+.55);
      }
    }
    let y=32+offset;
    for(const k of 'HUICHON HOTEL'){
      if(k===' '){y+=4;continue;}
      for(const chain of letters[k].split(' ')){
        for(let j=2;j<chain.length;j+=2)line(23+offset+chain[j-2]*.711,y+chain[j-1]*.92,
          23+offset+chain[j]*.711,y+chain[j+1]*.92,col,weight-.39);
      }
      y+=10.77;
    }
    for(let k=0;k<2;k++){
      g.beginPath();g.strokeStyle=col;g.lineWidth=1;
      g.ellipse(44+offset,19+offset,12-k*3.1,6.1-k*1.41,0,0,Math.PI*2);g.stroke();
    }
    line(34,19+offset,54,19+offset,col,1);
  }
  yield;
  for(const [patch,col]of [[stone,'#dbddda'],[grit,'#93908b'],[plaster,'#c9b59c']]){
    const [x,y,w,h]=patch;
    rect(x-3,y-3,w+6,h+6,col);
    for(let j=0;j<w*h*.072;j++){
      const u=x+w*rand(),v=y+h*rand();
      rect(u,v,1+.84*rand(),1+rand(),j%2?'#54494332':'#fff9dc43');
    }
    if(patch===stone){
      for(let k=0;k<3;k++){
        line(x,y+35*k,x+w,y+35*k,'#6a686647',1.46);
        for(let j=0;j<3;j++)line(x+42*j,y+35*k,x+42*j,y+35*k+35,'#7571695c',1.25);
      }
    }
    if(patch===plaster)for(let j=0;j<31;j++)line(x,y+j*3.5,x+w,y+j*3.5,'#665d473f',.63);
    yield;
  }
  rect(89,122,78,128,grad(131,102,'#616565','#aba89b','#999583','#5a6767'));
  for(let i=0;i<13;i++){
    const x=94+i*5.48;
    line(x,126,x-2,246,'#454a456c',1.77);
    line(x+2.6,126,x+1,246,'#f8f2d592',1.41);
  }
  rect(169,123,54,127,'#2c2624');
  for(let i=0;i<7;i++)for(let j=0;j<17;j++){
    const x=172+i*6.71,y=127+j*7;
    rect(x,y,6.78,7.05,(i+j)%2?'#918583':'#554644');
    line(x,y,x,y+6.98,'#141318d9',.86);
  }
  rect(228,3,75,72,'#d9d7cd');
  for(let i=0;i<9;i++)line(285,16+4*i,294,16+4*i,'#756f61',1.5);
  dot(257,38,22.8,'#f5f0e2');
  dot(257,38,21,'#475055');
  for(let k=0;k<17;k++){
    const a=Math.PI*2*k/17;
    line(257,38,257+21*Math.cos(a),38+21*Math.sin(a),'#adb4ac',.82);
  }
  for(let k=1;k<6;k++){
    g.strokeStyle='#b3b5ac';g.lineWidth=.91;g.beginPath();g.arc(257,38,k*3.5,0,Math.PI*2);g.stroke();
  }
  dot(257,38,5.2,'#b6b4ad');
  yield;
  for(const [x,y,w,h]of [leaves,fern,bush]){
    for(let i=0;i<67;i++){
      const v=.08+.865*rand(),u=.46*rand()*Math.sin(v*Math.PI)**.56;
      const px=x+w*(.5+(i%2?u:-u)),py=y+h*v;
      line(x+w*.5,y+h,px,py,'#4e5728',1);
      for(let j=0;j<8;j++){
        const l=px+rand()*6-3,m=py+rand()*6-3;
        dot(l,m,1.45+rand()*1.94,['#687930','#475e2e','#9aad48','#68833d'][(j+i)%4]);
      }
    }
    yield;
  }
  // A small folded flag on the pole left of the steps. The bands
  // are 6, 1, 22, 1, 6 across a width of 36.
  rect(305,193,78,42,'#164992');
  rect(305,202,78,24,'#f7f6ef');
  rect(305,203,78,22,'#c72239');
  dot(332,214,8,'#faf8ed');
  g.fillStyle='#c72239';g.beginPath();
  for(let i=0;i<10;i++){
    const t=i*Math.PI/5,r=i%2?2.962:7.75;
    const x=332+r*Math.sin(t),y=214-r*Math.cos(t);
    if(i)g.lineTo(x,y);else g.moveTo(x,y);
  }
  g.closePath();g.fill();
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;map.needsUpdate=true;
  return map;
}
