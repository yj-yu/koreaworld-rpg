import {frame} from './north-kimchaek-kit.js';
import {rod,ring} from './north-moorings.js';
import {rings} from './north-arm-poses.js';
import {checks,biscuit} from './north-mart-ink.js';

const rail=0x365a59,iron=0x565c58,paint=0x4f7d75,wood=0x956447;
export const barrow=-13.78,track=7.483;

export function* handcart(k,{ground,stop}){
  // Both wheels meet the sloping paving. Place the handle stay
  // separately so a support never hovers above the slope.
  const y=.032+ground(barrow,track);
  const frameAt=frame(k,[barrow,y,track]);
  const {box}=frameAt;
  const strut=(a,b,d,color)=>rod(frameAt,a,b,d,color);
  stop(barrow,track,1.52,.93,y,1.273+y);
  stop(barrow-.997,track,.626,.527,y+.269,y+.958);
  strut([0,.339,-.497],[0,.339,.497],.041,iron);
  for(const s of [-1,1]){
    const v=.428*s;
    const h=.371+ground(barrow,track+v)-y;
    ring(frameAt,0,h,v,.305,.034);
    ring(frameAt,0,h,v,.271,.017);
    box(0,h,v,.108,.086,.13,iron);
    for(let i=0;i<18;i++){
      const a=Math.PI*i/9;
      strut([0,h,v+s*(i%2 ? .029 : -.029)],[.272*Math.cos(a),h+.272*Math.sin(a),v],
        .005,0xb1b0a4);
    }
    const z=s*.239;
    box(.052,.407,z,1.447,.084,.067,rail);
    strut([.027,.436,z],[-1.139,.878,z],.033,paint);
    strut([-1.139,.878,z],[-1.332,.919,z],.042,0x252925);
    const h0=.031+ground(barrow-.641,track+z)-y;
    strut([-.637,h0,z],[-.497,.633,z],.031,rail);
    box(-.641,h0+.016,z,.097,.034,.106,iron);
    box(.047,.594,s*.332,1.483,.243,.048,wood);
    for(const x of [-.631,.04,.72]){
      box(x,.622,s*.368,.046,.374,.044,rail);
      box(x,.691,s*.394,.023,.021,.008,0xaba698);
    }
    box(.047,.787,s*.338,1.463,.063,.062,paint);
    yield;
  }
  box(.045,.457,0,1.466,.064,.701,0x986a48);
  for(const x of [-.654,.759])box(x,.613,0,.06,.289,.673,wood);
  box(-.359,.675,0,.473,.36,.534,0xb49462);
  for(let i=0;i<4;i++){
    box(-.36,.882+i*.048,.032*i,.46,.051,.324,0xffffff,i===3?checks:biscuit);
  }
  box(-.432,.995,.051,.034,.173,.411,0xd5cbb2);
  // Nested basins with a pale lip. The top one holds paper bundles.
  const u=.321;
  for(let i=0;i<3;i++){
    const h=.505+i*.086;
    rings(frameAt,[[u,h,0,.18,.18],[u,h+.214,0,.284,.284,0x8a3025],
      [u,h+.288,0,.319,.319,0xc44835],[u,h+.314,0,.324,.324,0xfaf2da],
      [u,h+.293,0,.295,.295,0xede9d5],[u,h+.19,0,.178,.178,0xd5d2c5]],13);
  }
  for(let j=0;j<8;j++){
    const a=2.4*j,r=.214*Math.sqrt(j/8);
    const q=frame(frameAt,[u+Math.cos(a)*r,.938+.016*(j%3),Math.sin(a)*r],j*71,j*.046,.249);
    q.box(0,.027,0,.11,.201,.084,j%3?0xc39a5e:0xe7d3a1);
    q.box(0,.066,0,.119,.035,.09,0xf7edbe);
    q.box(0,.121,0,.121,.037,.038,0xbc905e);
  }
}
