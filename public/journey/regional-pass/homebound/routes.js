// Trip sketches for the family game, not map pins or turn by turn guidance.
// Each row ends in estimated free-flow minutes and peak delay, not live data.
export const routes = [
  {
    id:'busan', goal:['부산','Busan'], meet:13*60, stages:[
      ['서울','Seoul',48,60],
      ['안성','Anseong',30,45],
      ['천안','Cheonan',50,35],
      ['대전','Daejeon',62,23],
      ['김천','Gimcheon',38,25],
      ['대구','Daegu',67,38]
    ]
  },
  {
    id:'gangneung', goal:['강릉','Gangneung'], meet:11*60, stages:[
      ['서울','Seoul',35,48],
      ['광주(경기)','Gwangju, Gyeonggi',25,34],
      ['이천','Icheon',19,25],
      ['여주','Yeoju',28,22],
      ['원주','Wonju',36,18],
      ['평창','Pyeongchang',39,31]
    ]
  },
  {
    id:'gwangju', goal:['광주','Gwangju'], meet:12*60, stages:[
      ['서울','Seoul',45,55],
      ['안성','Anseong',29,40],
      ['천안','Cheonan',30,27],
      ['공주','Gongju',35,16],
      ['논산','Nonsan',48,25],
      ['정읍','Jeongeup',36,29]
    ]
  }
];

export const departures = [240, 345, 450];

export function clock(minutes) {
  const pad = value => String(value).padStart(2,'0');
  return pad(Math.floor(minutes/60)%24)+':'+pad(minutes%60);
}

// A wave of outbound traffic moves away from Seoul through the morning.
// Sample at the middle of a free-flow traversal so even a long leg near
// the shoulder of the peak still experiences some of the congestion.
export function forecast(route,index,time) {
  const [, ,base,peak] = route.stages[index];
  const elapsed = route.stages.slice(0,index).reduce((n,row)=>n+row[2],0);
  const crest = 8*60 + elapsed*1.08;
  const intensity = Math.max(0,1-Math.abs(time+base/2-crest)/185);
  const queue = Math.round(peak*intensity);
  const local = Math.ceil(base*1.31+4+queue*0.12);
  return {
    express:{minutes:base+queue, delay:queue, bends:0},
    local:{minutes:local, delay:Math.round(queue*0.12), bends:6}
  };
}
