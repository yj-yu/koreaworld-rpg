// Narrow open rack at right angles to the tiled wall. Paint both sides
// of each plate separately so the lettering reads from either direction.
const blue=0x245482,red=0x9e3230,steel=0x5e554a,tube=0x3e4648;
export function sign(m,x,b){
  const c=b+.89;
  m.block(x,3.05,b+.085,.17,5.91,.185,0x41566a,true);
  for(const h of [3.24,4.085,5.088,5.78,6.79,7.452,8.842]){
    m.block(x,h,c,.067,.043,1.59,tube,true);
    m.block(x,h-.042,b+.169,.216,.135,.134,steel,true);
  }
  for(const s of [-.78,-.512,.512,.78])m.block(x,3.24,c+s,.042,5.63,.041,steel,true);
  for(const h of [3.24,7.452])m.block(x,h,c,.05,h>6?1.405:.86,.032,steel,true);
  m.hit(x,c,.154,1.66,8.96,3.05);
  function plate(y,h){
    m.block(x,y,c,.094,h,1.015,0xb7a78b,true);
    m.block(x,y+.03,c,.127,h-.06,.961,0xf0e7d2,true);
  }
  plate(4.104,.984);
  plate(5.799,.984);
  plate(7.477,1.278);
  for(const dir of [1,-1]){
    function glyph(y,width,height,col){
      const v=(u,j)=>[x+.081*dir,y-j*height,c+dir*(.5-u)*width];
      return (i,j,w,h)=>m.face([v(i,j),v(i,j+h),v(i+w,j+h),v(i+w,j)],col,true);
    }
    function oval(cy,rx,ry,r){
      const at=(a,b,k)=>{
        const t=k*Math.PI/6;
        return [x+.081*dir,cy+b*Math.sin(t),c+dir*a*Math.cos(t)];
      };
      for(let i=0;i<12;i++)m.face([at(rx,ry,i),at(rx-r,ry-r,i),
        at(rx-r,ry-r,i+1),at(rx,ry,i+1)],blue,true);
    }
    // 수양
    const top=glyph(8.67,.78,.5,blue);
    top(.412,0,.176,.19);
    top(.214,.14,.572,.15);
    top(.04,.259,.28,.14);
    top(.68,.259,.28,.14);
    top(0,.557,1,.159);
    top(.427,.715,.146,.285);
    const lower=glyph(8.111,.78,.535,blue);
    oval(7.971,.207,.123,.067);
    lower(.81,0,.092,.525);
    lower(.902,.07,.09,.108);
    lower(.902,.32,.09,.113);
    oval(7.697,.228,.121,.061);
    // 리
    const middle=glyph(6.666,.756,.741,red);
    middle(.824,0,.176,1);
    middle(.01,.04,.579,.16);
    middle(.42,.2,.169,.22);
    middle(.01,.42,.579,.16);
    middle(.01,.58,.169,.22);
    middle(.01,.8,.614,.167);
    // 발
    const low=glyph(4.987,.79,.774,red);
    low(.024,0,.144,.468);
    low(.468,0,.144,.468);
    low(.168,.117,.3,.106);
    low(.168,.36,.3,.108);
    low(.738,0,.144,.526);
    low(.882,.17,.121,.119);
    low(.11,.546,.772,.094);
    low(.717,.64,.165,.082);
    low(.11,.722,.772,.092);
    low(.11,.814,.168,.086);
    low(.11,.9,.784,.1);
  }
}
