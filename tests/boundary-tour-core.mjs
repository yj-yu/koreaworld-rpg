import assert from 'node:assert/strict';
import { createBoundaryTourCore, mergeBoundarySaves, BOUNDARY_REACH_M } from '../public/journey/boundary-tour-core.js';
const stop=(name,x,z)=>({name,x,z,kind:'l',icon:'📍'});
const routes=[{id:'district:link:강원 A군 ↔ 강원 B군',stops:[stop('A',0,0),stop('B',500,0),stop('C',1000,0),stop('D',1500,0),stop('E',2000,0)]}];
const saved={}, game=createBoundaryTourCore(routes,saved);
assert.ok(game.open(routes[0].id)); assert.equal(game.next().stop.name,'A'); game.step(0,0,10); assert.equal(game.next().stop.name,'B');
assert.ok(game.close(1,'교량 통행 제한',[{id:'river',label:'강변 우회',stops:[stop('B-우회',500,100),stop('C-우회',1000,100)]},{id:'village',label:'마을길 우회',stops:[stop('B-마을',500,-100),stop('C-마을',1000,-100)]}]));
assert.equal(game.next().type,'closure'); assert.equal(game.next().options.length,2); game.choose('river');
assert.equal(game.next().stop.name,'B-우회'); game.step(500,100,20); game.step(1000,100,30); assert.equal(game.next().stop.name,'C');
game.resumeAt('D',-1); assert.equal(game.next().stop.name,'D'); game.step(1500,0,40); assert.equal(game.next().stop.name,'C'); game.step(1000,0,50); assert.deepEqual(game.missing(),['B','E']);
const other={boundary:{routes:{[routes[0].id]:{visited:['B','E'],active:null}},closed:{},done:{}}}, merged=mergeBoundarySaves(saved,other,routes);
assert.ok(merged.boundary.done[routes[0].id]); const resumed=createBoundaryTourCore(routes,merged); assert.equal(resumed.open(routes[0].id,{revisit:true}),null); assert.deepEqual(resumed.missing(routes[0].id),[]); assert.equal(resumed.step(0,0),null);
const partial={}, retry=createBoundaryTourCore(routes,partial); retry.open(routes[0].id); retry.step(0,0); retry.step(500,0); assert.deepEqual(retry.revisit().missing,['C','D','E']); assert.equal(retry.next().stop.name,'C'); retry.step(1000,0); assert.ok(BOUNDARY_REACH_M>0);
console.log('Boundary tour closure, detour, reverse resume, merge, and revisit passed');


const reverse=(name,x,z)=>({name,x,z,kind:'l',icon:'📍'});
const reverseRoutes=[{id:'district:link:경기 북부 ↔ 강원 서부',stops:[
  reverse('거점-서',0,0),reverse('경계-1',500,0),reverse('거점-중',1000,0),
  reverse('경계-2',1500,0),reverse('거점-동',2000,0)
]}];
const reverseSaved={}, reverseGame=createBoundaryTourCore(reverseRoutes,reverseSaved);
assert.ok(reverseGame.open(reverseRoutes[0].id,{hub:'거점-동',direction:-1}));
assert.equal(reverseGame.next().stop.name,'거점-동');
reverseGame.step(2000,0,100);
assert.equal(reverseGame.next().stop.name,'경계-2');
assert.ok(reverseGame.close(2,'산사태 통제',[{id:'ridge',label:'능선 우회',stops:[reverse('능선-우회',1500,100)]}]));
assert.equal(reverseGame.next().type,'closure');
assert.equal(reverseGame.cancelChoice(),true);
assert.equal(reverseGame.next().type,'closure');
reverseGame.choose('ridge');
assert.equal(reverseGame.next().stop.name,'능선-우회');
reverseGame.step(1500,100,110);
assert.equal(reverseGame.next().stop.name,'경계-2');

const left={boundary:{routes:{[reverseRoutes[0].id]:{visited:['거점-서'],active:{direction:1,hub:'거점-서',detours:[]}}},
  closed:{[reverseRoutes[0].id]:{'2':{reason:'산사태 통제',options:[{id:'ridge',label:'능선 우회',stops:[reverse('능선-우회',1500,100)]}]} }},done:{}}};
const right={boundary:{routes:{[reverseRoutes[0].id]:{visited:['거점-중','거점-동'],active:{direction:-1,hub:'거점-동',detours:['ridge']}}},
  closed:{[reverseRoutes[0].id]:{'2':{reason:'산사태 통제',options:[{id:'ridge',label:'능선 우회',stops:[reverse('능선-우회',1500,100)]},{id:'tunnel',label:'터널 우회',stops:[reverse('터널-우회',1500,-100)]}]} }},done:{}}};
const mergedResume=mergeBoundarySaves(left,right,reverseRoutes);
assert.deepEqual(mergedResume.boundary.routes[reverseRoutes[0].id].visited.slice().sort(),['거점-동','거점-서','거점-중'].sort());
assert.equal(mergedResume.boundary.closed[reverseRoutes[0].id]['2'].options.length,2);
const mergedGame=createBoundaryTourCore(reverseRoutes,mergedResume);
assert.ok(mergedGame.open(reverseRoutes[0].id,{hub:'거점-서'}));
assert.deepEqual(mergedGame.got,['거점-서','거점-중','거점-동']);
assert.equal(mergedGame.next().stop.name,'경계-1');
assert.equal(mergedGame.step(500,0,120).done,false);

const finished={boundary:{done:{[reverseRoutes[0].id]:123},routes:{},closed:{}}};
const finishedGame=createBoundaryTourCore(reverseRoutes,finished);
assert.equal(finishedGame.open(reverseRoutes[0].id,{revisit:true}),null);
assert.equal(finishedGame.revisit(reverseRoutes[0].id),null);
assert.deepEqual(finishedGame.missing(reverseRoutes[0].id),[]);
console.log('Boundary reverse-edge, cancellation, merge conflict, and no-reward replay passed');


const persisted={boundary:{routes:{[routes[0].id]:{visited:['A','B'],active:{direction:1,hub:'A',detours:[]}}},
  closed:{},done:{}}};
const restored=createBoundaryTourCore(routes,persisted);
assert.ok(restored.resumeSaved(routes[0].id,{hub:'A'}));
assert.deepEqual(restored.snapshot().visited,['A','B']);
assert.deepEqual(restored.snapshot().missing,['C','D','E']);
assert.equal(restored.snapshot().next.stop.name,'C');
restored.stop();
assert.equal(restored.snapshot().active,null);
assert.deepEqual(restored.snapshot().missing,[]);
console.log('Boundary saved-resume snapshot passed');
