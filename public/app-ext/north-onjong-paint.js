// The open parts of the frames expose the existing worker
// windows, so they keep the same lighting as other homes on the map.
export const blank=[490,29,0,0],lamp=[490,81,0,0];
export const pan=[3,4,209,121],stone=[224,4,139,78],pine=[375,4,83,78];
export const light=[6,139,121,103],double=[139,139,159,104];
export const hall=[312,98,89,142],slats=[410,98,49,144];

export function glow(T){
  const pixels=new Uint8Array(32*16*4);
  for(let i=29;i<32;i++)for(let j=9;j<=11;j++)
    pixels.set([255,181,85,255],(j*32+i)*4);
  const t=new T.DataTexture(pixels,32,16);t.needsUpdate=true;return t;
}
function latch(g,set,frame,n,rail){
  const [x,y,w,h]=frame;
  g.clearRect(x-2,y-2,w+4,h+4);
  const border=(x,y,w,h,c,d)=>{
    set(c,x,y,w,d);set(c,x,y+h-d,w,d);
    set(c,x,y,d,h);set(c,x+w-d,y,d,h);
  };
  border(x,y,w,h,'#6c5547',7);
  border(x+1,y+1,w-2,h-2,'#fffff6',4);
  for(let i=1;i<n;i++){
    const a=x+i*w/n;
    set('#806f63',a-3,y+3,7,h-7);
    set('#f6f3e4',a-3,y+3,5,h-7);
  }
  set('#806f63',x+4,y+rail-3,w-8,7);
  set('#fcf5e5',x+4,y+rail-3,w-8,4);
}

export function* paint(T){
  const page=document.createElement('canvas');
  page.width=384;page.height=192;
  const g=page.getContext('2d');
  g.scale(.75,.75);
  function set(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h);}
  set('#fff',0,0,512,256);
  set('#917d75',...pan);
  for(let i=0;i<12;i++){
    const a=pan[0]+pan[2]*i/12,d=pan[2]/12;
    for(let j=0;j<9;j++){
      const b=pan[1]+pan[3]*j/9,h=pan[3]/9;
      set((i+j)%3?'#eae0d5':'#f4e8de',a,b,d-1,h-1);
      set('#c1a89c',a+2,b,d*.24,h-1);
      set('#fffcf7',a+d*.731,b+1,d*.216,h-3);
      set('#ae8d80',a,b+h-2,d,1.86);
    }
    if(i%4===3)yield;
  }
  set('#827972',...stone);
  for(let j=0;j<5;j++)for(let i=0;i<6;i++){
    const a=i*27.8-(j%2)*13.9,u=Math.max(0,a),v=Math.min(139,a+27.8);
    if(v>u)set(['#cac7c1','#d9d6cb','#ede4d7'][(i+2*j)%3],224+u,4+j*15.6,v-u-1,14.2);
  }
  set('#84634a',...pine);
  for(let i=0;i<6;i++)set(i%2?'#fff0d1':'#ecd2b5',375,4+i*13,83,11.7);
  yield;
  latch(g,set,light,3,31);latch(g,set,double,4,28);latch(g,set,hall,2,62);
  g.clearRect(408,96,53,148);
  for(let i=0;i<8;i++){
    set('#c4ae91',410,99+i*18,49,10);
    set('#fff2d7',410,99+i*18,49,7);
  }
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
