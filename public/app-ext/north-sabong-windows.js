export const shell=0xeee8d7,haze=0x526169,coal=0x313f45;
export const jade=0x759e81,clay=0xb06e53,sand=0xe5b592;
export const signs=[-1,1];
export function strip(m,x,h,v,w,y,c){
  const a=x-w*.5,b=x+w*.5;
  m.face([[a,h,v],[b,h,v],[b,h+y,v],[a,h+y,v]],c,true);
}

export function windowAt(m,u,y,v,w,h,i){
  const pane=w-.131;
  m.pane(u,y,v+.044,pane,h,hues[Math.abs(i)%5]);
  strip(m,u,y+.041,v+.087,.081,h-.06,shell);
  strip(m,u,y+h-.394,v+.087,pane,.073,shell);
  strip(m,u,y+h,v+.067,pane,.064,shell);
  m.rail(u,y-.141,v+.098,w,.14,.27,shell);
}
const hues=[0x56666a,0x38454d,0x546571,0x48505b,0x596369];
export function rear(m,n,start,pitch,x,w,v){
  for(let j=0;j<n;j++){
    const y=start+j*pitch+.841;
    m.pane(x,y,v-.062,w,1.591,j%3?haze:coal,-1,0);
  }
}
export function entry(m,u,y,v,j){
  m.block(u,y-.051,v+.044,2.372,2.664,.293,jade);
  m.block(u,y+.07,v+.197,2.056,2.385,.094,coal);
  for(const d of signs){
    const x=u+.469*d;
    m.pane(x,y+.418,v+.264,.812,1.963,haze);
    m.block(u+.137*d,y+.94,v+.301,.086,.315,.088,0xd5b06e,true);
  }
  m.block(u,y-.023,v+.157,2.628,.138,.724,0x958f85);
  m.block(u,y+2.627,v+.448,3.37,.214,1.116,shell);
  m.block(u,y+2.633,v+.994,3.468,.165,.091,j);
}
