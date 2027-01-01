// The apartment glazing, concrete-framed windows and small office lights
// share the same day and night coordinates. Window rows always span a
// whole number of storeys, including the setbacks below the roof gardens.
const {min,max,round,floor,exp}=Math;
function vary(i,j){
  let h=Math.imul(i+891,0x7feb352d)^Math.imul(j+246,0x846ca68b);
  h=Math.imul(h^(h>>>15),0x45d9f3b);
  return ((h^(h>>>16))>>>0)/4294967296;
}
const tint=(a,k)=>a.map(x=>max(0,min(255,round(x*k))));
const mix=(a,b,k)=>a.map((x,i)=>round(x+k*(b[i]-x)));
const peak=(a,w)=>exp(-a*a/(w*w));

export function dogokGlass(wing){
  const homes=wing==='A'||wing==='B',offices=wing==='C';
  const pale=offices?[217,214,201]:homes?[201,206,195]:[176,167,152];
  const deep=homes?[12,53,55]:[17,33,47];
  const sky=homes?[117,184,175]:[118,156,176];
  const dark=[1,3,6],shift=wing.charCodeAt(0);
  return cell=>{
    // First 18 columns serve the sun rooms. The remaining six carry
    // wall openings, vents and stair landings without interior lights.
    cell('window',0,0,404,404,(u,v,i,j)=>{
      const c=floor(i/16),r=floor(j/20),x=i%16,y=j%20;
      const a=vary(c+shift,r),g=vary(floor((c+r%2)/(offices?5:3))+shift,r+80);
      const plaster=tint(pale,.95+.045*g+.021*a);
      const utility=c>=18;
      const low=utility?4:offices?2:homes?2:4,high=utility?14:offices?17:homes?16:15;
      const jamb=utility?5:offices?2:homes?0:3;
      if(y<low || y>high || x<jamb || x>=16-jamb){
        if(homes && !utility && y>=17 && y<=18)return [tint(deep,.92),dark];
        return [tint(plaster,y===high+1?.68:y===low-1?.91:1),dark];
      }
      if(y===low || x===jamb)return [tint(deep,.71),dark];
      if(y===high || x===15-jamb)return [tint(plaster,.64),dark];
      const balcony=homes && !utility;
      const daylight=.29+.16*a+.23*peak(u-.45,.27)+.21*peak(u-.211,.054)-.11*v;
      let glass=mix(deep,sky,daylight+(x<7?.082:-.054));
      const on=utility?g>.91:g>(offices?.68:.59) && a>.18;
      const warm=offices?g>.91:g>.72;
      let light=on?tint(warm?[245,188,114]:[171,202,220],.52+.46*a):[3,8,11];
      if(y===low+2 && x>4 && x<10)light=tint(light,1.42);
      if(y<low+3+floor(a*5) && a>.71){
        glass=mix(glass,pale,.37);
        light=tint(light,.34);
      }
      if(x>10 && g<.74)light=tint(light,.33);
      if(x===8 && !utility)return [tint(plaster,.46),dark];
      if(balcony && (x===4 || x===12 || y===11))return [tint(pale,.48),dark];
      if(y>11 && balcony)return [tint(glass,.68),tint(light,.24)];
      if(utility && y===9)return [tint(plaster,.63),dark];
      return [glass,light];
    });
  };
}

export function panes(kit,w,left,right,low,top,rows,seed,slot=false,depth=0){
  if(right-left<.21)return;
  const bays=Math.max(1,round((right-left)/(slot?2.99:kit.pitch)));
  const dx=(right-left)/bays,dy=(top-low)/rows;
  const span=slot?6:18;
  // The same height fractions are used for the solid floor edges.
  for(let k=0;k<bays;k+=span){
    const n=min(span,bays-k);
    for(let r=0;r<rows;){
      const j=(r+seed)%20,h=min(rows-r,20-j);
      const i=(slot?18:0)+(k+seed+floor((r+seed)/20)*5)%(span-n+1);
      const uv=kit.uv('window',i/25,(i+n)/25,(j+h)/20,j/20);
      w.surface(left+k*dx,left+(k+n)*dx,top-(r+h)*dy,top-r*dy,depth,uv);
      r+=h;
    }
  }
}
