// These GLBs use the same triangle range at all detail levels.
import {Vector3} from 'three';
import {toLocal} from '../scripts/lib/modern-kit.mjs';
import {landmarkSight} from './helpers/landmark-sight.mjs';
import {checkCameras} from './lib/door-camera.mjs';

async function readSingleRange(id){
  const {intersections}=await landmarkSight(id);
  return (x,y,z,a,b,c)=>intersections(new Vector3(x,y,z),new Vector3(x+a,y+b,z+c))[0]??Infinity;
}

// In Sokcho the main lobby and side door follow different walls.
function mountainWall(a,b,d){
  const [x,z]=toLocal(...a,2.0944),[X,Z]=toLocal(...b,2.0944);
  const h=Math.hypot(X-x,Z-z),c=(X-x)/h,s=(Z-z)/h;
  return u=>[x+u*c-d*s,z+u*s+d*c,-s,c,.564];
}
const lobbyDoor=mountainWall([30.24,3.87],[23.9,-10.25],.31);
const sideDoor=mountainWall([22.79,11.01],[21.64,4.21],.075);

// Outward normal of the glazed return on the Gyeongju north wing.
function northDoor(u){
  const L=Math.hypot(3.73,1.76),dx=-1.76/L,dz=3.73/L;
  return [-54.035+dz*u,-105.7-dx*u,dx,dz,2.32];
}

function lowerDoor(u){
  const r=Math.SQRT1_2;
  return [13.22-u*r,-10.53-u*r,r,-r,-.768];
}

// The two Busan sites are close enough for a single terrain update.
// In Suwon the opening between the glazed side bays is a through route.
await checkCameras({
  'bupyeong-arts-center': {
    closeViews:[
      [[20.184,3.867,1,0,1.324],.55,2.686],
      [[20.184,2.64,1,0,1.324],.645,3.45],
      [[34.68,12.52,-1,0,1.324],.776,3.55],
    ],
    doors:[-5.528,0,5.528].flatMap(u=>[-1.266,-.422,.422,1.266].map(dx=>{
      const t=1/Math.hypot(1,.15);
      return [-.46+(u+dx)*t,39.245-(u+dx)*.15*t,.15*t,t,2.8];
    })),
    distance:4.73,
    otherEntrances:[{
      doors:[2.121,13.53].flatMap(v=>[-1.266,-.422,.422,1.266].flatMap(dx=>[
        [20.184,v+dx,1,0,1.324],[34.68,v+dx,-1,0,1.324],
      ])),
      distance:3.872,
    }],
  },
  'gunsan-arts-center': {
    doors:[[-21.972,46.51],[-15.6,46.51],[-9.228,46.51],[41.023,41.706],[46.845,41.706]]
      .flatMap(([u,v])=>[-1.347,-.449,.449,1.347].map(i=>[u+i,v,0,1,.744])),
    distance:3.88,
  },
  'cheongju-arts-center': {
    closeViews:[[[.34-1.2585,32.12,0,1,1.638],.55,4.69]],
    doors:[-14.3,-6.98,.34].flatMap(u=>[-1.2585,-.4195,.4195,1.2585].map(x=>[u+x,32.12,0,1,1.638])),
    distance:4.69,
    // Sight along the arcade first. Looking straight in would meet
    // the glazing behind it before the column footprints load.
    posts:[[-10.64,35.814,1,0,1.638],
      ...[-17.96,-10.64,-3.32,4].map(u=>[u,35.814,0,1,1.638])],
  },
  'seogwipo-arts-center': {
    closeViews:[
      [[-16.2,8.944,-1,0,1.91],.8,2.905],
      [[-16.2,7.557,-1,0,1.91],.55,4.31],
    ],
    doors: Array.from({length:6},(_,i)=>[-29+(i-2.5)*1.154,1.981,0,1,1.91]),
    distance:4.68,
    otherEntrances:[{
      doors:Array.from({length:4},(_,i)=>[-16.2,7.46+(i-1.5)*1.154,-1,0,1.91]),
      distance:4.31,
    }],
  },
  'gwangju-science': {
    doors: [...[2.41,4.49,6.57].map(u=>[u,65.837,0,1,.35]),
      [4.49,65.837,.28,.96,.35]], distance:4.41,
  },
  'incheon-childrens-science': {
    closeViews: [
      [[30.854,1.42,1,0,1.334],.4,1.5],
      [[30.854,1.653,1,0,1.334],.68,3.155],
      [[30.854,1.653,1,0,1.334],.55,4.81],
    ],
    doors: [...[-1.88,-.46,.714,1.9].map(v=>[30.854,v,1,0,1.334]),
      [30.854,-.46,.96,-.28,1.334]], distance:4.81, open:{roof:[.8]},
  },
  'busan-un-peace': {
    closeViews: [[[4.79,20.43,0,1,1.18],.68,1.5]],
    doors: [5.48,6.413,7.66].map(u=>[u,20.43,0,1,1.18]), distance:4.1, open:{roof:[.8]},
  },
  'busan-mobilization-museum': {
    closeViews: [5.323,9.607].flatMap(x=>[
      [[x,55.38,0,1,3.21],.4,1.5],
      [[x,55.38,0,1,3.21],.28,2.51],
    ]),
    doors: [...[6.013,6.981,7.949,8.917].map(u=>[u,55.38,0,1,3.21]),
      [7.949,55.38,-.28,.96,3.21]], distance:3.52,
  },
  'suwon-agriculture': {
    closeViews: [
      [[15.387,47.327,0,1,.66],.68,2.855],
      [[15.387,47.327,0,1,.66],.8,1.5],
    ],
    doors: [15.14,25.62].map(u=>[u,47.327,0,1,.66]), distance:4.21,
    open:{roof:[.8],passages:[[20.395,47.327,0,1,.66],[20.395,-39.367,0,-1,1.70]]},
    posts:[13.43,27.36].map(u=>[u,52.46,0,1,.62]),
  },
  'wonju-hira': {
    doors: [10.44,12.81,15.18].map(u=>[u,17.03,0,1,.76]), distance:4.54, open:{roof:[.8]},
    posts:[[7.65,21.21,0,1,.76],[19.8,24.59,0,1,.76]]
  },
  'gyeongju-khnp': {
    doors: [35.57,40.13,44.69].map(u=>[u,16.31,0,1,.43]), distance:4.05,
    posts: [31.27,48.94].map(u=>[u,22.42,0,1,.43]), open:{roof:[.8]},
    otherEntrances:[{doors:[-.88,0,.88].map(northDoor),distance:3.3}],
    // The lintel projects beyond the transoms below the canopy lights.
    closeViews: [[northDoor(0),.68,1.5],[[35.57,16.31,0,1,.43],.669,2.88]],
  },
  'eumseong-kgs': {
    doors: [-22.4085,-17.8085,-13.2085].map(u=>[u,18.46,0,1,.7]),
    distance:4.3, open:{roof:[.8]},
    otherEntrances:[{
      // The northern loading doors open directly onto sloping terrain.
      // Sample the ground at 1.5 m on detailed, fast and offline terrain.
      doors:[[-75.67,-.109,-.593,-.016],[-71.93,.055,-.372,.173]]
        .flatMap(([u,...levels])=>levels.map(y=>[u,-77.51,0,-1,y])),
      distance:2.88,
    }],
  },
  'daejeon-hanbat-library': {
    doors: [-3.864,-2.12,-.376].map(u=>[u,4.16,0,1,1.944]), distance:2.9,
    // The auditorium opens under the barrel roof on the far side of the court.
    otherEntrances:[{
      doors:[24.824,26.7,28.576].map(v=>[16.56,v,-1,0,.774]),
      distance:5.1, open:{roof:[.8]},
    }],
  },
  'hongseong-library': {
    doors: [-2.68,1.2,5.08].map(u=>[u,-22.6,0,-1,.869]), distance:4.6,
    otherEntrances:[{
      doors:[-25.51,-22.04].map(u=>[u,-27.15,0,1,1.654]), distance:2.18,
    }],
  },
  'jeju-art-museum': {
    closeViews:[
      [[-7.07,26.08,0,1,2.77],.785,4.44],
      [[-6.895,26.08,0,1,2.77],.78,1.7],
    ],
    doors: [-2.196,-.732,0,.732,2.196].map(x=>[-7.09+x,26.08,0,1,2.77]),
    distance:4.6,
    // Full extension outside the 1.35 m corner easing zone. Walks
    // within this zone on both edges are in jeju-art-museum.mjs.
    open:{passages:[-8.85,-7.09,-5.33].map(x=>[x,47.22,0,1,2.77])},
    // Use the middle blade for the delayed load check. The shop
    // already blocks a seven metre view behind the northernmost one.
    posts:[-10.5,-17.32,-24.14,-3.68,3.14].map(x=>[x,47.98,0,1,2.606]),
  },
  'jeonbuk-art-museum': {
    closeViews: [
      [[29.4,32.27,0,1,1.16],.68,1.5],
      [[-45.18,18.64,0,1,3.51],.68,1.5],
    ],
    doors: [-2.619,-1.9125,-.6375,0,.6375,1.9125,2.619].map(x=>[29.4+x,32.27,0,1,1.16]),
    distance:4.6,
    open:{passages:[[-54,15.55,0,1,3.96],[13.5,15.51,1,0,3.93],[.89,15.51,-1,0,3.93]]},
    otherEntrances:[{
      doors: [-2.619,-1.9125,-.6375,0,.6375,1.9125,2.619].map(x=>[-45.18+x,18.64,0,1,3.51]),
      distance:4.6,
    }],
    posts:[[-3.37,18.22,.6,.8,3.51],[16.88,18.22,-.6,.8,3.49]],
  },
  'gyeongnam-art-museum': {
    closeViews:[[[-4.785,7.65,0,1,1.14],.793,1.625]],
    doors: [-10.04,-6.75,-3.46].flatMap(u=>[-.738,0,.738].map(k=>[u+k,7.65,0,1,1.14])),
    distance:4.6,
    open:{roof:[.8], passages:[48.95,55,61.4].map(u=>[u,6,0,1,0])},
    posts:[[-13.96,11.26,.8,.6,1.14],[.436,11.26,-.8,.6,1.14]],
  },
  'gyeongbuk-library': {
    closeViews:[[[-2.323,-18.45,0,-1,1.18],.639,1.706]],
    doors: [-5.46,-2.2,1.06].flatMap(u=>[-.73,0,.73].map(k=>[u+k,-18.45,0,-1,1.18])),
    distance:4.6,
    otherEntrances:[{
      doors: [-16.22,-13.82].flatMap(u=>[-.57,0,.57].map(k=>[u+k,-18.45,0,-1,5.86])),
      distance:3.07,
    }],
  },
  'chuncheon-animation-museum': {
    closeViews:[
      [[-1.231,7.287,.28,.96,1.973],.46,2.14],
      [[0.453,7.29,0,1,1.973],.538,2.214],
    ],
    doors:[...[-3.433,-1.971,-.509,.953].map(u=>[u,7.29,0,1,1.973]),
      [-1.24,7.29,.28,.96,1.973]], distance:4.27,open:{roof:[.8]},
  },
  'jinju-copyright-museum': {
    doors: [-6.86,-5.48,-4.1,-2.72].map(v=>[46.76,v,1,0,1.54]), distance:4.78,
    otherEntrances:[{
      doors:[-3.555,-2.425].map(v=>[-38.39,v,-1,0,5.882]), distance:3.14,
    }],
  },
  'paju-folk-archive': {
    doors: [-1,0,1].flatMap(k=>[-.82,0,.82].map(q=>[2.39+k*4.29+q,20.91,0,1,2.33])),
    posts:[[-6.73,26.22,0,1,2.33],[11.51,26.22,0,1,2.33]],
    distance:4.68,
  },
  'ulsan-library': {
    // Stand opposite the frame, handles and centres of all six leaves.
    doors: [-11.35,-8.09,-4.83].flatMap(u=>
      [-1.494,-.728,-.208,0,.208,.728,1.494].map(k=>[u+k,17.53,0,1,.342])),
    distance:4.6,
  },
  'yeosu-yeulmaru': {
    doors: [-18.34,18.34].map(d=>[19.61+d,35.51,0,1,5.31]),
    // Top landing of the stair between the two lower entrances.
    otherEntrances:[{
      doors:[3,7,11].map(i=>[19.61-9.11+18.22*i/14,-118.34,0,1,33.56]), distance:3.1,
    }],
  },
  'jeju-nexon-museum': {
    // From this position the opposite courtyard wall is just 2.86 m away.
    doors: [-6.96,-6.19,-5.42].map(u=>[u,16.1,0,1,.524]), open:{min:2.6,roof:[.8]},
    otherEntrances:[{doors:[-.73,0,.73].map(lowerDoor),distance:3.8,open:{roof:[.8]}}],
    closeViews: [
      ...[-1.42,1.42].map(u=>[lowerDoor(u),.4,1.5]),
      [lowerDoor(-.08),.68,2.25],[lowerDoor(-1.29),.77,2.18],
    ],
  },
  'sokcho-mountain-museum': {
    doors: [9.68,10.99,12.27].map(lobbyDoor), distance:4.1,
    otherEntrances:[{
      doors:[.58,1.76,2.88].map(sideDoor), distance:4.1,
    }],
    closeViews: [
      [sideDoor(-.11),.55,4.1],[sideDoor(2.88),.8,2.8],
      [sideDoor(.009),.67,3.725],
    ],
  },
}, {readSingleRange});
