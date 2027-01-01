export const checks=[377,4,128,32],dots=[377,42,88,38];
export const flecks=[273,3,62,39],paving=[377,88,104,36];
export const masonry=[470,42,36,38];
function specks(g,r,[x,y,w,h],base,light,dark,n){
  g.fillStyle=base;g.fillRect(x-2,y-2,w+4,h+4);
  for(let i=0;i<n;i++){
    g.fillStyle=i&1?light:dark;
    g.fillRect(x+r()*(w-1),y+r()*h,.72+r()*2.48,.8+r());
  }
}
export function* ceramics(g,r){
  specks(g,r,flecks,'#eae3d4','#fcf5e0','#c8c0ad',252);
  specks(g,r,masonry,'#c8bfad','#d9cdb9','#b5a89c',148);
  specks(g,r,paving,'#c3bbac','#ded4c4','#a9a195',441);
  yield;
  for(const [i,tile] of [checks,dots].entries()){
    const [x,y,w,h]=tile,rows=i?6:4,cols=i?14:16;
    g.fillStyle='#8d8379';g.fillRect(x-1,y-1,w+2,h+2);
    const width=w/cols,height=h/rows;
    for(let j=0;j<rows;j++)for(let p=0;p<cols;p++){
      const a=x+width*p,b=y+height*j;
      const light=i||((j+p)%2===0);
      g.fillStyle=light?(r()<.3?'#e5decb':'#e9e4d6'):'#b3a18e';
      g.fillRect(a,b,width-.81,height-.75);
      g.fillStyle=light?'#fcf6eb':'#c2b1a2';g.fillRect(a,b,width-1,.98);
      g.fillStyle=light?'#b9ac94':'#918573';
      g.fillRect(a+width*.36,b+height*.42,1.69,1.36);
    }
  }
}
