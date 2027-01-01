// Included by KoopMaterials.h. The build key for this finish covers
// its own shader and geometry as well as the shared material inputs.
template <typename TCustom>
inline void GateTiles(UMaterial* M,const TCustom& Custom,UMaterialExpression* Paint,
                     UMaterialExpression* Roughness)
{
    auto* Data=M->GetEditorOnlyData();
    auto* Clay=Custom(TEXT("Gate tiles"),TEXT(
        "// Unchanged roofs leave the cap swatch and painted underside alone.\n"
        "// UV1 follows the source runs, including the last clipped overlap.\n"
        "float endTile=step(248.f,RoadTag.x);\n"
        "float barrel=step(120.f,RoadTag.x)-endTile;\n"
        "float field=1.f-barrel-endTile;\n"
        "float2 q=RoadTag-float2(128.f*barrel+256.f*endTile,0.f);\n"
        "float2 px=fwidth(q);\n"
        "float width=max(px.x,px.y);\n"
        "ClayNormal=float3(0.f,0.f,1.f);\n"
        "ClayRough=Finish;\n"
        "ClayAO=1.f;\n"
        "[branch] if (RoadTag.x<.5f) return Paint;\n"
        "float wet=saturate(Wetness);\n"
        "float winter=saturate(SnowCover)*(1.f-endTile);\n"
        "float cover=1.f-smoothstep(.20f,.72f,width);\n"
        "[branch] if (cover<=0.f && wet+winter<.001f) return Paint;\n"
        "float x=frac(q.x+.5f)-.5f;\n"
        "float y=frac(q.y);\n"
        "float valley=field*smoothstep(.23f,.48f,abs(x));\n"
        "float run=saturate(wet*(1.f-.69f*endTile));\n"
        "float gather=.5f;\n"
        "float wash=0.f;\n"
        "float spread=0.f;\n"
        "float seam=0.f;\n"
        "float pore=0.f;\n"
        "float ring=0.f;\n"
        "float2 bump=0.f.xx;\n"
        "[branch] if (cover>0.f) {\n"
        "    // A stable fired-clay tint for every tile, shorter scales filtered\n"
        "    // before the ridges and speckles can flicker in motion.\n"
        "    float2 tile=floor(q+float2(.5f,0.f));\n"
        "    tile=lerp(tile,float2(1.f,1.f),endTile);\n"
        "    float3 s=frac(float3(tile.xyx)*float3(.1031f,.103f,.0973f));\n"
        "    s+=dot(s,s.yzx+33.33f);\n"
        "    float kiln=frac((s.x+s.y)*s.z)-.5f;\n"
        "    float2 curl=sin(float2(4.43f,3.2f)*q+q.yx*float2(2.81f,-4.7f));\n"
        "    float medium=1.f-smoothstep(.035f,.17f,width);\n"
        "    float close=1.f-smoothstep(.009f,.033f,width);\n"
        "    float fine=1.f-smoothstep(.0018f,.008f,width);\n"
        "    float3 stain=sin(float3(18.1f*q.x+1.4f*q.y,5.6f*q.x-24.3f*q.y,24.1f*q.x+22.f*q.y)+curl.xyx);\n"
        "    float t=abs(y-.026f);\n"
        "    seam=(1.f-endTile)*(1.f-smoothstep(.007f,.029f+.40f*px.y,t))*medium;\n"
        "    ring=endTile*(1.f-smoothstep(.005f,.048f+.43f*width,abs(length(q)-.70f)))*medium;\n"
        "    float groove=valley*.8f+barrel*smoothstep(.13f,.31f,abs(x));\n"
        "    float streak=sin(q.x*111.1f+.9f*stain.x+1.25f*curl.y);\n"
        "    float grain=sin(q.x*281.8f+q.y*333.2f+3.7f*stain.z);\n"
        "    float fleck=sin(q.x*438.5f-q.y*152.4f+1.9f*stain.y);\n"
        "    pore=fine*smoothstep(1.43f,1.93f,grain+fleck);\n"
        "    spread=kiln*.13f+.017f*curl.y+.013f*medium*(stain.x+stain.z)\n"
        "        +.021f*close*streak-.085f*pore-.093f*seam-.058f*ring;\n"
        "    wash=.52f*groove+.19f*medium*stain.x+.21f*close*streak+.08f*curl.x;\n"
        "    gather=saturate(.65f+.20f*groove-.61f*barrel*smoothstep(.09f,.31f,abs(x))\n"
        "        +.13f*stain.z*medium+.08f*curl.x+.17f*seam);\n"
        "    bump=.012f*medium*stain.xy+.026f*close*float2(streak,-stain.y)\n"
        "        +.038f*fine*float2(grain,fleck);\n"
        "    bump.y+=.047f*seam;\n"
        "}\n"
        "float snow=smoothstep(.04f,.68f,winter*lerp(.69f,gather,cover));\n"
        "float water=saturate(run*(.77f+.39f*wash*cover))*(1.f-snow);\n"
        "float rough=lerp(Finish,.565f+.071f*field+.035f*endTile+.12f*wash+.052f*pore,cover);\n"
        "ClayRough=clamp(lerp(lerp(rough,.216f,water),.87f,snow),.21f,.92f);\n"
        "ClayAO=1.f-cover*(.126f*seam+.061f*ring+.035f*valley)*(1.f-snow);\n"
        "ClayNormal=normalize(float3(bump*cover*(1.f-.67f*water-.53f*snow),1.f));\n"
        "float3 shell=Paint*(1.f+spread*cover)*(1.f-.37f*water);\n"
        "return saturate(lerp(shell,float3(.706f,.758f,.804f)*(1.f+.19f*spread*cover),snow));\n"),-300);
    Input(Clay,TEXT("Paint"),Paint);
    Input(Clay,TEXT("Finish"),Roughness);
    Output(Clay,TEXT("ClayNormal"),CMOT_Float3);
    Output(Clay,TEXT("ClayRough"),CMOT_Float1);
    Output(Clay,TEXT("ClayAO"),CMOT_Float1);
    Data->BaseColor.Connect(0,Clay);
    Data->Normal.Connect(1,Clay);
    Data->Roughness.Connect(2,Clay);
    Data->AmbientOcclusion.Connect(3,Clay);
}
