// Thirty-two floors above eight levels of hotel, lobby and retail.
// The repeated blind and lamp pattern belongs to a suite, not a whole floor.
const {floor,exp,round}=Math;
const shade=(a,v)=>a.map(n=>Math.min(255,round(n*v)));
const mix=(a,b,t)=>a.map((n,i)=>round(n*(1-t)+b[i]*t));
const black=[1,2,3],bronze=[93,67,37],gold=[211,179,122],sky=[191,193,164];
function random(x,y){
  let a=Math.imul(x+631,0x22a8e4af)^Math.imul(y+873,0x6fc1e331);
  a=Math.imul(a^(a>>>16),0x75c41f5b);
  return ((a^(a>>>15))>>>0)/4294967296;
}
export function presidentGlass(seed){
  return cell=>{
    cell('gilt',0,0,420,324,(u,v,i,j)=>{
      const col=floor(i/13),row=floor(j/10);
      const x=i%13,y=j%10;
      const bay=random(floor(col/3)+seed,row),pane=random(col,row+seed);
      const band=.30*exp(-((u-.33)**2)/.016)+.19*exp(-((u-.8)**2)/.011);
      // Residents call the real towers golden, so the tint stays. Each sash stands
      // a little out of true and mirrors a lighter or darker piece of sky (estimated).
      const tilt=random(col+97,row*3+seed),dark=tilt<.34?.46:tilt<.62?.74:1;
      const gloss=(band+.25+.28*(1-v)+.1*pane)*dark;
      let panel=mix([50,47,39],sky,gloss);
      if(v>.67+.17*random(floor(u*9),seed))panel=shade(panel,.68);
      if(col%4===0)panel=mix(panel,gold,.22);
      let night=bay>.55&&pane>.12?
        shade(bay>.77?[243,194,120]:[193,201,197],.6+.4*pane):black;
      if(y===0)return [mix(panel,gold,.79),black];
      if(y===9||x===0)return [shade(bronze,.71),black];
      if(x===1||y===7)return [shade(panel,.56),shade(night,.16)];
      if(y===8)return [mix(panel,bronze,.33),black];
      if(x===12)return [mix(panel,gold,.7),shade(night,.38)];
      if(y===1||y<6*pane**4){
        panel=mix(panel,[214,204,184],y===1?.2:.34);
        night=shade(night,.34);
      }
      return [panel,night];
    });
    cell('hotel',0,324,388,88,(u,v,i,j)=>{
      const x=i%16,y=j%14;
      const bay=random(floor(i/16)+seed,floor(j/14));
      if(y<4)return [y===0?[91,90,81]:[201,203,195],black];
      if(x===0||y===4||y===13)return [[52,56,51],black];
      if(x===1||x===15)return [gold,black];
      const day=mix([41,56,60],[141,185,193],.65-.26*v+.21*bay);
      if(x===8)return [shade(day,.48),black];
      if(x<3+bay*4)return [mix(day,[205,195,174],.62),black];
      return [day,bay>.61?[207,173,118]:black];
    });
  };
}
