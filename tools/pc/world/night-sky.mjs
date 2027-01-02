// SKY1 is a private render layer. The game owns the star catalogue, sidereal
// rotation, planet ephemeris, moonlight and light-pollution estimate. Keep
// the full sky independent of camera motion, weather and graphics presets.
import {readFileSync} from 'node:fs';
import {crc32} from 'node:zlib';
import * as THREE from 'three';
import {cityGlow,createStarSky,EXT_K} from '../../../public/lib/star-sky.js';
import {moonFraction,moonPosition} from '../../../src/sun-pos.js';

const catalogue=new URL('../../../public/data/stars-bsc5.json',import.meta.url);
const byte=v=>Math.round(Math.min(1,Math.max(0,v))*255);
const header=16,stride=12,maximum=4096;
const origin={position:new THREE.Vector3()};

function pack(source,{sky,lat,lon}) {
  const at=sky.utcMs;
  const alt=Number.isFinite(sky.moonAltitude)?sky.moonAltitude:moonPosition(at,lat,lon).alt;
  const frac=Number.isFinite(sky.moonFraction)?sky.moonFraction:moonFraction(at);
  source.set({at,lat,lon,moon:{alt,frac,up:alt>3},sunAlt:sky.altitude});
  source.frame(origin);
  const {geometry,material,matrix}=source.points;
  const {position,color,aV}=geometry.attributes;
  const limit=material.uniforms.uN.value;
  const glow=Math.min(1,Math.log1p(cityGlow(lat,lon))/Math.log(100));
  if (position.count>maximum || !(limit>=-10 && limit<=10)) throw Error('Incompatible sky catalogue');
  const data=Buffer.alloc(header+stride*position.count);
  data.writeFloatLE(glow,0);
  data.writeFloatLE(limit,4);
  const dir=new THREE.Vector3();
  let offset=header;
  for (let i=0;i<position.count;i++) {
    dir.fromBufferAttribute(position,i).transformDirection(matrix);
    // Match createStarSky's clear-sky magnitude and horizon cut. The
    // renderer applies cloud, dust and scintillation at the display rate.
    if (dir.y<.035) continue;
    const d=limit-aV.getX(i)-EXT_K*(1/dir.y-1);
    const power=(d+.2)/1.2;
    if (power<.01) continue;
    data.writeInt16LE(Math.round(-dir.z*32767),offset);
    data.writeInt16LE(Math.round( dir.x*32767),offset+2);
    data.writeInt16LE(Math.round( dir.y*32767),offset+4);
    data[offset+6]=byte(color.getX(i));
    data[offset+7]=byte(color.getY(i));
    data[offset+8]=byte(color.getZ(i));
    data[offset+9]=byte(power);
    // Estimated apparent radius in microradians. Scale the same seven
    // magnitudes as the original point sprite, independent of resolution.
    data.writeUInt16LE(Math.round(650+1650*Math.min(1,Math.max(0,d/7))),offset+10);
    offset+=stride;
  }
  data.writeUInt32LE((offset-header)/stride,8);
  const block=data.subarray(0,offset);
  data.writeUInt32LE(crc32(block)||1,12);
  return block;
}

// One private cache per view. Daylight, invalid inputs and interiors must
// drop an old sky immediately, even if the clock has barely advanced.
export function nightSky() {
  let source,last;
  return frame=>{
    const {lat,lon,sky,player}=frame;
    const at=sky?.utcMs,sun=sky?.altitude;
    if (player?.inside || ![lat,lon,at,sun].every(Number.isFinite) ||
        Math.abs(lat)>90 || Math.abs(lon)>180 || Math.abs(at)>8.64e15 || sun< -90 || sun>=1) {
      source?.dispose();
      source=last=undefined;
      return;
    }
    if (last && Math.abs(at-last.at)<8000 && Math.abs(sun-last.sun)<.1 &&
        Math.hypot((lat-last.lat)*110570,(lon-last.lon)*111320*Math.cos(lat*Math.PI/180))<100)
      return last.block;
    source??=createStarSky(THREE,JSON.parse(readFileSync(catalogue)));
    const block=pack(source,frame);
    last={lat,lon,at,sun,block};
    return block;
  };
}
