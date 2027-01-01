// A candidate row on the west side of the central avenue, Rajin.
// The bearing and lengths come from the mapped walls. The attribution
// of the 2015 photograph, rooms and signs are estimates.
export const row={x:293144.25,z:-519740.5,angle:174.831,y:14.75,lat:42.2509566};
export const portals=[-3.49,3.65];
export const arches=[-21.79,-18.73,-15.67];
export const glazed=[-11.18,-7.76];
export const windows=[0,3.65,7.3,10.95,14.6,18.25];
export const piers=[-24.21,-23.47,-13.99,-13.24,-5.63,-5.04,-1.83,1.82,5.47,9.12,12.77,16.42,20.07,23.98];
export const split=1.82;
export const bays=[
  ...arches.map(x=>[x,2.526,.744,3.653]),
  ...glazed.map(x=>[x,2.734,.859,3.807]),
  [portals[0],2.258,0,3.206],
  ...windows.map(x=>[x,2.718,x===portals[1]?0:.994,3.127]),
  [22.005,2.109,.954,2.92]
];
export const flat={x:293160.78,z:-519696.13,y:12.47,angle:175.784};
export const sill=2.976,storey=2.964;
export const pilaster=x=>[x< -4?.395:.308,x< -13?6.53:x< -4?6.037:x< -1?5.767:x<22?5.31:4.87];

// Rise of the lane beside each entrance. Keep the four landings
// separate on this slope instead of flattening the cross street.
export const landings=[[-1,-6.37,10.627],[-1,12.74,11.904],[1,-12.74,10.263],[1,6.37,11.521]];
