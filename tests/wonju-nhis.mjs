import {checkCivic} from './helpers/civic-landmark.mjs';
await checkCivic({
  id:'wonju-nhis',x:88982,z:26836,ry:1.4101,h:115,dem:174.22,fallback:190.44,
  hidden:[4,4,13],clearance:18,pathClearance:6.2,
  check({wall,roof,floor,walk,sight}){
    for(let z=65;z>=26;z--)wall(-2,z,1.48,false);
    wall(0,24,1.7,true);
    wall(0,29,1.7,false);
    wall(0,29,5.1,true);
    for(let z=60;z>=-32;z--)wall(-27,z,1.7,false);
    wall(-27,-21,14,true);
    wall(24,22,2,false);
    wall(24,22,11,true);
    wall(-43,49,2,true);
    wall(-52,49,2,false);
    wall(-71,0,9,true);
    wall(-71,0,12,false);
    // Walk the long way in from the gate, across both changes of
    // gradient, and back out. Test the landing against the meshes.
    const route=[[-49.5,75.9],[-49.5,38.21],[-2,38.21],[-2,27.28]];
    const grade=(u,v)=>{
      const rise=u< -4.5?(-u-4.5)*.02:0;
      const end=u< -40?68:64;
      const h=v<=40?.104+v*.018:v<=end?.824+(v-40)*.023:
        u< -40?1.468-(v-68)*.12:1.376-(v-64)*.082;
      return h+rise;
    };
    walk(route,grade);
    walk([[-2,74.9],[-2,64],[-2,40],[-2,27.28]],grade);
    for(const v of [63.7,64.2,66,73,74.9])roof?.(-2,v,grade(-2,v),.052);
    walk([[-49.5,64],[-49.5,53],[-45.85,53],[-45.85,51.79]],grade);
    wall(-45.85,51.39,3.16,true);
    wall(-1.69,25.32,2.61,true);
    wall(-1.69,25.5,2.61,false);
    if(sight) {
      for(const u of [-2,-1.69])sight(u,26,.81,Math.PI);
      for(let i=0;i<8;i++){
        sight(-2,25.5,.81,i*Math.PI/4);
        sight(-46.82,51.79,grade(-46.82,51.79),i*Math.PI/4);
      }
      if(sight(-2,27.28,grade(-2,27.28),0,.8)>3.58)throw Error('camera above the canopy');
      if(sight(-2,26,.81,0)<6.99)throw Error('forecourt view blocked');
    }
    wall(-35,55.3,2.07,true);
    wall(-35,53.19,3.9,true);
    roof?.(-35,53.19,4.02,.1);
    roof?.(-45.85,53,grade(-45.85,53),.056);
    // Heights measured on the detailed terrain relative to the tower
    // pivot. The last sample uses the offline terrain at the verge.
    for(const [u,v,y,base] of [[-49,55,2.059,1.86],[-50.9,67,2.373,2.219],
      [-32,38,1.338,1.085],[-13.32,62,1.506,1.293],[-2,62,1.33,1.053],[-49.5,75.9,1.42,1.35]]){
      const h=floor?.(u,v,y);
      if(h!==undefined&&h<=base)throw Error('Buried path at '+[u,v]);
      roof?.(u,v,y,.061);
    }
    floor?.(-2,26,.81);
    floor?.(-2,26.9,.695);
    roof?.(0,-10,115);
    roof?.(-27,-21,19.87);
    roof?.(-71,0,10.31,.25);
    roof?.(47,22,21.63);
    roof?.(-43,49,6.15);
  },
});
