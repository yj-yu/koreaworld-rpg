// The workboats share a mould. The stern is square and low enough for
// a tiller, the bow has a much higher sheer and a short closed foredeck.
import { rod, ring } from './north-moorings.js';

const cream=0xf4eddc, chalk=0xfff9eb, red=0xe14527, dark=0x932f24;
const iron=0x5b6261, rubber=0x232e32, seat=0xbac1bf, blue=0x809496;
const rim=0xf56736, rope=0xdfd4ba, aluminium=0xcdd1c9, brass=0xbf9159;

// Distance along the keel, half beam at the rail, distance above water.
const frames=[
  [-4.67,1.036,.759],[-3.94,1.123,.724],[-1.4,1.183,.677],
  [.97,1.159,.714],[2.49,1.004,.795],[3.72,.693,.942],
  [4.43,.335,1.034],[4.78,.068,1.085],
];

function strakes(k,side){
  let previous;
  for(const [x,r,h] of frames){
    function p(width,y){return [x,y,r*side*width];}
    const row=[p(.42,-.29),p(.83,-.037),p(.873,.092),p(.99,h-.145),
      p(1,h-.097),p(1.012,h),p(.903,h+.011),p(.888,h-.139),p(.749,.224)];
    if(previous){
      const colours=[rubber,dark,cream,chalk,red,rim,dark,seat];
      for(let i=0;i<colours.length;i++){
        const a=previous[i],b=row[i],c=row[i+1],d=previous[i+1];
        // The ribs turn as well as taper close to the stem. Triangulate
        // them here to keep all the panels flat, including the returns.
        const col=colours[i];
        if(side>0){
          k.face(a,b,c,null,col,null,.86);
          k.face(a,c,d,null,col,null,.91);
        }else{
          k.face(b,a,d,null,col,null,.86);
          k.face(b,d,c,null,col,null,.91);
        }
      }
      k.face(previous[8],row[8],[x,.224,0],[previous[0][0],.224,0],0xc8ccca);
    }
    previous=row;
  }
  for(const [x,r,h] of [frames[0],frames.at(-1)]){
    const end=x<0?-1:1;
    k.face([x,.04,0],[x,.04,r*.86*side],[x,h-.1,r*side],[x,h-.1,0],cream,null,.76);
    k.box(x+end*.008,h-.06,side*r/2,.087,.142,r,red);
    k.face([x,.04,0],[x,.04,r*.86*side],[x,-.16,r*.53*side],[x,-.16,0],dark);
  }
  for(let i=4;i<frames.length-1;i++){
    const [a,b,c]=frames[i],[x,r,h]=frames[i+1];
    k.face([a,c-.05,0],[x,h-.05,0],[x,h-.05,r*.93*side],[a,c-.05,b*.93*side],chalk);
  }
  for(let i=0;i<7;i++){
    const x=-3.56+i*.888;
    rod(k,[x,.231,side*.806],[x,.594,side*.994],.024,aluminium);
  }
  for(const [x,z,h] of [[-3.73,1.205,.714],[1.77,1.204,.755]]){
    ring(k,x,h-.208,z*side,.203,.075);
    rod(k,[x-.118,h-.063,z*side],[x-.268,h+.028,(z-.143)*side],.017,rope);
    rod(k,[x+.119,h-.063,z*side],[x+.247,h+.025,(z-.146)*side],.017,rope);
  }
}

// A small exposed engine with a painted tank, flywheel and the
// long tiller seen over the transom in the close side view.
function motor(k){
  k.box(-4.246,.379,0,.77,.31,1.025,blue);
  k.box(-4.246,.536,0,.854,.062,1.124,iron);
  k.box(-4.256,.737,0,.487,.383,.572,rubber);
  k.box(-4.272,.988,0,.616,.239,.625,red);
  k.box(-4.272,1.11,0,.627,.029,.633,0xe34c2a);
  k.barrel(-4.164,0,[[1.107,.063,iron],[1.153,.063]],8);
  for(const s of [-1,1]){
    k.box(-4.275,.872,s*.304,.54,.063,.174,iron);
    rod(k,[-4.208,.79,.205*s],[-4.103,.538,.507*s],.023,brass);
  }
  for(let i=0;i<12;i++){
    const point=(j,r)=>[-4.239+r*Math.sin(j*Math.PI/6),.759+r*Math.cos(j*Math.PI/6),.361];
    k.face(point(i,.193),point(i+1,.193),point(i+1,.133),point(i,.133),iron);
    k.face(point(i,.133),point(i+1,.133),[-4.239,.759,.332],null,rubber);
  }
  k.box(-4.607,.774,-.229,.341,.186,.156,iron);
  rod(k,[-4.751,.789,-.229],[-4.88,1.168,-.303],.052,rubber);
  k.box(-4.871,1.154,-.304,.144,.06,.145,iron);
  rod(k,[-4.675,.774,.26],[-3.081,.944,.57],.037,aluminium);
  rod(k,[-3.306,.924,.523],[-2.938,.961,.594],.045,rubber);
  rod(k,[-4.545,.434,0],[-5.131,-.129,0],.083,iron);
}

export function workboat(k){
  strakes(k,-1);
  strakes(k,1);
  k.box(2.499,.496,0,.05,.522,1.74,seat);
  k.box(-3.671,.374,0,.045,.292,1.825,seat);
  k.box(-3.366,.449,0,.472,.074,1.867,cream);
  for(const z of [-.65,0,.65])k.box(-.321,.239,z,5.443,.027,.059,seat);
  for(const s of [-1,1]){
    rod(k,[-3.868,.731,s*.943],[-3.727,1.244,s*.899],.029,aluminium);
    rod(k,[-3.727,1.244,s*.9],[-3.364,1.233,s*.91],.026,aluminium);
    rod(k,[-3.364,1.233,s*.91],[-3.107,.723,s*.959],.029,aluminium);
    rod(k,[1.922,.721,s*1.01],[2.886,2.49,0],.013,rope);
    rod(k,[2.941,.816,s*.655],[2.886,2.49,0],.017,aluminium);
    rod(k,[-3.642,1.223,.896*s],[-2.823,1.664,.824*s],.02,aluminium);
  }
  rod(k,[-2.823,1.66,-.838],[-2.823,1.66,.838],.022,aluminium);
  rod(k,[2.883,.74,0],[2.883,2.612,0],.029,aluminium);
  k.box(2.836,2.526,0,.14,.098,.146,iron);
  k.box(3.81,1.011,0,.062,.186,.082,iron);
  k.box(3.81,1.113,0,.064,.051,.31,rubber);
  motor(k);
}
