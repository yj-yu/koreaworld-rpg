// Regenerate the hotel and the retained street shell together.
// node scripts/gen-gwanghwamun-four-seasons.mjs
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {heightAt} from './bake-props.mjs';
import {installHighrise} from './lib/highrise-site.mjs';
import {fourSeasons} from './lib/gwanghwamun-four-seasons.mjs';

const site={
  id:'four-seasons-seoul',name:'포시즌스 호텔 서울',english:'Four Seasons Hotel Seoul',
  gu:'종로구',tile:'-1_-1',index:176,lobby:176,flags:6,previous:101,podium:10.8,
  keepHeight:true,hEst:1,revisedKey:'d5bf6c3e71647f84845a0b7a4c7c7cce1924116ce9b7484c22a1d3013844307e',
  signMountCm:{3:[5,5],4:[5,5],6:[5,5]},
  x:-231,z:-462,ry:0,r:40,h:100.9,floors:25,addPin:true,ground:heightAt,
  key:'f3b91747c13d80cc0a4784d0723893554d1e16c0836448a8c3583864e2d91258',
  // Retain the short sign-bearing edges and both turns into the service lane.
  newPts:[
    -206.1,-447.7, -206.1,-450.8, -206.5,-487.4, -210.7,-487.3,
    -254.6,-486, -253.6,-471.7, -257.6,-468.4, -256.1,-446.8,
    -249.7,-436.3, -236.7,-436.4, -220.3,-436.5, -213.5,-436.6,
    -207.3,-436.6, -209.8,-447.1,
  ],
};

const {asset,coll,far,walls,porch,landing}=await fourSeasons(site);
const size=gzipSync(asset.buffer).length;
assert.ok(asset.tris<11500 && asset.buffer.length<450*1024 && size<196*1024,site.id);
console.log(site.id,asset.tris,asset.buffer.length,size,porch,landing);
const readMap=()=>JSON.parse(readFileSync('public/chunks/manifest.json'));
const before=readMap();
installHighrise({...site,porch,landing},asset,coll,far,walls);

// A new footprint participates in the school-field input fingerprint.
if(process.argv.includes('--write') || process.argv.includes('--check')){
  const mode=process.argv.includes('--check')?['--check']:[];
  execFileSync(process.execPath,['scripts/build-playgrounds.mjs',...mode],{stdio:'inherit'});
  const after=readMap();
  assert.deepEqual(after.playgrounds,before.playgrounds,'unexpected school field changes');
  const metrics=({playgroundsMeta:{inputSum,...rest}})=>rest;
  assert.deepEqual(metrics(after),metrics(before));
}
