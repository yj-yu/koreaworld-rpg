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

// Saemangeum's second hall and one end of the covered passage
// turn with the exhibition wing. Work normal to each pair of doors.
const gunsanLength=Math.hypot(1.085,90.741);
function exhibitDoor(s,t=.713,h=.831){
  const c=1.085/gunsanLength,n=90.741/gunsanLength;
  return [56.497+c*s-n*t,102.663-n*s-c*t,-n,-c,h];
}

// The three vestibules face different parts of the curved apron.
// Each door uses the outward normal of the wall behind its lintel.
const osongFrames=[
  [-27.851,60.6487265,-4.826,60.446724],
  [16.834,59.9140684,39.945,58.9794455],
  [61.531,57.764945,84.673,56.0964749],
];
function osongDoor(i,offset){
  const [a,v,b,w]=osongFrames[i],r=Math.hypot(b-a,w-v);
  const u=(b-a)/r,t=(w-v)/r;
  return [(a+b)/2+offset*u-2.809*t,(v+w)/2+offset*t+2.809*u,-t,u,1.137];
}

// The two Busan sites are close enough for a single terrain update.
// In Suwon the opening between the glazed side bays is a through route.
function setecFace(x,z,r,h){
  const a=r*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  return (u,d)=>[x+c*u+s*d,z+s*u-c*d,s,-c,h];
}
const setecHall=setecFace(-94.56,-3.56,Math.atan2(-33.87,-31.34)*180/Math.PI,-.492);
const setecDocks=[
  setecFace(-90.741,11.712,-43.65,.025),
  setecFace(-8.995,-40.51,0,-.276),
  setecFace(72.599,-23.63,45.98,-.059),
];
function doorBank(cx,cz,w,y,dx=0,dz=1){
  return [-.375,-.125,.125,.375].map(t=>[cx+dz*w*t,cz-dx*w*t,dx,dz,y]);
}

await checkCameras({
  'wonju-gymnasium':{
    doors:[-4.474,0,4.474].flatMap(u=>doorBank(u,45.466263,3.864,.376)),
    distance:3.767,
    otherEntrances:[
      {doors:[-11.768,0,11.768].flatMap(v=>doorBank(-42.828283,v,4.421,.376,-1,0)),distance:3.58},
      {doors:[-2.695,2.695].flatMap(v=>doorBank(-42.828283,v,4.781,4.856,-1,0)),distance:3.646},
    ],
    // A short boom can lift under the name. Look both ways below
    // the projecting parapet and the light beside the main sign.
    closeViews:[
      [[1.449,45.466263,0,1,.376],.728,2.046],
      [[4.957,45.466263,0,1,.376],.86,2.37],
      [[-5.923,45.466263,0,1,.376],.7,.759,true],
      [[3.991,45.466263,0,1,.376],.781,1.891,true],
      [[-42.828283,-13.425875,-1,0,.376],.74,3.126,true],
      [[-42.828283,12.320625,-1,0,.376],.86,1.722],
      [[-42.828283,.902125,-1,0,4.856],.86,1.506],
    ],
  },
  'busan-sajik-arena':{
    doors:[11.313,16.184,21.055].flatMap(u=>doorBank(u,48.029,4.043,.691)),
    distance:3.834,
    otherEntrances:[
      {doors:[27.338,32.209].flatMap(v=>doorBank(48.028,v,4.043,-.367,1,0)),distance:3.498},
      {doors:[-27.983,24.955].flatMap(u=>doorBank(u,48.029,4.337,9.011)),distance:3.62},
      {doors:doorBank(48.028,24.413,4.337,9.011,1,0),distance:3.517},
      {doors:doorBank(.317,-48.249,4.337,9.011,0,-1),distance:3.501},
      {doors:doorBank(-48.211,-13.872,4.337,9.011,-1,0),distance:3.426},
      {doors:doorBank(14.484,48.029,4.337,14.771),distance:3.313},
      {doors:doorBank(48.028,17.315,4.337,14.771,1,0),distance:3.483},
    ],
  },
  'samsan-world-gymnasium':{
    doors:[12.798,18.971,25.144,31.317].flatMap(u=>doorBank(u,35.331,4.702,.861)),
    distance:3.847,
    otherEntrances:[
      {doors:[8.221,14.061,19.901].flatMap(v=>doorBank(49.733,v,4.377,.861,1,0)),distance:3.695},
      {doors:doorBank(-13.981,40.738,4.618,.861),distance:3.956},
    ],
  },
  setec:{
    posts:[-3.418,23.698].map(u=>[u,31.419,0,1,0]),
    doors:[6.567,13.713].flatMap(x=>[-1.92525,-.64175,.64175,1.92525].map(u=>[x+u,22.305,0,1,.105])),
    distance:2.652,open:{sky:[.55,.8]},
    otherEntrances:[
      {doors:[-1.94,-.64675,.64675,1.94].map(u=>setecHall(14.707+u,.313)),distance:2.283},
      ...setecDocks.map((f,i)=>({
        doors:[-2.473,0,2.473].map(u=>f([30,7,10.87][i]+u,.345)),distance:2.226,open:{min:2}
      })),
    ],
  },
  'bexco-exhibition-center-2':{
    posts:[-38.58,-25.762,-16.371,18.927].map(u=>[u,44.624,0,1,.343]),
    doors:[-10.284,.917,12.118].flatMap(x=>[-2.391,-.797,.797,2.391].map(u=>[x+u,35.471,0,1,.343])),
    distance:3.914,open:{roof:[.8],passages:[[.917,45.015,0,1,.343]]},
    // At the end of a short boom the lens can rise into the box
    // above a door or meet its lit front before the glass.
    closeViews:[
      [[-12.675,35.471,0,1,.343],.38,1.722],
      [[.12,35.471,0,1,.343],.716,1.938],
      [[11.321,35.471,0,1,.343],.86,1.506],
    ],
    otherEntrances:[
      {doors:[-2.391,-.797,.797,2.391].map(u=>[103.877,10.147+u,1,0,.343]),distance:3.804,open:{sky:[.55],roof:[.8]}},
      {doors:[-2.246,-.748,.748,2.246].map(u=>[22.319+u,47.55,0,1,7.149]),distance:3.611,open:{min:6.65}}
    ],
  },
  'sejong-convention-center':{
    doors:[-16.061,-9.389].flatMap(x=>doorBank(x,17.506,6.022,1.073)),
    distance:3.188,
    otherEntrances:[
      {doors:doorBank(43.374,17.458,5.664,-2.927),distance:3.711},
      {doors:doorBank(-62.211,12.348,6.154,1.073,-1,0),distance:3.385},
      {doors:doorBank(51.773,-23.408,3.774,2.324,0,-1),distance:2.768},
    ],
    closeViews:[
      // Just before the boom lifts under the three projecting lights.
      [[-16.81375,17.506,0,1,1.073],.764,3.018],
      [[-62.211,10.04025,-1,0,1.073],.692,1.722],
      [[45.498,17.458,0,1,-2.927],.716,1.398],
      [[43.374,17.458,0,1,-2.927],.8,1.161],
      [[-16.061,17.506,0,1,1.073],.8,1.085],
      [[-9.389,17.506,0,1,1.073],.8,1.047],
      [[-62.211,12.348,-1,0,1.073],.8,.958],
      [[51.773,-23.408,0,-1,2.324],.8,.973],
    ],
  },
  'gunsan-saemangeum-convention-center': {
    doors:[-1,0,1].flatMap(i=>[-1.924,-.641,.641,1.924]
      .map(d=>[-7.416+i*21.884/3+d,35.888,0,1,.584])),
    distance:4.382,open:{sky:[.55,.8]},
    otherEntrances:[{
      doors:[44.163,49.263].flatMap(s=>[-1.863,-.621,.621,1.863]
        .map(d=>exhibitDoor(s+d))),
      distance:2.786,open:{sky:[.55],roof:[.8]},
    },{
      doors:[-1.173,-.391,.391,1.173].map(d=>[-44.94,13.717+d,-1,0,.584]),
      distance:3.501,
    },{
      // The outer leaves are under 75 cm from the row of posts.
      // Keep a longer camera arm on the centreline of the crossing.
      doors:[-.405,.405].map(d=>[38.856,14.614+d,1,0,.584]),
      distance:4.273,open:{roof:[.55,.8]},
    },{
      doors:[-.393,.393].map(d=>exhibitDoor(gunsanLength-2.732+d,-2.387,.584)),
      distance:4.537,open:{roof:[.55,.8]},
    },{
      doors:[-1.214,1.214].map(d=>[38.856,14.614+d,1,0,.584]),
      distance:4.273,open:{min:3.5,roof:[.55,.8]},
    },{
      doors:[-1.18,1.18].map(d=>exhibitDoor(gunsanLength-2.732+d,-2.387,.584)),
      distance:4.537,open:{min:3.5,roof:[.55,.8]},
    }],
  },
  'gumi-convention-center': {
    doors:[-13.112,-6.746].flatMap(u=>[-2.16,-.72,.72,2.16]
      .map(d=>[u+d,37.157,0,1,.835])),
    // When the arm retracts it also tilts up towards the transom.
    closeViews:[
      [[-8.906,37.157,0,1,.835],.85,1.25],
      [[-4.586,37.157,0,1,.835],.85,2],
      [[-12.392,37.157,0,1,.835],.72,2.5],
      [[-43.104,10.0935,-1,0,7.875],.85,1.75],
      [[43.97,10.0935,1,0,7.875],.85,1.75],
      [[25.66,13.8345,1,0,13.859],.45,1.25],
      [[25.66,34.2455,1,0,13.859],.8,3],
    ],
    distance:4.764,open:{sky:[.55],roof:[.8]},
    otherEntrances:[{
      doors:[-2.1795,-.7265,.7265,2.1795].map(d=>[-43.104,7.914+d,-1,0,7.875]),
      distance:3.984,open:{sky:[.55],roof:[.8]},
    },{
      doors:[-2.1795,-.7265,.7265,2.1795].map(d=>[43.97,7.914+d,1,0,7.875]),
      distance:3.984,open:{sky:[.55],roof:[.8]},
    },{
      doors:[14.366,33.714].flatMap(v=>[-.5315,.5315]
        .map(d=>[25.66,v+d,1,0,13.859])),
      distance:3.382,open:{sky:[.55,.8]},
    }],
  },
  'cheongju-osco': {
    doors:[0,1,2].flatMap(i=>[-6.279,0,6.279].flatMap(c=>
      [-2.1435,-.7145,.7145,2.1435].map(d=>osongDoor(i,c+d)))),
    // Just under the overhang, a rising camera can reach the outer
    // lip without ever crossing the wall behind the doors.
    closeViews:[
      [osongDoor(0,-8.4225),.668,1.506],
      [osongDoor(1,.7145),.716,1.398],
      [osongDoor(2,8.4225),.86,1.83],
      [[-69.787875,11.93,0,1,7.817],.572,1.506],
      [[-48.383895,25.469,0,1,1.137],.86,3.126],
      [[33.703,-46.126,0,-1,.30109],.878,3.126],
    ],
    distance:2.416,open:{sky:[.55,.8]},
    otherEntrances:[{
      doors:[-6.135,0,6.135].flatMap(c=>[-2.044125,-.681375,.681375,2.044125]
        .map(d=>[-71.832+c+d,11.93,0,1,7.817])),
      distance:3.751,
    },{
      doors:[-2.072625,-.690875,.690875,2.072625]
        .map(d=>[-47.69302+d,25.469,0,1,1.137]),
      distance:4.397,open:{sky:[.55,.8]},
    },{
      // In the shutter recess the loading drive falls 33 mm per metre.
      doors:[0,1,2].flatMap(i=>[-2.411,0,2.411].map(d=>
        [-33.447+134.3*(i+.5)/3+d,-46.126,0,-1,.354748])),
      open:{sky:[.55,.8]},
    }],
  },
  'suwon-messe': {
    doors:[-18.045,18.045].flatMap(u=>[-2.377,2.377].flatMap(c=>
      [-1.61175,-.53725,.53725,1.61175].map(d=>[u+c+d,48.627,0,1,.682]))),
    // The first two rays go up under the lintel. The last
    // grazes the strip light on the outside of the side canopy.
    closeViews:[
      [[17.27975,48.627,0,1,.682],.524,1.506],
      [[61.224,43.205,1,0,.682],.836,1.074],
      [[-61.404,45.073,-1,0,.682],.812,2.694],
    ],
    distance:2.363,open:{sky:[.55,.8]},
    otherEntrances:[{
      doors:[[-61.404,-1],[61.224,1]].flatMap(([u,n])=>
        [-1.401,-.467,.467,1.401].map(v=>[u,43.672+v,n,0,.682])),
      distance:2.392,open:{sky:[.55,.8]},
    }],
  },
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
  'gwangyang-city-hall': {
    doors:Array.from({length:6},(_,i)=>[.719+(i-2.5)*5.619/6,9.569,0,1,.937]),
    distance:4.811,open:{roof:[.55,.8]},
    otherEntrances:[[-53.631,12.857,3.791],[46.176,12.346,3.819]].map(([u,v,width])=>({
      doors:Array.from({length:4},(_,i)=>[u+(i-1.5)*width/4,v,0,1,.937]),
      // At a pace and a half from these shallower canopies a rising
      // camera looks into open sky.
      distance:4.763,open:{sky:[.55,.8]},
    })),
    // A steep turn can pass above the canopy and strike the raised
    // trim under an upper window. Also try each inner corner on foot.
    closeViews:[
      [[45.032326,12.346,.223023,.974813,.937],.791566,4.720303],
      [[-54.746644,12.857,-.103432,.994636,.937],.7873,4.704094],
      [[-2.301806,9.569,-.391124,.920338,.937],.601868,4.778198],
      [[3.730983,9.569,.382022,.924153,.937],.062402,4.806739],
    ],
    posts:[
      [-2.402,31.897,0,-1,.937],[3.84,31.897,0,-1,.937],
      [-61.589,13.174,0,1,.937],[-58.633,13.023,0,1,.937],
    ],
  },
  'chuncheon-city-hall': {
    doors:Array.from({length:6},(_,i)=>[-2.328+(i-2.5)*7.341/6,29.184,0,1,.812]),
    distance:4.579,
    open:{passages:[-1.611,6.831,18.039].map(v=>[31.332,v,0,1,.812])},
    otherEntrances:[{
      doors:Array.from({length:4},(_,i)=>[52.369+(i-1.5)*5.747/4,-18.601,0,1,.812]),
      distance:4.386,open:{roof:[.8]},
    }],
    // At both ends of the entrance the return wall used to cut
    // through the boom as the player turned towards the door.
    closeViews:[
      [[-5.807387,29.184,-.264214,.964464,.812],.200311,1.921108],
      [[1.416307,29.184,.107626,.994191,.812],.102338,1.871937],
      [[-5.936425,29.184,-.211716,.977331,.812],.691724,4.514708],
      [[1.15284,29.184,.253928,.967223,.812],.532648,4.574411],
    ],
    posts:[
      [37.718,4.417,0,1,.812],[37.718,12.35,0,1,.812],
      [-18.757,74.283,0,-1,-.438],[-18.757,77.793,0,1,-.554],
      [43.638,-14.899,0,1,.812],[61.1,-14.899,0,1,.812],
    ],
  },
  'wonju-city-hall': {
    doors:Array.from({length:6},(_,i)=>[18.143+(i-2.5)*8.137/6,22.416,0,1,1.874]),
    distance:6.047,open:{roof:[.55,.8]},
    otherEntrances:[{
      doors:Array.from({length:8},(_,i)=>[-51.344+(i-3.5)*11.479/8,28.8773,0,1,1.874]),
      distance:4.764,open:{roof:[.8]},
    }],
    // A camera aimed just off the middle of a door used to pass
    // through the vertical bars above the lettering.
    closeViews:[
      [[16.73836,22.416,-.32403,.946047,1.874],.518152,5.70972],
      [[-49.93656,28.8773,0,1,1.874],.8,3.132],
      [[-55.67606,28.8773,0,1,1.874],.8,4.764],
      // The urns beside the outermost doors must leave both jambs clear.
      [[-57.05606,28.8773,0,1,1.874],.12,1.5],
      [[-45.63194,28.8773,0,1,1.874],.12,1.5],
      [[-57.0464,28.8773,-.395225,.918584,1.874],.74172,1.69148],
      [[-45.63957,28.8773,.389019,.92123,1.874],.34694,1.70974],
    ],
    posts:[-1,1].flatMap(s=>[
      [18.143+s*5.912,41.115,0,1,.623],
      [-51.344+s*6.79,29.2093,0,1,1.874],
    ]),
  },
  'jecheon-city-hall': {
    doors:Array.from({length:4},(_,i)=>[3.592+(i-1.5)*2.089,11.911,0,1,1.926]),
    distance:5.13,open:{roof:[.55,.8]},
    otherEntrances:[{
      doors:Array.from({length:4},(_,i)=>[-25.319+(i-1.5)*1.1345,14.267,0,1,1.926]),
      // The lower ray clears the shorter awning. Both raised rays
      // meet the curved glass behind the leading edge.
      distance:3.562,open:{roof:[.743,.8]},
    }],
    posts:[-1,1].flatMap(s=>[
      [3.592+s*4.979,18.271,0,1,1.926],
      [-25.319+s*3.361,18.542,0,1,1.926],
    ]),
  },
  'dangjin-city-hall': {
    doors:Array.from({length:4},(_,i)=>[-41.877+(i-1.5)*1.5585,-6.468,0,1,1.46]),
    distance:5.013,
    open:{
      roof:[.55,.8],
      passages:[14.567,15.74,17.061].map(u=>[u,3.719,0,1,1.46]),
    },
    otherEntrances:[{
      doors:Array.from({length:4},(_,i)=>[-7.913+(i-1.5)*1.5105,69.049,0,1,1.46]),
      distance:4.671,open:{roof:[.55,.8]},
    }],
    // When the camera lifts on its short arm, check the pane above
    // the main door and the underside of the lower council canopy.
    closeViews:[
      [[-43.851,-6.468,Math.sin(.40517),Math.cos(.40517),1.46],.7995,2.503],
      [[-9.58,69.049,Math.sin(.27294),Math.cos(.27294),1.46],.6858,1.67],
    ],
    posts:[-1,1].flatMap(s=>[
      [-41.877+s*5.38,.325,0,1,1.46],
      [-7.913+s*4.396,73.168,0,1,1.46],
      [-7.913+s*12.622,71.173,0,1,1.46],
    ]),
  },
  'jinju-city-hall': {
    doors:Array.from({length:4},(_,i)=>[4.1+(i-1.5)*1.3395,11.117,0,1,1.026]),
    distance:4.93,open:{roof:[.55,.8]},
    otherEntrances:[{
      // Stand on the chord below the council hall, inside the drum.
      doors:Array.from({length:4},(_,i)=>[
        86.369+(i-1.5)*8.006*Math.sin(Math.PI/24),3.1+16.012*Math.cos(Math.PI/24),0,1,1.026]),
      distance:4.211,
    }],
    // Look back across the two outside jambs, where the flat chord
    // meets the raised drum. The shallow eave leaves the court open.
    closeViews:[-1,1].map(s=>[
      [86.369+s*2.173,18.975,-s*Math.sin(.388),Math.cos(.388),1.026],.749,2.182]),
    posts:[-1,1].flatMap(s=>[
      [4.1+s*3.97,17.799,0,1,1.026],
      [86.369+s*(17.859*Math.sin(Math.PI/24)+1.021),2.779+17.859*Math.cos(Math.PI/24),0,1,1.026],
    ]),
  },
  'gunsan-city-hall': {
    doors:Array.from({length:4},(_,i)=>[.426+(i-1.5)*1.5625,-19.312,0,-1,1.087]),
    distance:4.864,open:{roof:[.55,.8]},
    otherEntrances:[{
      doors:Array.from({length:4},(_,i)=>[.371+(i-1.5)*1.5625,21.151,0,1,1.087]),
      distance:4.477,
    },{
      doors:Array.from({length:4},(_,i)=>[-43.383,-1.957+(i-1.5)*1.5625,-1,0,1.087]),
      distance:3.613,
    }],
  },
  'gangneung-city-hall': {
    doors:[2.694,4.248,5.804,7.353].map(u=>[u,-23.734,0,-1,.682]),
    distance:5.421,open:{roof:[.55,.8]},
    otherEntrances:[{
      doors:[-6.152,-4.604,-3.056,-1.508].map(v=>[82.214,v,1,0,.682]),
      distance:4.556,
    }],
  },
  'busan-museum-of-art': {
    // APEC-ro has two banks of leaves under the five luminous bands.
    doors:[-13.059,-11.508,-9.958,-8.407,-3.932,-2.374,-.816,.742]
      .map(u=>[u,-39.675,0,-1,.638]),
    distance:4.814,open:{roof:[.55,.8]},
    // Looking up at an angle reaches the window uprights above each side door.
    closeViews:[
      [[-18.613,-1.229539,-.924305,-.381654,.638],.794848,3.668155],
      [[18.192,.674095,.926442,.376438,.638],.794341,3.3037],
    ],
    otherEntrances:[{
      doors:[-1.366,.203,1.772,3.341].map(v=>[-18.613,v,-1,0,.638]),
      distance:4.342,
    },{
      doors:[-3.623,-2.026,-.429,1.168].map(v=>[18.192,v,1,0,.638]),
      distance:4.556,
    }],
  },
  'cheonan-arts-center': {
    // The doors of the big hall follow two straight chords, not the
    // outer face of the curved balcony above them.
    doors:[5,6].flatMap(i=>{
      const r=155.824,half=46.751*Math.PI/(16*360);
      const a=-162.675*Math.PI/180+half*(2*i+1),c=Math.cos(a),s=Math.sin(a);
      const u=122.74+c*r*Math.cos(half),v=53.98+s*r*Math.cos(half);
      return [-.75,-.25,.25,.75].map(k=>{
        const t=k*r*Math.sin(half);
        return [u-s*t,v+c*t,c,s,.864];
      });
    }),
    // The outer leaves look past the edge of a round column.
    distance:3.68,open:{min:3.39},
    otherEntrances:[{
      doors:[-46.461,-44.734,-43.008,-41.281].map(u=>[u,28.142,0,1,.965]),
      distance:2.441,open:{min:3.27,passages:[[-31.465,36.844,0,1,.965]]},
    },{
      doors:[[-79.442,-9.337],[-79.262,-11.181],[-79.082,-13.024],[-78.901,-14.867]]
        .map(([u,v])=>[u,v,-.995259,-.097264,-6.474]),
      distance:2.96,
    }],
  },
  'geoje-arts-center': {
    doors:[15.16,16.42,17.68,18.94].map(v=>[73.95,v,1,0,.34]), distance:4.54,
    otherEntrances:[{
      doors:[7.25,8.51,9.77,11.03].map(v=>[29.72,v,1,0,24.82]), distance:4.84,
    },{
      doors:[-18.55,-17.29,-16.03,-14.77].map(v=>[16.38,v,1,0,24.82]), distance:4.24,
    }],
  },
  'gwangju-museum-of-art': {
    // The main drum projects beyond the flat leaves on either side.
    doors:[[-4.728,32.342],[-2.243,33.925],[-1.896,33.971],[-1.394,33.891]]
      .map(([u,v])=>[u,v,0,1,2.738]),
    distance:3.445,open:{passages:[[15.724,20.867,0,1,2.738]]},
    otherEntrances:[{
      // At the narrow leaf the camera draws in beside a diagonal brace.
      doors:[[.042,32.342,0,1,2.738]],distance:3.445,open:{min:4.51,roof:[.58,.83]},
    },{
      doors:[22.627,24.316,25.528,26.979,28.078].map(u=>[u,-68.909,0,1,1.692]),
      distance:2.729,
    }],
    posts:[[-7.84,37.596,1,0,2.738],[12.386,37.596,-1,0,2.738],
      [19.389,23.146,-1,0,2.738],[1.222,37.481,-1,0,2.738],
      [19.264,-34.193,1,0,1.939],[19.264,-32.647,1,0,1.939]],
  },
  'jinju-rhee-seundja': {
    // Both views used to graze the underside of a lamp when the boom
    // lifted. One is outside the angled entrance, one is in the passage.
    closeViews:[
      [[-1.195722698,-1.883214106,.730340465,.683083308,1.032],.260244992,1.62199102],
      [[-.093,-11.892124664,.926363658,-.376630286,1.032],.507281101,2.15121938],
    ],
    // The acute corner of the upper window is open on the floor below.
    doors:[2.049,2.427,3.672,4.651].map(v=>[-2.75,v,1,0,1.032]),
    distance:3.945,open:{passages:[[3.127,-7.753,0,1,1.032]]},
    otherEntrances:[{
      doors:[.17,.37,.5,.63,.83].map(t=>{
        const l=Math.hypot(2.657,6.285),u=6.285/l,v=2.657/l;
        return [-.149-2.657*t+.056*u,-4.503+6.285*t+.056*v,u,v,1.032];
      }),
      // The outside view brushes the east wing at the first leaf.
      distance:3.956,open:{min:6.6},
    },{
      doors:[-12.421,-11.852,-11.407].map(v=>[-.093,v,1,0,1.032]),
      distance:2.913,open:{min:4.34,roof:[.55,.8]},
    },{
      doors:[-15.782,-14.531,-13.637,-12.371].map(v=>[11.145,v,1,0,4.182]),
      distance:4.27,
    }],
    posts:[1.017,5.371].flatMap(u=>[-5.333,-9.727,-14.073,-18.421].map(v=>[u,v,u<3?1:-1,0,1.032])),
  },
  'namdo-sori-hall': {
    prefetch:['jeonnam-provincial-library'],
    // Both lintel corners project over the paired leaves.
    closeViews:[
      [[-2.69475,26.764,.158310749,.987389339,1.183],.6752,1.68048148],
      [[3.4520907,26.764,.33287072,.94297247,1.183],.754093568,1.51295638],
    ],
    // Both bay centres keep the complete 7 m view. Near a jamb the
    // camera starts easing in within 1.35 m of either column.
    doors:[-2.033,2.033].map(u=>[u,26.764,0,1,1.183]),
    distance:6.373,open:{roof:[.55,.8],passages:[[-3.304,28.766,1,0,1.183]]},
    otherEntrances:[{
      doors:[-2.781,-1.289,1.289,2.781].map(u=>[u,26.764,0,1,1.183]),
      distance:6.373,open:{min:5.5,roof:[.55,.8]},
    }],
    posts:[-4.066,0,4.066].flatMap(u=>[30.685,34.343].map(v=>[u,v,u<0?-1:1,0,1.183])),
  },
  'jeonnam-provincial-library': {
    // Both diagonal approaches used to look just inside the lamps
    // under the stone hood at the top of the turn.
    closeViews:[
      [[-1.217616,15.382,.215847,.976427,.814],.742093,2.820695],
      [[1.047977,15.382,.302616,.953113,.814],.738399,2.783727],
    ],
    // Look back from the stone canopy, then from the park under the
    // pitched solar panels. Test the clear strip between the south piers.
    doors:[-3.482,-2.509,-1.536,-.563,.564,1.537,2.51,3.483].map(u=>[u,15.382,0,1,.814]),
    distance:5.412,open:{roof:[.55,.8]},
    posts:[-5.331,5.331].flatMap(u=>[-1,1].map(s=>[u,s*16.314,0,s,.814])),
    otherEntrances:[{
      doors:[-3.482,-2.509,-1.536,-.563,.564,1.537,2.51,3.483].map(u=>[u,-15.382,0,-1,.814]),
      distance:6.21,open:{roof:[.55,.8],passages:[[-32.451,-20.591,1,0,.814]]},
    }],
  },
  'hadong-arts-center': {
    doors:[-1.653,-.551,.551,1.653].map(t=>[t-.354,12.214,0,1,.412]),
    distance:4.343,
    // The boom rises under each canopy when the player backs up
    // diagonally. Check both ground floor lobbies and the terrace.
    closeViews:[
      [[-.808643,12.214,-.090588,.995889,.412],.657229,2.021282],
      [[-13.988587,8.391,.208353,.978054,.412],.663369,1.8972],
      [[6.8301,1.263,-.085723,.996319,5.06],.378376,1.582356],
      [[7.536,1.263,0,1,5.06],.4,2.3595],
    ],
    posts:[[-4.883,14.968,0,1,.412],[4.014,14.968,0,1,.412],
      ...[7.252,18.972,30.692].map(u=>[u,15.413,0,1,.412])],
    otherEntrances:[{
      doors:[-24.008,-13.912].flatMap(u=>[-1.653,-.551,.551,1.653].map(t=>[u+t,8.391,0,1,.412])),
      distance:4.113,
    },{
      doors:[6.311,7.536].map(u=>[u,1.263,0,1,5.06]),distance:3.219,
    },{
      doors:[-1.997,-.892,.199,1.301].map(u=>[u,12.208,0,1,5.06]),distance:2.974,
    }],
  },
  'suncheon-arts-center': {
    doors: [2.884,3.56,4.238].map(u=>[u,18.021,0,1,1.642]),
    distance:4.635,open:{roof:[.8]},
    // Approach the two piers behind planters from the open bay.
    posts:[...[-11.24,-5.32].map(u=>[u,25.176,1,0,1.642]),
      ...[.6,6.52,12.44].map(u=>[u,25.176,0,1,1.642])],
    otherEntrances:[{
      // The front posts shorten the boom to about 6.22 m at the
      // two outer leaves. The central three views retain all 7 m.
      doors: [2.01,5.113].map(u=>[u,18.021,0,1,1.642]),
      distance:4.635,open:{min:6.2,roof:[.8]},
    },{
      doors:[-3.286,-2.36,-1.434,8.554,9.48,10.406].map(u=>[u,18.021,0,1,1.642]),
      distance:4.665,
    }],
    closeViews:[-3.67,-2.36,-1.048,8.178,9.48,10.774].flatMap(u=>
      [.12,.28,.55].map(pitch=>[[u,18.021,0,1,1.642],pitch,5.782])),
  },
  'hanam-arts-center': {
    // A diagonal look back at the last exhibition door grazed the
    // stone pier behind the player's shoulder.
    closeViews:[-1,1].map(k=>[
      [20.21+k*3.75,-25.687,k*.327,Math.sqrt(1-.327**2),.32],.22,4.05
    ]),
    doors:[-10.27,-.57].flatMap(x=>[-3.07,-1.842,-.614,.614,1.842,3.07].map(dx=>{
      const u=x+dx,c=Math.cos(1.0795),s=Math.sin(1.0795);
      return [-46.91+c*u+s*26.892,-11.76-s*u+c*26.892,s,c,.32];
    })),
    distance:4.88,
    otherEntrances:[{
      doors:[-3.07,-1.842,-.614,.614,1.842,3.07].map(dx=>[20.21+dx,-25.687,0,1,.32]), distance:4.19,
    },{
      doors:[-3.07,-1.842,-.614,.614,1.842,3.07].map(dx=>[31.87+dx,27.286,0,-1,.32]), distance:4.96,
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
