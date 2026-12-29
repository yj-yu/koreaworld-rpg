// A tiny sign and paving sheet for the entrance court. Draw the five
// characters of the hotel's name in raised strokes. The two sizes share
// the same lettering. No font or photograph is loaded at the door.
export const board=[4,4,276,54],brass=[4,68,193,52],paving=[294,4,120,120];
export const leaves=[424,5,75,57],glass=[424,71,75,49];
export const windscreen=[207,76,78,48],plate=[221,62,39,10];
const {abs,cos,hypot,sin,min,max,floor}=Math;
const name=[
  '2,3 11,3/7,3 6,7 2,10/6,6 10,9/14,2 14,11/14,6 18,6/9,12 12,12 14,13 15,15 14,17 12,18 9,18 6,17 5,15 6,13 9,12',
  '10,2 9,5 6,8 3,9/9,5 13,8 17,9/2,12 18,12/10,12 10,18',
  '7,2 6,6 2,10/6,6 11,10/14,2 14,13/14,7 18,7/5,13 5,17 16,17',
  '2,3 9,3 9,9 3,9 3,15 11,15/12,6 16,6/12,11 16,11/16,2 16,18',
  '2,3 10,3 10,8/6,7 6,11/1,11 12,11/14,2 14,14/14,7 18,7/5,14 5,18 16,18'
];
const letters={
  J:'2090 6068451907',A:'09207099 1676',N:'09009990',G:'90702001182979989555',
  S:'91702001143575988919',U:'000729799790',H:'0009 9099 0494',
  O:'207091987929180120',T:'0090 5059',E:'90000999 0585',L:'000999'
};
const clamp=t=>max(0,min(1,t));
export function* entranceArt(T){
  const ink=new Uint8ClampedArray(512*128*4).fill(255);
  let seed=85123;
  const noise=()=>((seed=1664525*seed+1013904223>>>0)>>>8)/16777216-.5;
  function pixel(x,y,c,v=1,a=255){
    const i=4*(x+512*(127-y));
    ink[i]=(c>>16)*v;ink[i+1]=((c>>8)&255)*v;ink[i+2]=(c&255)*v;ink[i+3]=a;
  }
  function path(pts,ox,oy,scale,width,col){
    for(let k=1;k<pts.length;k++){
      const [u,v]=pts[k-1],[i,j]=pts[k];
      const x=ox+u*scale,y=oy+v*scale,w=(i-u)*scale,h=(j-v)*scale;
      for(let b=floor(min(y,y+h)-width);b<=max(y,y+h)+width;b++){
        for(let a=floor(min(x,x+w)-width);a<=max(x,x+w)+width;a++){
          const t=clamp(((a-x)*w+(b-y)*h)/(w*w+h*h));
          const d=hypot(a-x-t*w,b-y-t*h);
          if(d<=width*(1-.235*t))pixel(a,b,col,.99+.062*noise());
        }
      }
    }
  }
  for(const [rect,col] of [[board,0xb4b8b2],[brass,0x28524c]]){
    const [x,y,w,h]=rect;
    for(let j=-2;j<h+2;j++)for(let i=-2;i<w+2;i++){
      const rim=min(i,j,w-1-i,h-1-j);
      const v=1+noise()*.111+.081*cos(2.1*i)+.07*sin(.121*j+.023*i);
      pixel(x+i,y+j,rim<=1?(rect===board?0x8c8e8d:0xdab883):col,v);
    }
    for(let i=0;i<5;i++){
      const sign=rect===board,s=sign?2.22:1.492;
      const l=x+(i+.5)*w/5-10*s,t=y+(sign?26:18)-10*s;
      for(const [off,c]of [[1.31,sign?0x6e4539:0x152829],[-.51,sign?0xffd4a5:0xffe9ac],[0,sign?0xb9593e:0xe6b66b]]){
        for(const segment of name[i].split('/'))
          path(segment.split(' ').map(q=>q.split(',').map(Number)),l+off,t+off,s,s*.987,c);
      }
      yield;
    }
  }
  for(const [i,glyph] of [...'JANGSUSAN HOTEL'].entries()){
    if(glyph===' ')continue;
    for(const run of letters[glyph].split(' ')){
      const p=run.match(/../g).map(t=>[+t[0],+t[1]]);
      path(p,20+i*10.439,104,.836,.777,0xffd98a);
    }
  }
  for(let y=0;y<124;y++){
    for(let x=0;x<124;x++){
      const u=clamp((x-1.5)/120),v=clamp((y-1.5)/120),n=noise();
      const m=min(u,1-u,v,1-v),joint=m<.008+n*.004;
      const wear=abs(v-.44-.16*u-.015*sin(20*u)-.004*sin(91*u))<.006&&u<.35;
      const dust=.023*cos(6.28*u)+.018*sin(18.85*v+.51*sin(31*u));
      const patch=n*.14+dust+(noise()>.493?-.276:0);
      pixel(292+x,2+y,joint?0x8d8880:wear?0xafa797:0xd7cfc2,1+patch+(m<.018 ? .06:0));
    }
    if(y%19===0)yield;
  }
  // A repeating pattern in the ground floor curtains.
  for(let j=-2;j<51;j++)for(let i=-2;i<77;i++){
    const a=clamp(i/75),b=clamp(j/49);
    const flick=.041*sin(a*193)+.053*sin(b*31)+.163*cos(31.417*a);
    const glint=abs(sin(a*69.115)+sin(b*50.266))>1.88;
    const lace=sin(9.425*b+3.121*sin(a*15.708))>.7;
    pixel(424+i,71+j,glint?0xe4d7bc:lace?0x8f967b:0x6d756d,.78+flick+.11*noise());
  }
  // An opaque centre under forks of individual needle sprays.
  for(let j=2;j<=64;j++)for(let i=420;i<=501;i++)pixel(i,j,0x9ca6a3,.75,0);
  function tuft(x,y,a,w,n,tone){
    const step=w/n;
    for(let i=0;i<n;i++){
      const u=x+step*i*cos(a),v=y+step*i*sin(a),s=(i%2?1:-1);
      const t=i/n,d=s*(2.1+noise()*2)*(1-t);
      for(let j=0;j<=3;j++){
        const p=floor(u+d*j*.27*sin(a)+noise()*1.7);
        const q=floor(v-d*j*.27*cos(a)+noise()*1.7);
        if(p>=0&&p<75&&q>=0&&q<57)
          pixel(424+p,5+q,0xeef3ee,tone+noise()*.214+.121*t);
      }
    }
  }
  for(let i=0;i<19;i++){
    const a=-2.93+2.62*i/18+noise()*.12,d=27+15*noise()+16*sin(a)**2;
    const u=36+noise()*16,v=55;
    tuft(u,v,a,d,Math.ceil(d),.799);
    for(let j=1;j<8;j++){
      const b=d*j*.109;
      tuft(u+b*cos(a),v+b*sin(a),a+(j%2?1:-1)*.821+noise()*.52,14+7*noise(),15,.824+noise()*.3);
    }
    if(i%5===0)yield;
  }
  // Forecourt colours reflected in the glass, and the two seat backs
  // behind the windscreen. Reserve the last strip for the plate.
  for(let j=-2;j<50;j++)for(let i=-2;i<80;i++){
    const u=clamp(i/78),v=clamp(j/48),a=abs(u-.5);
    const sky=v<.369+.036*cos(u*39);
    const highlight=abs(u-.664+v*.317)<.056||abs(u-.713+v*.25)<.012;
    const edge=abs(a-.251)+max(0,abs(v-.761)-.083);
    const seats=edge<.101||v>.852&&abs(a-.251)<.157;
    const hood=v>.943-a*.129;
    const colour=hood?0x242d31:sky?0x64818b:seats?0x2c393d:0x40535d;
    pixel(207+i,76+j,colour,.931+.113*a+.183*(1-v)+.072*noise()+(highlight ? .203:0));
  }
  for(let j=-1;j<=10;j++)for(let i=-1;i<=39;i++){
    const border=i<1||i>37||j<1||j>8;
    const bars=j>1&&j<8&&((i+1)%5===0||((i%5===2||i%5===1)&&(j===4||j===7||j===2))||
      (i%5===3&&j>(i%3)+2))&&i>4&&i<36;
    pixel(221+i,62+j,border?0x939590:bars?0x424850:0xe1decf,1+noise()*.07);
  }
  const map=new T.DataTexture(new Uint8Array(ink.buffer),512,128);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=map.needsUpdate=true;
  return map;
}
