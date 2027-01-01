const lime=0xedeadc,shadow=0xb7b4a9,soot=0x656866;
const paint=0xdadacf;

// The centre of each opening is still a lit window of the chunk.
// Draw the cross pieces as strips on the outer frame.
export function lights(m,x,y,z,w,h,a,b,rows=3,n=3){
  const strip=(u,v,width,height,depth,col,detail=true)=>{
    const pt=(i,j)=>[x+a*i-b*depth,y+j,z+b*i+a*depth];
    m.face([pt(u-width/2,v),pt(u+width/2,v),
      pt(u+width/2,v+height),pt(u-width/2,v+height)],col,detail);
  };
  strip(0,-.173,w+.342,h+.29,.031,shadow,false);
  strip(0,-.044,w+.163,h+.125,.062,soot,false);
  m.pane(x-b*.102,y,z+a*.102,w,h,0x40505b,a,b);
  for(let i=1;i<n;i++)strip((i/n-.5)*w,0,.103,h,.166,paint);
  for(let j=1;j<rows;j++)strip(0,j*h/rows-.054,w,.098,.189,lime);
  strip(0,-.123,w+.281,.119,.177,lime);
}

export function doors(m){
  for(let j=-2;j<=2;j++){
    const u=j*1.503;
    lights(m,u,1.374,38.685,1.33,3.268,1,0,3,2);
    m.block(u,1.351,38.866,1.381,.758,.12,0x8f9c93,true);
    m.block(u,3.933,38.902,1.429,.121,.183,lime);
    for(const t of [-1,1]){
      m.block(u+t*.126,2.298,38.927,.038,.489,.093,0x82623e,true);
      m.block(u+t*.697,1.353,38.847,.082,3.398,.133,lime);
    }
  }
  m.block(0,4.677,38.867,7.71,.207,.151,shadow);
}
