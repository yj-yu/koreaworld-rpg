varying vec3 vPs,vPv;flat varying vec3 vPk;flat varying float vPh;
float pH(vec2 p){p=fract(p*vec2(127.1,311.7));p+=dot(p,p+34.23);return fract(p.x*p.y);}
