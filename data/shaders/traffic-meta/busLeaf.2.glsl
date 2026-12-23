if(bLeaf.z>0.){
vec2 q=vec2(transformed.x+1.2,transformed.z-bLeaf.x);
transformed.xz=vec2(-1.2+q.x*bLC+q.y*bLS,bLeaf.x+q.y*bLC-q.x*bLS);
}
