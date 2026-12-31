// A regular hexagon fitted to the rounded corners of OSM way
// 53302964. The entrance spans the northwest facet. All six walls
// share the roof rim and the projecting band between the two levels.
export const hall={x:-109196.76,z:-164425.67,y:8.5,angle:151.5};
export const radius=20.884,half=radius/Math.sqrt(3);
export const rose=0xe2c8c3,shade=0xbda4a3,coping=0xf0dcd4;
export const glass=0x415161,steel=0x5a5052,stone=0x736769;
export const sides=[-1,1];
export const clock=[0,8.169,21.727,1.417];
export const match=({h,k,hEst,flags,pts})=>hEst&&k===0&&flags===28&&h===9.5&&
  pts.length===26&&Math.abs(pts[0]+109218.398)<.045&&Math.abs(pts[1]+164436.406)<.045;
