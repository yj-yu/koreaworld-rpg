// The twins pair narrow and wide windows in light stone. The studios
// have small three-light windows and separate vents. Paint the identical
// openings on both halves to keep the stone dark at night.
const {round,floor,exp,min,max}=Math;
function mix(a,b,t){
  return a.map((v,i)=>min(255,max(0,round(v*(1-t)+t*b[i]))));
}
const shadow=[2,5,6],metal=[97,103,102],stone=[228,225,217];
function noise(i,j){
  const a=Math.imul(i+107,39551)^Math.imul(j+83,306823);
  const b=Math.imul(a^(a>>>11),33091373);
  return ((b^(b>>>15))>>>0)/4294967296;
}

export const facade=twin=>cell=>{
  const rows=twin?35:21,pitch=twin?11:18;
  cell('rooms',0,0,404,rows*pitch+4,(u,v,i,j)=>{
    const bay=floor(i/20),row=floor(j/pitch);
    const x=i%20,y=j%pitch;
    const narrow=twin&&bay%2===1;
    const l=narrow?5:3,r=19-l,head=twin?2:4,sill=twin?8:13;
    const key=noise(bay,row),shade=noise(bay+156,row);
    if(x<l||x>r||y<head||y>sill){
      // Joint lines only cross the solid areas. A pair of vents
      // sits to the side of alternate windows on the studios.
      if(!twin&&bay%2===0&&x===0&&(y===6||y===9))return [metal,shadow];
      const seam=x===0||y===0||x===10||(!twin&&y===9);
      return [mix(stone,metal,(seam?.16:0)+.045*noise(bay,87)),shadow];
    }
    if(y===head||x===l)return [[63,72,74],shadow];
    if(y===sill)return [[148,156,155],shadow];
    if(x===r||x===7||x===13&&!narrow||(!twin&&y===10&&x!==9&&x!==10&&x!==11))
      return [metal,shadow];
    const reflect=exp(-((u-.32)**2)/.006)+.4*exp(-((u-.73)**2)/.014);
    const room=mix(twin?[16,40,64]:[43,63,66],twin?[114,180,206]:[179,213,199],
      .43-.22*v+.19*reflect+.24*shade);
    const veil=(y-head)/(sill-head)<.64*noise(bay,row+11);
    const h=x<8?0:1;
    const open=key>(twin?.65:.62);
    const yellow=noise(bay+38,row);
    const lamp=yellow>.7?[180,215,207]:[255,191,121];
    const night=open?mix(shadow,lamp,(veil?.18:.33)+.57*noise(bay+h,row+56)):[7,16,20];
    if(y===head+1)return [mix(room,[32,38,37],.31),mix(shadow,night,.57)];
    if(veil)return [mix(room,[222,212,196],.17+.2*yellow),night];
    return [room,night];
  });
  // Three glazed floors occupy the vertical strip between the apartment
  // windows and the return of the office kit. Keep ceilings at the slabs.
  cell('retail',404,0,20,148,(u,v,i,j)=>{
    const y=j%48;
    if(i===0||y===0||y===7||y===39)return [[77,88,93],shadow];
    if(y<5||y>=41)return [twin?[38,47,62]:[116,102,97],shadow];
    const light=(i===3||i===11)&&(y===11||y===12);
    const wash=exp(-((u-.4)**2)/.1);
    const day=mix(twin?[18,53,86]:[48,68,71],twin?[92,163,209]:[176,206,195],
      .37+.14*wash+.31*(1-y/48)-.11*v);
    return [light?mix(day,stone,.64):day,light?[255,222,174]:
      mix([43,36,28],[208,171,113],.73-.45*y/48+.14*wash)];
  });
  cell('tile',0,390,404,22,(u,v,i,j)=>{
    const grout=i%20===0||j===0,light=grout?.53:.042*noise(floor(i/20),12);
    return [mix(twin?[138,84,70]:[200,196,190],metal,light),shadow];
  });
};
