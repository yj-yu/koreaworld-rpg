import {rod} from './north-moorings.js';

// The rim, rubber, bolts, valve and balance weight all follow one
// spindle. The two wheels travel different distances on a bend.
const {cos,sin,PI}=Math;
export const radius=.326,offset=.448;
const rubber=0x2a2928,worn=0x413f39,metal=0x7e837c,rust=0x966444;
const sections=[[.031,.087,rust],[.067,.081,metal],[.079,.061,rust],
  [.101,.051,metal],[.13,.037,metal],[.17,.041,0x41423b],
  [.184,.054,0xa29d88],[.195,.054,0x8b7b60],[.202,.048,rubber],
  [.244,.068,rubber],[.281,.063,worn],[.311,.053,0x373633],
  [.326,.034,worn],[.326,.009,0x24231e],[.319,.007,rubber],
  [.319,0,rubber]];
export function* rim(k,side){
  const n=28;
  function point(i,r,z){
    const a=i*2*PI/n;
    return [r*cos(a),r*sin(a),side*z];
  }
  for(let i=0;i<n;i++){
    for(const s of [-1,1]){
      for(let j=0;j<sections.length-1;j++){
        const [r,z,col]=sections[j],[u,v]=sections[j+1];
        k.face(point(i,r,s*z),point(i+1,r,s*z),point(i+1,u,s*v),point(i,u,s*v),
          j===11&&i%4===0?rubber:col,null,.894);
      }
      k.face(point(i,.031,s*.087),point(i+1,.031,s*.087),point(0,0,s*.087),
        null,rust);
    }
    if(i%4===0)k.box(...point(i,.064,.078),.022,.022,.032,0xb4a991);
    if(i%7===6)yield;
  }
  rod(k,point(1,.166,.039),point(1,.142,.072),.005,rubber);
  k.box(...point(16,.19,.052),.035,.026,.018,0xc3beb1);
  k.box(...point(8,.089,.065),.021,.022,.012,0xb1a58c);
}
