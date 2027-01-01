// Keep a clear margin around the metalwork, windows and paving.
// Lamp samples occupy the last four columns of the small light map.
export const flagstone=[5,4,119,78],rock=[133,4,137,78];
export const board=[279,4,97,78],wood=[385,4,67,78];
export const glass=[6,94,111,93],steel=[127,94,91,93];
export const lattice=[228,94,119,93],runner=[357,94,96,93];
export const sign=[7,200,147,50],notice=[165,200,152,50];
export const curtain=[329,200,121,50];
export const blank=[479,13,0,0],white=[479,62,0,0],gold=[479,111,0,0];
export const red=[479,164,0,0],blue=[479,219,0,0];

export function lamps(T){
  const data=new Uint8Array(64*32*4);
  function light(a,b,l,r,rgb){
    for(let x=a;x<b;x++)for(let y=l;y<r;y++)
      data.set([...rgb,255],4*((31-y)*64+x));
  }
  light(57,63,5,11,[204,224,246]);
  light(57,63,12,16,[255,188,86]);
  light(57,63,18,23,[248,40,17]);
  light(57,63,25,30,[19,152,172]);
  light(0,15,11,24,[92,108,111]);
  light(1,19,25,31,[119,89,32]);
  const map=new T.DataTexture(data,64,32);
  map.needsUpdate=true;
  return map;
}
export function* paint(T){
  const page=document.createElement('canvas');
  page.width=384;page.height=192;
  const g=page.getContext('2d');
  g.scale(.75,.75);
  let seed=1121944962;
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  const box=(c,t)=>rect(c,...t);
  rect('#fff',0,0,512,256);
  for(const [area,n,m,offset]of [[flagstone,4,3,0],[rock,4,5,.5],[board,1,7,0],[wood,4,1,0]]){
    const [x,y,w,h]=area;
    box('#8f857c',area);
    const s=w/n,d=h/m;
    for(let j=0;j<m;j++)for(let i=0;i<n+1;i++){
      const a=i-(j%2)*offset,l=x+Math.max(0,a*s),r=x+Math.min(w,(a+1)*s);
      if(r-l<1.3)continue;
      rect(['#ebe7df','#f8f5f0','#dbd9d4','#e7ded3'][Math.floor(4*rnd())],
        l+.525,y+d*j+.492,r-l-1.05,d-1.034);
    }
    for(let i=0;i<1193;i++)rect(i%2?'#533e271c':'#fffbf139',
      x+w*rnd(),y+h*rnd(),.43+rnd()*1.364,1.038);
    yield;
  }
  box('#455859',glass);
  const grad=g.createLinearGradient(6,94,22,184);
  grad.addColorStop(0,'#13272e');grad.addColorStop(.51,'#617984');grad.addColorStop(1,'#162728');
  rect(grad,8,96,107,89);
  for(let i=0;i<8;i++){
    rect(i%2?'#c9d4ce21':'#0b181b18',11+i*13,96,8+rnd()*5,87);
  }
  rect('#f9f3cf5f',10,98,103,2);
  rect('#e9f8ff64',10,175,103,4);
  box('#b1b7ba',steel);
  for(let j=0;j<10;j++){
    rect('#7f8584',127,94+j*9.3,91,2);
    rect('#e0dcd3',127,97+j*9.3,91,2);
  }
  box('#403324',lattice);
  for(let i=0;i<8;i++)for(let j=0;j<5;j++){
    const x=228+15*i,y=94+18.6*j;
    rect('#ddcba3',x+1,y+1,13,16);rect('#88664d',x+3,y+3,9,12);
  }
  box('#844444',runner);
  for(let i=0;i<12;i++)for(let j=0;j<12;j++){
    const x=357+i*8,y=94+j*7.75;
    rect((i+j)%2?'#a16654':'#985349',x,y,7,7);
    rect('#c8a889',x+2.5,y+2.5,2,2);
  }
  yield;
  for(let j=0;j<14;j++){
    rect(j%2?'#678186':'#53676b',329+8.64*j,200,8.7,50);
    rect('#aea779',330+j*8.64,241,8.8,2);
  }
  for(const [frame,word,bg,fg,font]of [[sign,'식  당','#37514d','#ffd89c',33],
    [notice,'어서 오십시오','#f4e6cb','#734038',22]]){
    const [x,y,w,h]=frame;
    box(bg,frame);rect(fg,x+2,y+2,w-4,h-4);rect(bg,x+4,y+4,w-8,h-8);
    g.font='bold '+font+'px sans-serif';
    g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;
    g.fillText(word,x+w*.5,y+h*.52,w-12);
  }
  const atlas=new T.CanvasTexture(page);
  atlas.colorSpace=T.SRGBColorSpace;
  return atlas;
}
