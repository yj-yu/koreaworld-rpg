// The materials share a single sRGB page. Keep the white texel away
// from the pierced brickwork and leaves, even on the small mip levels.
export const red=[5,5,318,122],boards=[339,5,166,121],stone=[204,266,154,50];
export const panes=[[5,139,109,110],[125,139,109,110],[245,139,109,110]];
export const oak=[372,139,88,154],slats=[476,139,27,71];
export const screen=[5,267,180,47],path=[224,331,89,145],bed=[5,332,201,142];
export const gravel=[428,416,76,22];
export const basket=[330,332,80,141],greens=[424,331,77,73];
export const white=[467,462,0,0];

export function* paint(T){
  const page=document.createElement('canvas');
  page.width=page.height=512;
  const g=page.getContext('2d');
  let seed=217;
  const rand=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  function rect(x,y,w,h,col){
    g.fillStyle=col;g.fillRect(x,y,w,h);
  }
  function poly(points,col){
    g.beginPath();
    for(const [i,p]of points.entries())i?g.lineTo(...p):g.moveTo(...p);
    g.closePath();g.fillStyle=col;g.fill();
  }
  function fade(y,h,...stops){
    const a=g.createLinearGradient(0,y,0,y+h);
    stops.forEach((s,i)=>a.addColorStop(i/(stops.length-1),s));
    return a;
  }
  function* grain(x,y,w,h,n,length){
    for(let i=0;i<n;i++){
      rect(x+rand()*(w-length),y+rand()*(h-1),.47+length*rand(),.65+rand()*.57,
        rand()>.53?'rgba(52,29,16,.099)':'rgba(255,238,210,.13)');
      if(i%428===427)yield;
    }
  }
  rect(342,413,170,99,'#ffffff');
  // Rolled tile edges catch light, with a narrow cool overlap at each course.
  rect(0,0,329,132,'#a73530');
  for(let j=0;j<15;j++){
    const y=2+j*8.46;
    for(let i=0;i<55;i++){
      const x=1+i*6;
      rect(x,y,6,8.49,['#ab3a34','#b63e38','#b24238','#b93d38','#b43f3b'][Math.floor(rand()*5)]);
      rect(x,y,.88,8.46,'#8b2d2a');
      rect(x+1.47,y,1.23,8,'#dc5e4c');
      rect(x+3,y,2,8,'#c74c40');
      rect(x,y+7.53,6,.89,'#812624');
      rect(x+.89,y+6.94,3.72,.65,'#e16955');
    }
    if(j%3===2)yield;
  }
  rect(333,0,179,131,'#eed6b5');
  for(let j=0;j<18;j++){
    const y=1+7.34*j;
    rect(333,y,179,6.45,j%3?'#ecc9a6':'#edcda8');
    rect(333,y+.22,179,.77,'#b78f73');
    rect(333,y+1.23,179,.58,'#ffeacf');
  }
  yield* grain(334,1,176,130,572,8);

  // Glazing, net and pulled curtains are painted behind the raised sash.
  for(const [i,[x,y,w,h]]of panes.entries()){
    rect(x-4,y-4,w+8,h+8,'#cab798');
    rect(x-2,y-2,w+4,h+4,'#534f42');
    rect(x,y,w,h,fade(y,h,'#38424a','#7b949e','#566266','#3e4747','#595c56'));
    const cloth=['#f6e7d7','#b7c0a8','#d7deec'][i];
    const lower=i===0?64:i===1?35:91;
    for(const sign of [-1,1]){
      const pt=(a,b)=>[x+(sign>0?w-a:a),y+b];
      poly([pt(0,0),pt(53,0),pt(35,15),pt(24,lower*.73),pt(14,lower),
        pt(i===1?30:21,108),pt(0,108)],cloth);
      for(let k=0;k<5;k++){
        const a=2+8*k,b=3+2*k,t=6+3*k;
        poly([pt(a,0),pt(a+6,0),pt(b+2,lower),pt(t+2,108),pt(t,108),pt(b,lower)],'rgba(65,48,55,.22)');
      }
      const [l]=pt(sign>0?17:0,0);
      rect(l,y+lower-1,17,2,'#af8052');
    }
    poly([[x,y+12],[x+w,y+1],[x+w,y+21],[x,y+51]],'rgba(149,185,209,.25)');
    for(const k of [1,35,71,106]){
      rect(x+k-2,y,5,h,'#535048');rect(x+k-1,y,3,h,'#f4ede0');
    }
    for(const k of [2,23,106]){
      rect(x,y+k-1,w,5,'#5a5245');rect(x,y+k-1,w,3,'#f6f0e4');
    }
    yield;
  }
  rect(368,135,96,162,'#755035');
  rect(372,139,88,154,fade(139,154,'#80532b','#c49055','#ba8245','#a46d34'));
  for(let i=0;i<94;i++)rect(373+rand()*85,140,.41+rand(),150,'rgba(97,54,29,.116)');
  for(const y of [152,226])for(const x of [380,418]){
    const h=y===152?65:55;
    rect(x,y,33,h,'#74431e');rect(x+1,y+1,32,h-1,'#ddb06c');
    rect(x+3,y+4,27,h-7,'#8b552a');rect(x+4,y+6,25,h-10,'#b47936');
  }
  rect(471,135,41,80,'#e8e4d9');
  rect(476,138,27,72,'#353535');
  for(let j=0;j<11;j++){
    rect(477,139+j*6.3,26,2,'#756852');
    rect(477,139+j*6.3,26,.86,'#bfb7a5');
  }

  // Clear gaps between alternating stretchers let the front gardens show.
  for(let j=0;j<6;j++){
    const y=266+j*8;
    rect(2,y,182,4,'#cd995d');
    rect(2,y,182,1,'#ffe0a0');
    rect(2,y+3,182,1,'#8d613b');
    for(let i=0;i<13;i++){
      const x=2+i*15+(j%2)*7.5;
      rect(x,y+3,7.35,5,'#bf8547');rect(x,y+3,1,5,'#8e5d33');
    }
  }
  rect(202,260,159,62,'#827d73');
  for(let j=0;j<5;j++)for(let i=0;i<9;i++){
    const x=188+19.6*i+(j%2)*9.8,y=262+j*12.4;
    const l=Math.max(202,x),r=Math.min(361,x+19);
    if(l<r)rect(l,y,r-l,11.75,['#999992','#a29f95','#b5aea0'][Math.floor(rand()*3)]);
  }
  yield* grain(204,261,156,58,617,3);
  rect(220,326,97,154,'#c7b8a0');
  for(let j=0;j<5;j++){
    rect(220,328+36.5*j,97,.86,'#877c6e');
    rect(220,329+36.5*j,97,.81,'#ded4c2');
  }
  yield* grain(221,327,94,150,1450,3);
  rect(0,325,211,159,'#826443');
  for(let j=0;j<6;j++){
    const x=3+j*34;
    for(let i=0;i<26;i++){
      const y=326+i*6;
      rect(x+rand()*2,y,30,6.1,'#987751');
      rect(x+rand()*3,y,3+rand()*5,6.1,'#a9845e');
      rect(x+23+rand()*3,y,6,6.1,'#6f5338');
    }
  }
  yield* grain(2,329,206,149,3100,4);
  for(let j=0;j<38;j++){
    const y=326+j*4;
    rect(325,y,89,4,j%2?'#ba8c53':'#d4aa70');
    rect(326,y,86,.68,'#795736');
    for(let i=0;i<10;i++)rect(324+9*i+(j%2)*4.5,y,.69,4,'#7c502b');
  }
  // A seedling photographed from above would barely occupy one pixel
  // at the field margin. Paint the overlapping leaf rosettes by hand.
  for(let j=0;j<6;j++){
    const x=431+(j%2)*40,y=341+Math.floor(j/2)*23;
    for(let i=0;i<8;i++){
      const a=2.39*i;
      g.beginPath();
      g.ellipse(x+4*Math.cos(a),y+4*Math.sin(a),8-i*.45,3,a,0,Math.PI*2);
      g.fillStyle=['#314420','#587131','#6b873b','#829942'][Math.floor(i/2)];g.fill();
    }
    yield;
  }
  rect(422,412,87,31,'#ac9779');
  yield* grain(424,415,83,24,455,2);
  for(let i=0;i<163;i++){
    const x=425+80*rand(),y=416+20*rand();
    rect(x,y,2,1.6,'#756c5b');
    rect(x+.36,y-.42,1.7,1.23,'#d4c098');
  }
  const map=new T.CanvasTexture(page);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
