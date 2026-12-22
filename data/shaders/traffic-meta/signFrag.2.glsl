#include <emissivemap_fragment>
float sheet=pow(max(0.,dot(normal,normalize(vViewPosition))),5.);
totalEmissiveRadiance+=diffuseColor.rgb*(.024+(.38+.49*sheet)*uNight)*vSF;
