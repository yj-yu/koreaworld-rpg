// Two tiny paintings based on the landscapes on the two backs of
// the green Chongjin shelter. Draw once in the shared colour page.
export const spring=[255,63,108,61],stream=[369,63,108,61];
function paper(pg,[x,y,w,h],top,base){
  const g=pg.a.getContext('2d');
  g.save();g.translate(x,y);
  g.beginPath();g.rect(-2,-2,w+4,h+4);g.clip();
  const sky=g.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,top);sky.addColorStop(1,base);
  pg.fill(sky,-2,-2,w+4,h+4);
  return g;
}
function range(g,c,r){
  g.fillStyle=c;g.beginPath();g.moveTo(-2,64);
  for(const [x,h] of r)g.lineTo(x,h);
  g.lineTo(111,64);g.fill();
}
export function* hillside(pg,r){
  const g=paper(pg,spring,'#81bbdf','#f1e3ce');
  const {fill}=pg;
  range(g,'#b4c9d5',[[-2,24],[17,13],[43,9],[67,18],[83,12],[110,16]]);
  range(g,'#657e99',[[-2,26],[16,17],[42,15],[58,17],[64,21],[76,24],
    [95,18],[111,21]]);
  range(g,'#324c63',[[-2,19],[12,12],[21,12],[25,10],[33,15],[48,20],
    [65,29],[97,29],[111,27]]);
  fill('#80a8c1',64,30,47,35);
  for(let i=0;i<50;i++)fill('#bad4d7',60+48*r(),31+20*r(),3+8*r(),.71);
  range(g,'#596437',[[-2,24],[28,32],[45,27],[82,43],[104,49],[111,54]]);
  yield;
  for(let i=0;i<430;i++){
    const x=93*r(),y=23+.18*x+27*r()+Math.sin(x/8)*5;
    fill(i%3?'#b86785':'#dd929f',x,y,4*r()+.54,.65+r()*2.3);
    fill(i%4?'#f9cdd8':'#f0eee0',x+.31,y-.33,.736+r()*1.922,1.211);
    if(i%144===0)yield;
  }
  g.restore();
}
export function* valley(pg,r){
  const g=paper(pg,stream,'#234039','#d8eec9'),{fill}=pg;
  for(let i=0;i<46;i++){
    const x=110*r();
    const h=Math.abs(61-x)*.42+r()*16;
    fill(i%3?'#214132':'#6d8860',x,-1,.75+r()*2.1,23+h);
    fill('#9bae86',x,-2,.52,23+h);
  }
  range(g,'#547338',[[-2,28],[19,37],[60,33],[81,38],[111,23]]);
  range(g,'#87b7b8',[[-2,64],[1,56],[70,44],[46,39],[68,35],[53,34],
    [78,35],[58,39],[88,46],[66,51],[111,58]]);
  yield;
  for(let i=0;i<341;i++){
    const x=r()*114-2,y=r()*47-2;
    if(y>22&&Math.abs(x-58)<46-y*.44)continue;
    fill(i%5?'#365533':'#82a452',x,y,3.7*r()+1.34,1.27+r()*3.6);
  }
  for(let i=0;i<83;i++){
    const x=r()*93,y=58-11*Math.sin(Math.PI*.66*x/96);
    fill(i%2?'#e3ebdf':'#b2d9ca',x,y-1+r()*4,r()*9+.5,.5+r());
  }
  for(let i=0;i<32;i++){
    const x=r()*124-6,h=1+r()*3.8,y=55+5*Math.sin(x/23);
    fill('#314544',x,y,6,h);fill('#85a298',x,y-.6,4,.92);
  }
  g.restore();yield;
}
