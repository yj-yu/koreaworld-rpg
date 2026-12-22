#include <uv_vertex>
vSF=step(.5,abs(normal.z));
#ifdef USE_MAP
vMapUv=vec2((aSignCell.x+mix(.006,.994,uv.x))*.25,(15.-aSignCell.y+mix(.016,.984,uv.y))*.0625);
#endif
