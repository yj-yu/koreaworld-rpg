// Included by KoopMaterials.h. The build key for this finish covers
// its own shader and geometry as well as the shared material inputs.
template <typename TCustom>
inline void GateTablet(UMaterial* M,const TCustom& Custom,UMaterialExpression* Paint,
                     UMaterialExpression* Roughness,UMaterialExpression* Metallic)
{
    auto* Data=M->GetEditorOnlyData();
    // Emission still uses the registered night map on UV0.
    auto* Leaf=Custom(TEXT("Gate lettering"),TEXT(
        "// The grain follows the original board, including the rotated south\n"
        "// gate. Vary the leaf at the millimetre scale without temporal noise.\n"
        "float2 q=Ribbon*1024.f;\n"
        "float2 pixel=fwidth(q);\n"
        "float footprint=max(pixel.x,pixel.y);\n"
        "float relief=1.f-smoothstep(1.8f,5.8f,footprint);\n"
        "LeafNormal=float3(0.f,0.f,1.f);\n"
        "LeafRough=Finish;\n"
        "LeafMetal=Metal;\n"
        "LeafAO=1.f;\n"
        "// The distant four-corner board keeps its verified white tint\n"
        "// and empty UV1. It must never turn into a blank brush layer.\n"
        "bool source=all(Tint>.999f)&&all(RoadTag==0.f);\n"
        "[branch] if (source || relief<=0.f) return Paint;\n"
        "float ink=saturate(RoadTag.x);\n"
        "float palace=step(1.5f,RoadTag.y);\n"
        "float rim=saturate(RoadTag.y-2.f*palace);\n"
        "float gilt=ink*max(palace,rim);\n"
        "// The base map already has a painted shadow on the brushwork.\n"
        "// Let the raised stroke catch the real light in close views.\n"
        "float3 coat=lerp(Tint,Paint,smoothstep(.01f,.75f,rim));\n"
        "float close=1.f-smoothstep(.12f,.63f,footprint);\n"
        "float3 curl=sin(float3(.114f*q.x+.061f*q.y,.32f*q.x-.57f*q.y,.47f*q.y));\n"
        "float run=q.y+.52f*curl.x+.22f*curl.y;\n"
        "float3 brush=sin(float3(run*4.4f,run*8.31f+.32f*curl.z,run*19.7f+.05f*q.x));\n"
        "float fine=1.f-smoothstep(.05f,.17f,footprint);\n"
        "float grain=close*(brush.x+.45f*brush.y+.25f*brush.z*fine);\n"
        "float2 wrinkle=sin(float2(7.7f*q.x+3.9f*run,5.1f*q.y-8.2f*q.x)+curl.yz);\n"
        "float2 seam=abs(frac((q+.075f*curl.xy)/8.3f)-.5f)*8.3f;\n"
        "float2 seamInk=(1.f-smoothstep(.012f,.088f+.42f*footprint,seam))*fine;\n"
        "float lap=max(seamInk.x,seamInk.y);\n"
        "float wood=1.f-ink;\n"
        "float damp=saturate(Wetness)*wood*.18f;\n"
        "float2 slope=wood*float2(.004f*curl.x,.016f*grain);\n"
        "slope+=ink*(fine*.043f*wrinkle+.009f*curl.yz);\n"
        "slope+=.052f*gilt*seamInk;\n"
        "LeafNormal=normalize(float3(slope*relief*(1.f-damp),1.f));\n"
        "float rough=.60f-.066f*ink-.231f*gilt+.046f*grain*wood+.044f*curl.y+.061f*gilt*lap;\n"
        "LeafRough=lerp(Finish,clamp(rough-.36f*damp,.24f,.85f),relief);\n"
        "LeafMetal=lerp(Metal,.92f*gilt,relief);\n"
        "LeafAO=1.f-relief*.123f*4.f*ink*(1.f-ink);\n"
        "float3 pigment=coat*(1.f+wood*(.038f*grain+.018f*curl.x-.52f*damp));\n"
        "float3 foil=lerp(coat,float3(.97f,.736f,.33f),.28f);\n"
        "pigment=lerp(pigment,foil*(1.f-.052f*lap+.026f*curl.x),gilt);\n"
        "return saturate(lerp(Paint,pigment,relief));\n"),-300);
    Input(Leaf,TEXT("Paint"),Paint);
    Input(Leaf,TEXT("Finish"),Roughness);
    Input(Leaf,TEXT("Metal"),Metallic);
    Output(Leaf,TEXT("LeafNormal"),CMOT_Float3);
    Output(Leaf,TEXT("LeafRough"),CMOT_Float1);
    Output(Leaf,TEXT("LeafMetal"),CMOT_Float1);
    Output(Leaf,TEXT("LeafAO"),CMOT_Float1);
    Data->BaseColor.Connect(0,Leaf);
    Data->Normal.Connect(1,Leaf);
    Data->Roughness.Connect(2,Leaf);
    Data->Metallic.Connect(3,Leaf);
    Data->AmbientOcclusion.Connect(4,Leaf);
}
