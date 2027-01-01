// Continuous recessed balconies face the avenue. Corbels above
// the ground floor line up with the piers between the upper bays.
const chalk=0xefe9d9,slate=0x42585b;

export function gallery(m,w,n,paint,rail){
  const span=w/n;
  for(let i=0;i<=n;i++){
    const x=(i-n/2)*span;
    m.block(x,3.142,-.475,.341,6.503,1.083,paint);
    m.block(x,2.851,-.244,.435,.342,.667,chalk);
    if(i===n)break;
    const u=x+span*.5,wide=span-.273;
    for(let j=0;j<2;j++){
      const y=3.247+j*3.127;
      const side=(i+j)%2===0?1:-1;
      m.pane(u+.844*side,y+.708,-.851,2.171,1.525,0x455559);
      m.pane(u-1.018*side,y+.12,-.845,1.138,2.11,0x4e615e);
      m.rail(u,y,-.304,wide,.943,.193,rail);
      m.rail(u,y+.933,-.294,wide,.109,.279,chalk);
      // A deeper coloured strip runs under the parapet lip.
      m.face([[u-wide/2,y+.698,-.172],[u+wide/2,y+.698,-.172],
        [u+wide/2,y+.839,-.172],[u-wide/2,y+.839,-.172]],0x325452,true);
    }
    const door=i===1||i===n-2;
    const colour=door?0x446a6d:slate;
    for(const sign of [-1,1]){
      const width=door?.96:1.934;
      m.pane(u+sign*(width*.5+.068),door?.452:.636,-.061,width,door?1.876:1.757,colour);
    }
    if(door){
      m.block(u,2.375,.324,3.083,.124,1.017,chalk);
      m.block(u,2.502,.736,3.142,.185,.163,rail,true);
    }else{
      m.block(u,.538,.005,4.244,.087,.235,chalk,true);
    }
  }
}
