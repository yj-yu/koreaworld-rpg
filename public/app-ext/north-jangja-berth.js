// Local coordinates follow the long facade of Inpung Health
// Complex. Water is at 276 m. Leave room for a pair of gangways
// between the paved landing and the straight side of the hull.
export const bank={x:-34388,z:-377343,angle:-129.83,y:285.5};
export const water=-9.5,deck=-7.804,upper=deck+3.18,roof=upper+3.07;
export const high=.056,lip=39.82,step=.365,drop=(high-deck)/48;
export const rest=1.75,run=12*step+rest,end=lip+4*run-rest;
export const stairs=[-24.94,39.41],half=2.798;
export const side=[-1,1],bridges=[4.34,23.11];
export const pivot=73.19,beam=4.78;
export const stations=[
  [-12.26,2.824],[-11.726,4.09],[-10.482,4.673],[-8.124,beam],
  [28.306,beam],[30.754,4.574],[33.167,3.921],[35.11,2.875],
  [36.497,1.428],[37.436,.468],[37.72,.141]
];
export function width(u){
  if(u<stations[0][0]||u>stations.at(-1)[0])return 0;
  for(let i=1;i<stations.length;i++){
    const [a,b]=stations[i-1],[c,d]=stations[i];
    if(u<=c)return b+(d-b)*(u-a)/(c-a);
  }
}

// Only this estimated riverfront box is a candidate. Keep other
// shops in this cell on the ordinary frontage path.
export const mapped=({pts,hEst,flags,k,h})=>hEst&&flags===12&&k===1&&h===16&&
  pts.length===8&&Math.abs(pts[0]+34379.602)<.047&&Math.abs(pts[1]+377401)<.046&&
  Math.abs(pts[4]+34351.801)<.046&&Math.abs(pts[5]+377387)<.046;
