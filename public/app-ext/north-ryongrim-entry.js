// The landing on the uphill side opens at local grade. The pairs of
// windows beside it belong to apartments, the half-landings to the stair.
const frame=0x3c5c58,rim=0x769387,glaze=0x426064;
export function entry(f,u,b,near,seed){
  const {panel,shelf,face}=f;
  const paint=seed%2?0x728e80:0x638c8c;
  panel(u-1.17,u+1.17,b-.32,b+2.58,.074,0xa5a393);
  panel(u-.997,u+.997,b-.21,b+2.476,.126,frame);
  for(const s of [-1,1]){
    const v=u+s*.464;
    panel(v-.436,v+.436,b-.078,b+2.069,.175,paint);
    panel(v-.352,v+.352,b+.854,b+1.976,.23,glaze);
    if(!near)continue;
    panel(v-.346,v+.346,b+.128,b+.724,.231,rim,true);
    for(const i of [-1,1]){
      const k=v+.126*i;
      panel(k-.019,k+.019,b+.845,b+1.973,.281,paint,true);
    }
    panel(v-.344,v+.344,b+1.584,b+1.63,.284,rim,true);
    const j=u+s*.132;
    shelf(j-.027,j+.027,b+.783,b+1.093,.192,.293,0xe0d4b9,0xf8edd4,frame,true);
  }
  const b1=b+2.5;
  shelf(u-1.442,u+1.442,b1,b1+.164,0,1.035,0xd0cbbb,0xb8b5aa,0x7a7d77);
  if(!near)return;
  for(const s of [-1,1]){
    const k=u+s*1.12;
    const bracket=[[k,b1-.58,.135],[k,b1-.518,.135],[k,b1,.83],[k,b1,.748]];
    face(bracket,frame,true);
    face(bracket.slice().reverse(),rim,true);
  }
  panel(u-1.494,u-1.288,b+1.38,b+1.598,.074,0x324640,true);
  // A small blue enamel number at eye level, with a thin painted rim.
  const x=u+1.452,y=b+1.956;
  panel(x-.211,x+.211,y-.26,y+.26,.056,0xdddcd3,true);
  panel(x-.182,x+.182,y-.235,y+.23,.103,0x2e667f,true);
  for(const i of [[1,2],[0,1,6,4,3],[0,1,6,2,3],[5,6,1,2]][seed]){
    const [a,d,w,h]=[[-3,4,6,1],[2,0,1,5],[2,-4,1,5],[-3,-4,6,1],
      [-3,-4,1,5],[-3,0,1,5],[-3,0,6,1]][i];
    panel(x+a*.039,x+(a+w)*.039,y+d*.039,y+(d+h)*.039,.158,0xf2efe2,true);
  }
}
