// Each 12 by 16 bay has day glass on the left half of the atlas
// and the matching occupied room on the right. The last eight bays
// are recessed openings, used independently at the ends of a wall.
const {floor,min,max,round,exp}=Math;
const clamp=v=>min(255,max(0,round(v)));
const tone=(a,t)=>a.map(v=>clamp(v*t));
const mix=(a,b,t)=>a.map((v,i)=>clamp(v+(b[i]-v)*t));
const dark=[2,3,6],quiet=[7,11,15];
function noise(x,y){
  const a=Math.imul(x+113,3013381)^Math.imul(y+71,8389201);
  const t=Math.imul(a^(a>>>11),1103515245);
  return ((t^(t>>>17))>>>0)/4294967296;
}

export function sowolGlass(wing){
  const home=wing==='W'||wing==='E',gate=wing==='G',blue=wing==='L';
  const deep=blue?[10,34,74]:home?[25,43,67]:gate?[23,34,47]:[14,44,77];
  const sky=blue?[82,137,186]:gate?[127,145,157]:[137,172,197];
  const stone=gate?[218,216,210]:blue?[188,200,199]:home?[200,151,132]:[212,208,197];
  const seed=wing.charCodeAt(0)*137;
  return cell=>cell('office',0,0,412,404,(u,v,i,j)=>{
    const x=i%12,y=j%16,r=floor(j/16),c=floor(i/12),inset=c>=26;
    const n=noise(c+seed,r),room=noise(floor(c/(home?3:4)),r+seed);
    const first=gate?4:blue?1:home?3:1,last=gate?11:blue?14:home?12:14;
    const m=inset?home?2:3:!home&&!blue&&!gate?1:0;
    if(y<first||y>last||x<m||x>=12-m){
      const cut=y===0||y===last+1||x===0&&m;
      const bevel=y===first-1||x===m-1||x===12-m;
      const factor=cut?blue?.76:.84:bevel?1.04:1;
      const fill=home&&!inset?[119,119,119]:stone;
      return [tone(fill,(.942+.067*room+.028*n)*factor),dark];
    }
    const angle=u+.013*(n-.5);
    const sx=floor(angle*8);
    const highlight=exp(-((angle-.387)**2)/.016)+.37*exp(-((angle-.51)**2)/.00081);
    const depth=angle<.15?.44:angle<.23?.72:angle<.57?.57:angle<.69?.49:.68;
    const opposite=v>depth?.17+.06*noise(sx,4)+.037*(j%7>3):0;
    let day=mix(deep,sky,.26+.22*highlight+.14*n+.29*(.73-v)-opposite);
    let night=room>(home?.53:.66)&&n>.085?tone(home||n>.62?[255,196,130]:[178,206,227],.67+.31*n):quiet;
    if(y<first+1+floor(n**3*(last-first))){
      day=mix(day,stone,blue?.14:.27);
      night=tone(night,.36);
    }
    if(y===first+2&&x>m+1&&x<10-m)night=tone(night,1.47);
    if(home&&x>7&&n<.59)night=tone(night,.41);
    if(x===m||y===last)return [tone(day,.58),dark];
    if(x===11-m||y===first)return [mix(day,stone,blue?.23:.36),tone(night,.52)];
    if((home||inset)&&x===6||blue&&y===12)return [tone(day,.73),tone(night,.39)];
    return [day,night];
  });
}
