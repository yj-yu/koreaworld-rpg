uniform vec3 uBusDoor[4];
/* a door leaf of a standing bus: x hinge z, y side, z angle. Gates as in public/traffic-ext/bus-doors.js */
vec3 busLeaf(vec3 p,vec2 at){
if(p.x<-1.13&&p.y>.393&&p.y<2.584)for(int i=0;i<4;i++)if(uBusDoor[i].z>0.&&distance(uBusDoor[i].xy,at)<.2){
vec2 g=p.z>2.?vec2(3.894,4.667):vec2(-.685,.382);
if(p.z>g.x+.003&&p.z<g.y-.003)return p.z<(g.x+g.y)*.5?vec3(g.x,1.,uBusDoor[i].z*1.5):vec3(g.y,-1.,uBusDoor[i].z*1.5);
}
return vec3(0.);
}
