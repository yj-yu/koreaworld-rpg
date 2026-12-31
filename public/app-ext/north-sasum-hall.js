// A low plinth under pale plaster. The sill runs across the whole
// front. The four pairs of windows have uneven panes and broad reveals.
export const pink=0xebc5ba,dark=0x50352e,stone=0x95867d,roof=0x929491;
export const bays=[-5.765,-2.876,2.899,5.728];
export const rise=u=>.226*(Math.abs(u)/8.739)**6;
export function pitch(u,v){
  const t=Math.abs(v)/4.886;
  return 4.878-t*1.631+.273*t*t+rise(u);
}

function sheet(m,s){
  const row=(x,z,d)=>[x,pitch(x,z)+d,s*z];
  const knots=[-8.739,-7.5,-5.71,0,5.71,7.5,8.739];
  const forward=(p,col)=>m.face(s===1?p:p.reverse(),col);
  for(let i=1;i<knots.length;i++){
    const x=knots[i-1],y=knots[i];
    for(const [a,b]of [[0,2.686],[2.686,4.886]]){
      forward([row(x,b,0),row(y,b,0),row(y,a,0),row(x,a,0)],roof);
      forward([row(x,a,-.156),row(y,a,-.156),row(y,b,-.156),row(x,b,-.156)],0x806857);
    }
    forward([row(x,4.886,-.156),row(y,4.886,-.156),row(y,4.886,0),row(x,4.886,0)],dark);
  }
}

export function hall(m){
  m.block(0,-2.962,0,16.306,3.124,8.244,stone);
  m.block(0,.16,0,16.214,3.557,8.133,pink);
  m.block(0,3.237,0,16.328,.129,8.216,0xffe5c3);
  m.block(0,3.386,0,16.44,.118,8.284,dark);
  for(const s of [-1,1]){
    sheet(m,s);
    // Gable infill under the turned roof ends.
    const side=(v,y)=>[8.107*s,y,v];
    for(const [a,b]of [[-4.09,-2.686],[-2.686,0],[0,2.686],[2.686,4.09]]){
      const h=v=>pitch(8.107,v)-.069;
      const p=[side(a,h(a)),side(b,h(b)),side(b,3.662),side(a,3.662)];
      m.face(s===1?p:p.reverse(),pink);
    }
    for(const x of bays){
      m.block(x,1.133,s*4.073,1.692,1.462,.072,0x774d39);
      m.pane(x,1.218,s*4.118,1.463,1.273,s>0?0x36565c:0x415463,s,0);
    }
  }
  m.block(.032,.158,4.094,1.733,2.689,.138,0x692e25);
  m.hit(0,0,16.31,8.274,4.988);
}
