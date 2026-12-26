// The left half is diffuse colour. The right half emits light through
// the same panes, keeping the frames and curtains in the same locations.
import { displayAtlas } from './myeong-retail.mjs';
const {floor,round,min,max,abs}=Math;
const tint=(rgb,t)=>rgb.map(c=>max(0,min(255,round(c*t))));
const mix=(a,b,t)=>a.map((v,i)=>round(v+(b[i]-v)*t));
const dim=[3,4,5],ivory=[211,204,184],bronze=[142,96,61];
export function salt(i,j){
  let n=Math.imul(i+31,2631727)+Math.imul(j+5,132721);
  n=Math.imul(n^(n>>>14),17352791);
  return ((n^(n>>>15))>>>0)/4294967296;
}

export function superiumAtlas(north){
  const atlas=displayAtlas(256,256),{cell}=atlas;
  // Eight room layouts with slender side sashes, low crossbars, blinds,
  // reflected roofs and the shadows of curtain folds. The same flat is
  // lit across adjacent sashes while its neighbours may be asleep.
  for(let n=0;n<8;n++){
    const on=n===1||n===4||n===6;
    cell('flat'+n,(n%4)*64,floor(n/4)*47,64,47,(u,v,i,j)=>{
      const split=n%2?.47:.53, end=u<.18||u>.82, sill=end?.54:.71;
      const bar=min(abs(u-split),abs(u-.18),abs(u-.82));
      const edge=min(u,1-u)<.025||min(v,1-v)<.03;
      if(edge||bar<.016||abs(v-sill)<.022){
        const lit=bar<.009||edge;
        return [lit?[182,183,171]:[111,119,116],on?[61,52,39]:dim];
      }
      const side=u<split?0:1, shade=salt(n,side), tilt=bar<.047;
      const curtain=n===4||shade>.63||end&&n===6;
      const blind=n===3||v<.1+.18*salt(n,4);
      const cut=u<.32?.38:u<.63?.62:.46;
      let day=mix([134,157,162],[51,65,70],.17+.51*v+.22*shade);
      if(v>cut+.18*u)day=mix(day,[43,50,53],.23);
      if(n%3===1&&abs(v-u*.6-.21)<.115)day=mix(day,[193,189,170],.34);
      if(curtain)day=mix(day,[202,192,167],.42+.165*(i%5)/5);
      if(blind)day=mix(day,ivory,.16+.12*(j%2));
      const warm=n===6?[212,225,213]:[253,216,162];
      const intensity=(.97-v*.36)*(curtain?.78+.12*(i%5)/5:1)*(blind?.57:1);
      return [tint(day,tilt?.72:.94+.09*shade),on?tint(warm,intensity):[5,9,12]];
    });
  }
  // Mullioned glazing with a back wall, gridded transom, sliding leaves
  // and lit shelves. Keep all lettering on the game's own shop panels.
  for(let n=0;n<4;n++)cell('shop'+n,64*n,94,64,72,(u,v,i,j)=>{
    const x=u*4%1,rail=min(x,1-x)<.069||v<.036||v>.958;
    const cross=n===2?min(v*3%1,1-v*3%1)<.04:abs(v-.26)<.019;
    const steel=n===2?[49,51,51]:[71,77,74];
    if(rail||cross)return [steel,dim];
    const k=floor(u*4);
    const shade=salt(n+6,k);
    const gloss=abs(u+.27*v-.59)<.12;
    const room=n===2?[56,48,40]:[27,41,47];
    const transom=v<.26, strip=v>.13&&v<.17&&x>.12&&x<.83;
    const shelf=(n===0||n===3)&&v>.58&&v<.89&&(j%8<2||i%4===0);
    const pane=mix(room,n===2?[167,145,111]:[129,153,161],.19+.29*(1-v)+.17*shade+(gloss?.2:0));
    const hue=n===0?[216,224,206]:[235,196,137];
    const night=tint(hue,(n===2?.52:n===1?.35:.7)*(transom?.63:1)*(.6+.35*shade-.17*v));
    return [strip&&n!==1?[205,196,160]:tint(pane,shelf?.71:1),
      strip&&n!==1?[254,237,184]:tint(night,shelf?.34:1)];
  });
  const stone=north?[213,201,171]:[213,204,187];
  // Two joint patterns for the pale upper panels and the smaller,
  // mixed grey masonry around the tall punched openings of the shops.
  for(const [n,[name,base]] of [
    ['wall',stone],['tile',[164,161,149]],['dark',[83,87,87]],['pave',[124,128,120]],
  ].entries())cell(name,64*n,166,64,52,(u,v,i,j)=>{
    const a=name==='wall'?3:5,b=name==='wall'?2:4,x=u*a%1,y=v*b%1;
    const seam=min(x,1-x)<.031||min(y,1-y)<.037;
    const colour=salt(floor(u*a),floor(v*b)+n*6),grain=salt(i,j);
    const value=(name==='wall'?.977+.039*colour:.896+.155*colour)+.024*(grain-.5);
    return [tint(base,value*(seam?(name==='wall'?.916:.818):v<.05?.932:1)),dim];
  });
  cell('slats',0,218,56,38,(u,v)=>[tint(bronze,v*8%1<.35?.49:1.24),dim]);
  cell('vent',56,218,48,38,(u,v)=>[tint([93,100,101],v*10%1<.5?.46:1.13),dim]);
  const inks={
    buff:stone,ash:[191,189,178],chalk:[224,220,202],shadow:[119,114,102],
    steel:[104,115,116],ink:[38,43,46],gold:[200,132,63],copper:bronze,
    caramel:[233,166,87],rust:[175,79,54],slate:[108,116,118],paper:[196,199,188],
    frame:[62,72,75],leaf:[76,106,49],fern:[113,141,70],pine:[47,74,47],
    lamp:[244,224,175],mint:[138,162,151],cap:[144,145,134],liner:[54,48,42],
  };
  Object.entries(inks).forEach(([k,c],i)=>cell(k,104+(i%10)*15,218+floor(i/10)*19,15,19,
    ()=>[c,k==='lamp'?[247,202,127]:dim]));
  return atlas;
}
