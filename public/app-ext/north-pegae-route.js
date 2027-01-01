// OSM 202491787, a pair of seats per hanger. Distances in metres.
// The plan runs uphill from the lower wheel. Support positions between
// mapped points and cable levels are estimated from the game's relief.
export const way={radius:1.916,speed:2.14,count:46,stops:[
  [0,0,-.62,3.245],[-7.6,-.08,-.08,3.245],[-25,-.28,1.07,8.7],
  [-88,-.99,5.03,15.68],[-153,-1.72,11.07,21.71],
  [-219,-2.46,17.71,28.38],[-302.67,-3.4,27.98,39.75],
  [-349,-3.31,38.72,50.29],[-403,-3.19,56.56,68.21],
  [-462,-3.07,80.9,93.36],[-532,-2.93,107.42,120.35],
  [-602,-2.78,135.05,148.09],[-665,-2.65,163.04,175.17],
  [-727.59,-2.52,187.04,198.47],[-769,-1.12,198.24,209.18],
  [-791,-.38,201.53,207.29],[-802.47,0,203.25,207.29]
]};

// Boarding floors are raised above the terrain at each wheel.
export const decks=[[0,0,.255,1],[-802.47,0,204.3,-1]];

export function operating(season,hour,lat,y){
  const now=Date.now(),weather=globalThis.__game?.weather;
  const bare=(typeof season==='function'?season(now,lat,y):season)?.k==='bare';
  const snow=bare&&(weather?.snowLine?.(now,lat,128.307)??9999)+94<=1397;
  return snow&&hour>=8&&hour<17&&weather?.mode!=='storm'&&weather?.mode!=='rain';
}
