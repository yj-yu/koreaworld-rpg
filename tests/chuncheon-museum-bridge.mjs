// 국립춘천박물관. Decimetres on the game's 10 m triangles under the
// visitor bridge and southern ramp, before and after terrain arrival.
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { createWalkCamera } from '../public/structs/walk-camera.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { readParts } from './lib/packed-surfaces.mjs';

const id = 'chuncheon-national-museum';
const offline = [
  1062,1062,1062,1061,1061,1061,1061,1061,1061,1061,1061,1061,1061,
  1060,1060,1060,1060,1060,1060,1060,1060,1060,1060,1059,1059,1059,
  1059,1059,1059,1059,1058,1058,1058,1058,1058,1058,1058,1058,1058,
  1057,1057,1057,1057,1057,1057,1057,1057,1057,1057,1057,1056,1056,
  1056,1056,1056,1056,1056,1055,1055,1055,1055,1055,1055,1055,1055,
  1054,1054,1054,1054,1054,1054,1054,1054,1054,1054,1054,1054,1053,
  1053,1053,1053,1053,1053,1053,1052,1052,1052,1052,1052,1052,1052,
  1051,1051,1051,1051,1051,1051,1051,1051,1051,1051,1051,1051,1051,
  1050,1050,1050,1050,1050,1050,1050,1049,1049,1049,1049,1049,1049,
  1049,1048,1048,1048,1048,1048,1048,1048,1048,1048,1048,1048,1048,
  1047,1047,1047,1047,1047,1047,1047,1047,1046,1046,1046,1046,1046,
  1046,1046,1045,1045,1045,1045,1045,1045,1045,1045,1045,1045,1045,
  1044,1044,1044,1044,1044,1044,1044,1044,1043,1043,1043,1043,1043,
  1043,1043,1043,1042,1042,1042,1042,1042,1042,1042,1042,1042,1042,
];
const detail = [
  1047,1062,1082,1103,1123,1142,1159,1171,1181,1199,1219,1231,1232,
  1060,1074,1093,1114,1134,1154,1171,1181,1186,1200,1218,1227,1225,
  1066,1081,1101,1120,1140,1160,1178,1188,1189,1195,1206,1214,1213,
  1071,1088,1110,1131,1149,1165,1179,1186,1187,1191,1195,1203,1207,
  1079,1096,1122,1144,1161,1172,1182,1186,1188,1189,1190,1195,1202,
  1092,1108,1129,1151,1168,1176,1183,1188,1189,1189,1189,1189,1196,
  1111,1125,1141,1159,1174,1184,1190,1193,1194,1193,1194,1196,1201,
  1131,1145,1157,1169,1182,1194,1199,1199,1200,1200,1202,1206,1210,
  1151,1164,1172,1180,1189,1198,1200,1200,1205,1207,1207,1209,1210,
  1171,1179,1184,1187,1192,1198,1201,1204,1210,1213,1213,1213,1213,
  1193,1191,1190,1190,1191,1197,1205,1211,1217,1219,1219,1220,1220,
  1212,1203,1192,1189,1191,1197,1206,1217,1223,1225,1226,1226,1224,
  1223,1212,1194,1187,1190,1199,1212,1224,1230,1232,1232,1233,1229,
  1228,1216,1196,1187,1193,1206,1219,1229,1237,1239,1239,1240,1237,
];

const parts = await readParts(id);
assert.equal(parts.length,1);
const [{indices,standardCount,vertices}] = parts;
assert.ok(indices.length/3<=10362 && standardCount/3<=3800);
for (const {x,y,z} of vertices) assert.ok(Math.hypot(x,z)<66 && y<16.41);
const {e,load,world,walk,floor,heightAt,ray,probe,citizen,lm,coll} =
  await approach(id,68380,-33070,13,14);
const hit = (u,v,y=0) => {
  const [x,z]=world(u,v);
  return coll.push({x,z},.35,e.y+y+.5);
};
const at = (u,v) => floor(...world(u,v))-e.y;
const gates = [-16,-15.2,-13.92,-10.08,-8.8,-8];
const lamps = [-18.18,-5.82];
const posts = [-19.5,-4.5];
for (const [grid,y] of [[offline,105.996579],[detail,120.066308]]) {
  const stats = load(grid,y);
  for (const run of [false,true]) {
    const both = (a,b) => { walk(a,b,run); walk(b,a,run); };
    for (const u of [-12,...gates]) {
      both([u,57.68,null],[u,13.69,0]);
    }
    for (const v of [15.06,19.65,21.7,23.62]) both([34.5,v,null],[-20,v,0]);
    both([56.8,-18,null],[56.8,17,null]);
    for (const u of [12.6,16,19.8]) both([u,15.7],[u,23.65]);
    both([-12,16.43,0],[-42,16.43,0]);
    both([-24,23.1,0],[-15,23.1,0]);
    // No phantom side wall after the lower flight disappears into
    // the ground. Test both the landing and the lower treads.
    if (grid===offline) {
      both([-22,46.85,null],[-4,46.85,null]);
      both([-22,44.25,null],[-4,44.25,null]);
    } else both([-8.8,56.87,null],[-4,56.87,null]);
  }
  for (const u of gates) {
    assert.ok(hit(u,13.2),'unblocked door '+u);
    for (const v of [13.69,14.45,15.11,17.15,19.35,26.49,30.9,34.1,35.69]) {
      for (const low of [true,false]) probe(u,v,low);
      citizen(u,v);
    }
    for (const low of [true,false]) {
      const glass=ray(u,1.66,14.67,0,0,-1,low);
      assert.ok(glass>1.32 && glass<1.52,'glass '+[u,glass]);
    }
  }
  for (const v of [15.07,20.24,22.29,23.66]) for (const u of [10.8,14,20,24,28,31,35]) {
    citizen(u,v);
    for (const low of [true,false]) probe(u,v,low);
  }
  for (let i=0; i<7; i++) {
    const v=-14.2+4.4*i;
    assert.ok(hit(59.2,v,at(59.2,v)),'side arcade upright '+v);
    citizen(56.8,v);
    for (const low of [true,false]) {
      probe(56.8,v,low);
      const side = ray(57,at(59.2,v)+.14,v,1,0,0,low);
      assert.ok(Math.abs(side-2)<.03,'floating post foot '+[v,side]);
    }
  }
  for (const u of [-16,-15.2,-12,-8.8,-8]) {
    let previous=0;
    for (let i=0; i<=238; i++) {
      const v=35+i*.1, h=at(u,v);
      assert.ok(Math.abs(h-previous)<.153,'step '+[u,v,h,previous]);
      citizen(u,v);
      previous=h;
    }
    // Compare the actual tread centres with the quantized mesh.
    for (const first of [35.75,47.015]) for (let j=0;j<19;j++) {
      const v=first+.515*(j+.5);
      for (const low of [true,false]) probe(u,v,low);
    }
    assert.ok(Math.abs(at(u,57.68)+e.y-heightAt(...world(u,57.68)))<.002);
  }
  assert.ok(hit(-17.26,35.86,-.147),'top rail');
  if (grid===detail) {
    assert.ok(hit(-17.26,46.23,-2.793),'rail at half landing');
    assert.ok(hit(-6.74,47.4,-2.94),'rail at lower flight');
  }
  for (const [x,z] of [[-29.84,26.1],[-16.73,32.63],[-25.6,20.2],[-7.27,34.79]]) {
    assert.ok(hit(x,z),'unblocked fixture '+[x,z]);
  }
  // A steep western flight can pass a short doorway test and still put
  // a trailing 7 m camera through the stairs as the player descends.
  const up = new Vector3(0,1,0);
  for (const pitch of [.08,.12]) {
    const camera = createWalkCamera(coll);
    for (let i=0; i<104; i++) {
      const v=34.55+i*.23, [x,z]=world(-12,v), h=floor(x,z)+1.6;
      const head=new Vector3(x,h,z);
      const dir=new Vector3(0,Math.sin(pitch),-Math.cos(pitch));
      const eye=head.clone().addScaledVector(dir.clone().applyAxisAngle(up,e.ry),7);
      camera(eye,head,1/30);
      assert.ok(eye.distanceTo(head)>6.99,'camera pulled in on descent '+[v,pitch]);
      for (const low of [true,false]) {
        assert.ok(ray(-12,h-e.y,v,...dir.toArray(),low)>7.08,'stair clips camera '+[v,pitch]);
      }
    }
  }
  console.log(id,y,stats);
  assert.ok(stats.peak<.2 && stats.clear>2.8 && stats.gap<.026,JSON.stringify(stats));
}
lm.dispose();
await checkCameras({[id]:{
  doors:gates.map(u=>[u,13.2,0,1,0]),
  posts:[...posts.map(u=>[u,15.65,0,1,0]),...lamps.map(u=>[u,29.22,0,-1,0])],
}});
