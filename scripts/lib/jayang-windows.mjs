// One room gets the same sill and mullions on both halves of the
// texture. The right half carries light only behind unshaded glass.
// The repeated floor textures are shifted at storey boundaries to
// avoid a repeating sequence of lit apartments across the elevation.
const {min,max,round,floor,imul}=Math;
const black=[0,0,0];
const shade=(a,m)=>a.map(c=>min(255,max(0,round(c*m))));
const mix=(a,b,m)=>a.map((v,i)=>round(v+(b[i]-v)*m));

export const columns=20,levels=18;
export function starWindows(wing){
  const seed=wing.charCodeAt(0);
  const rand=(i,j)=>{
    let k=imul(i+seed*13,374761393)+imul(j+11,668265263);
    k=imul(k^(k>>>13),1274126177);
    return ((k^(k>>>16))>>>0)/4294967296;
  };
  return cell=>{
    cell('obstruction',0,396,24,16,()=>[[190,52,38],[252,34,21]]);
    cell('flats',0,0,columns*21+4,levels*21+4,(u,v,i,j)=>{
      const x=i%21,y=j%21,a=floor(i/21),b=floor(j/21);
      const window=rand(a,b);
      const unit=rand(floor(a/2),b+levels);
      const blue=a>=10&&a<13,slit=a>=13&&a<16,wide=a>=16;
      // A small square tile joint crosses the spandrel below the
      // window. The two jambs return into the reveal at different depths.
      const base=blue?[158,166,174]:slit?[209,208,201]:[224,224,220];
      const seam=(x%7===0||y%7===0);
      const tile=shade(base,(seam?.904:1)*(.973+.046*rand(floor(i/7),floor(j/7))));
      if(slit&&x<8){
        if(x===0||x===7)return [[141,151,157],black];
        if(y<3||y>17)return [tile,black];
        return [y===3||y===17?[144,149,151]:shade([47,61,72],y%2?.76:1.35),black];
      }
      const l=slit?10:blue||wide?1:3,r=slit?19:blue||wide?20:18;
      const t=wide?2:blue?3:5,low=blue?17:wide?18:16;
      if(x<l||x>=r||y<t||y>=low){
        return [y===low&&x>=l&&x<r?shade(tile,.67):tile,black];
      }
      const mullion=slit?14:blue?13:10;
      const split=x===mullion||(!slit&&!blue&&x===mullion-1)||wide&&(x===5||x===15);
      const frame=split||x===l||x===r-1||y===low-1||y===t||y===low-4;
      if(frame)return [shade(blue?[113,138,152]:[213,216,212],y===t?.62:x===l?.78:.97),black];
      const k=rand(a+(x<mullion?0:89),b+3);
      const blind=y<t+1+floor((low-t-1)*k**5);
      const dark=window<.18;
      const tint=dark?[51,69,86]:blue?[69,108,134]:[81,116,142];
      const pane=(.86+.31*window)*(y<t+4?.78:y>low-4?.91:1);
      let day=shade(tint,pane+.087*Math.sin(u*24+v*7));
      if(blind)day=mix(day,[175,185,190],.62);
      if(y===t+1&&k>.54)day=shade(day,.7);
      const lit=unit>.57&&window>.1&&k>.11;
      const night=lit?shade(unit>.72?[250,198,133]:[183,207,227],
        (.56+.43*window)*(blind?.46:y===t+1?1.16:y>low-4?.41:.88)):[4,9,14];
      return [day,night];
    });
  };
}
