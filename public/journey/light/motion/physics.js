// Distances in metres, times in seconds. One impact on a level floor.
// The chosen take ends before the second impact. Horizontal speed is
// constant, so consecutive frames have evenly spaced horizontal positions.
const g=9.81;
export function projectile(height,vertical,restitution) {
  const speed=Math.sqrt(vertical**2+2*g*height);
  const impact=(vertical+speed)/g;
  const rise=speed*restitution;
  const end=impact+2*rise/g;
  function at(time) {
    const t=Math.max(0,Math.min(end,time));
    const after=t-impact;
    return {
      x:2*t,
      y:Math.max(0,after<0 ? height+vertical*t-g*t*t/2 : rise*after-g*after*after/2),
      vy:after<0?vertical-g*t:rise-g*after
    };
  }
  const apex=Math.max(height+(vertical>0?vertical**2/(2*g):0),rise**2/(2*g));
  return {impact,end,apex,at};
}
export const films=[
  [1.5,1,0.82,[2,1,0,3]],
  [2,0,0.7,[1,3,0,2]],
  [1.2,3,0.6,[3,4,2,0,1]],
  [2,-1,0.9,[4,2,0,1,3]],
  [1.8,2,0.55,[1,2,5,3,4,0]],
  [1,4,0.8,[4,2,1,0,5,3]],
  [2.5,-2,0.75,[5,3,2,6,1,0,4]],
  [1.7,2,0.85,[6,1,5,0,7,4,3,2]]
];

export function strip(level) {
  const [height,vertical,restitution,order]=films[level];
  const flight=projectile(height,vertical,restitution);
  const count=order.length;
  const frames=order.map(i=>{
    const time=i*flight.end/(count-1);
    return {time,...flight.at(time)};
  });
  return {frames,flight,count,solution:order.map((_,i)=>order.indexOf(i))};
}

// The viewer cannot tell adjacent identical spokes apart. Use signed
// nearest displacement in units of one spacing. Exactly half a step is
// ambiguous rather than consistently forward or backward.
export function sample(spokes,rpm,fps) {
  const step=rpm*spokes/(60*fps);
  const rem=step-Math.floor(step);
  const tie=Math.abs(rem-0.5)<1e-9;
  const shift=tie?null:step-Math.round(step);
  const apparent=tie?null:shift*60*fps/spokes;
  return {step,shift,apparent};
}

export const wheels=[
  // spoke count, desired apparent rpm, camera and motor choices
  [4,0,[8,12,16],[60,90,120]],
  [6,-10,[8,10,12],[60,70,100]],
  [5,12,[8,9,10],[60,84,108]],
  [8,-15,[10,12,15],[90,60,120]],
  [10,0,[8,10,12],[66,96,114]],
  [12,10,[8,12,18],[80,100,125]],
  [6,-20,[6,8,10],[120,100,150]],
  [8,15,[8,12,16],[90,135,195]]
];

export function wheel(level) {
  const [spokes,goal,rates,motors]=wheels[level];
  const table=[];
  for(const fps of rates) for(const rpm of motors) {
    const result=sample(spokes,rpm,fps);
    const match=result.apparent!==null&&Math.abs(result.apparent-goal)<1e-7;
    table.push({fps,rpm,result,match});
  }
  return {spokes,goal,rates,motors,table};
}

const patterns=[
  [1,1,0,2,6],
  [1,2,0,3,10],
  [2,1,Math.PI/2,1,9],
  [1,3,0,5,15],
  [3,2,Math.PI/4,2,13],
  [2,3,0,7,19],
  [3,4,Math.PI/3,3,21],
  [4,5,Math.PI/4,10,23]
];
export const ticks=24;

// Two sinusoidal drives on perpendicular axes move a point source.
// A period is 24 time steps. Hue follows time and the diagram includes
// distinct end markers so a self-crossing trace is still readable.
export function sweep(level) {
  const [a,b,phase,open,close]=patterns[level];
  function at(tick) {
    const u=2*Math.PI*tick/ticks;
    return {x:Math.cos(a*u+phase),y:Math.sin(b*u)};
  }
  return {a,b,phase,open,close,at};
}
