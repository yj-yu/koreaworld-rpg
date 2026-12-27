// Crystallisers beside road 51 at Kwangryang Bay. Coordinates are
// metres along and across the road, with negative v into the pans.
export const west=-123.72,east=133.041,near=-46.18,far=-203.82;
export const crossing=-40.62,line=-97.461,water=1.952,bed=1.8;

// The 10 m cover joins the working ponds to the tidal inlet. Keep
// the existing water shader, including ripples and seasonal ice. Only
// level the working beds on tile -154,-139. Stop before the two bridges
// and the road embankment and leave the shared tile margin unchanged.
export function evaporationBeds(x0,z0,n,heights,cover,wet,site){
  const {x,z,angle}=site,a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  for(let j=5;j<n-5;j++)for(let i=5;i<n-5;i++){
    const dx=x0+10*i-x,dz=z0+10*j-z;
    const u=dx*c+dz*s,v=dz*c-dx*s;
    const d=Math.max(west-u,u-east,far-v,v-near);
    if(d>21)continue;
    const k=j*n+i;
    if(d<=12){
      heights[k]=bed;
      cover[k]=3;
      wet[k]=water;
    }else if(cover[k]===3&&wet[k]>0){
      const w=(21-d)/9;
      heights[k]+=(bed-heights[k])*w;
      wet[k]+=(water-wet[k])*w;
    }
  }
}
