#pragma once
#include "KoopShrineFinish.h"
#include "KoopTilePress.h"

namespace KoopJeongjeonGiwa
{
inline bool Bind(UMaterial* M,UTexture2D* Map)
{
    if (!Map || Map->SRGB || Map->Source.GetSizeX()!=KoopTilePress::Size ||
        Map->Source.GetSizeY()!=KoopTilePress::Size ||
        Map->AddressX!=TA_Clamp || Map->AddressY!=TA_Clamp) return false;
    auto Make=[](const auto& Custom)
    {
        using namespace KoopMaterials;
        auto* Kiln=Custom(TEXT("Jeongjeon giwa"),TEXT(
            "// Strip x distinguishes the coursed shell, trim, end disc and apron.\n"
            "// Tag zero includes the whole original far mesh. Keep its web response.\n"
            "KilnNormal=float3(0.f,0.f,1.f);\n"
            "KilnAO=1.f;\n"
            "KilnMetal=Metal;\n"
            "KilnRough=Finish;\n"
            "KilnLight=Light;\n"
            "float2 dx=ddx(Chart),dy=ddy(Chart);\n"
            "[branch] if (Strip.x<.5f || Strip.x>4.5f) return Paint;\n"
            "bool eave=Strip.x>2.5f;\n"
            "bool disc=eave && Strip.x<3.5f;\n"
            "bool pan=Strip.x<1.5f;\n"
            "float2 metric=disc?90.f.xx:(eave?float2(225.f,107.f):(pan?float2(302.f,330.f):float2(302.f,1000.f)));\n"
            "float mm=max(length(dx*metric),length(dy*metric));\n"
            "float visible=1.f-smoothstep(8.f,eave?39.f:65.f,mm);\n"
            "[branch] if (visible<=0.f) return Paint;\n"
            "// Work in local mould space. Derivatives always come from the unwrapped\n"
            "// UVs, so a new course never switches to a distant mip on its first pixel.\n"
            "float2 site=disc?Chart*.225f+.5f:(eave?Chart:frac(Chart));\n"
            "float batch=frac(eave?Strip.y*.618034f:dot(floor(Chart),float2(.618034f,.42387f)));\n"
            "float detail=1.f-smoothstep(1.8f,10.f,mm);\n"
            "float fine=1.f-smoothstep(.66f,3.6f,mm);\n"
            "float2 gritSlope=0.f;\n"
            "float stain=0.f,dust=0.f,pits=0.f;\n"
            "[branch] if (detail>0.f)\n"
            "{\n"
            "    // Two guarded 142 x 256 strips flank the circular impression.\n"
            "    float side=step(.5f,batch);\n"
            "    float2 extent=float2(96.f*(1.f-2.f*step(.5f,frac(batch*5.17f))),188.f);\n"
            "    float2 centre=float2(71.f+370.f*side,384.f)+(frac(batch*float2(17.3f,7.1f))-.5f)*float2(16.f,32.f);\n"
            "    float2 sampleAt=centre+extent*(saturate(site)-.5f);\n"
            "    float2 scale=extent*(disc?.225f:1.f)/512.f;\n"
            "    float4 grit=Pressed.SampleGrad(PressedSampler,sampleAt/512.f,dx*scale,dy*scale);\n"
            "    pits=(1.f-smoothstep(.105f,.28f,grit.b))*fine;\n"
            "    stain=detail*(grit.a-.49f);\n"
            "    dust=detail*(grit.b-.51f)-.28f*pits;\n"
            "    gritSlope=(grit.rg-.5f)*float2(sign(extent.x),1.f)*(.34f*detail+.19f*fine);\n"
            "}\n"
            "[branch] if (disc)\n"
            "{\n"
            "    float roll=smoothstep(.71f,.98f,length(Chart));\n"
            "    gritSlope*=1.f-.45f*roll;\n"
            "    dust*=1.f-.34f*roll;\n"
            "}\n"
            "float2 stampSlope=0.f;\n"
            "float ridge=0.f,crevice=0.f;\n"
            "[branch] if (eave && detail>0.f && (!disc || length(Chart)<.79f))\n"
            "{\n"
            "    // The plaque bends with the apron. Transform both the footprint\n"
            "    // and the relief gradient through its curved lower border.\n"
            "    float x=2.f*Chart.x-1.f;\n"
            "    float x2=x*x,x6=x2*x2*x2;\n"
            "    float arc=.96f-.215f*abs(x)-.35f*x2-.135f*x2*x6;\n"
            "    float tilt=-.43f*sign(x)-1.4f*x-2.16f*x*x6;\n"
            "    float2 pixel=disc?float2(256.f,376.f)+112.f*clamp(Chart,-.84f,.84f):\n"
            "        float2(16.f,24.f)+float2(480.f,200.f)*float2(Chart.x,Chart.y*arc);\n"
            "    float2 sx=disc?float2(112.f,0.f):float2(480.f,0.f);\n"
            "    float2 sy=disc?float2(0.f,112.f):200.f*float2(Chart.y*tilt,arc);\n"
            "    float2 ddxUV=float2(dot(dx,sx),dot(dx,sy));\n"
            "    float2 ddyUV=float2(dot(dy,sx),dot(dy,sy));\n"
            "    float pixels=max(length(ddxUV),length(ddyUV));\n"
            "    float cover=disc?1.f-smoothstep(.70f,.786f,length(Chart)):1.f-smoothstep(.85f,.97f,Chart.y);\n"
            "    float strength=cover*detail*(1.f-smoothstep(4.f,13.f,pixels));\n"
            "    float4 mark=Pressed.SampleGrad(PressedSampler,pixel/512.f,ddxUV/512.f,ddyUV/512.f);\n"
            "    float2 grad=2.f*mark.rg-1.f;\n"
            "    stampSlope=strength*float2(grad.x+sy.x*grad.y/sx.x,grad.y);\n"
            "    // Compression smooths the clay under the mould. Leave the exposed\n"
            "    // broken edge coarser than the feather lines and the scroll relief.\n"
            "    float burnish=strength*saturate(mark.a*1.55f);\n"
            "    gritSlope*=1.f-.71f*burnish;\n"
            "    dust*=1.f-.60f*burnish;\n"
            "    stain*=1.f-.29f*burnish;\n"
            "    pits*=1.f-.44f*burnish;\n"
            "    ridge=(mark.b-.49f)*strength;\n"
            "    crevice=saturate((.68f-mark.a)*2.9f)*strength;\n"
            "}\n"
            "float trough=pan?1.f-smoothstep(.04f,.37f,Strip.y):0.f;\n"
            "float under=pan?1.f-smoothstep(.01f,.086f+min(.11f,mm*.003f),site.y):0.f;\n"
            "under*=1.f-smoothstep(9.f,26.f,mm);\n"
            "float water=saturate(Wetness)*saturate((eave?.24f:.47f)+.37f*trough+.15f*stain+.18f*pits);\n"
            "float tone=(batch-.5f)*.163f+.47f*dust+.29f*stain+1.37f*ridge-.088f*crevice-.107f*under;\n"
            "float3 glaze=1.f+tone+.14f*stain*float3(1.f,.22f,-.46f);\n"
            "glaze=lerp(1.f,max(.21f,glaze)*(1.f-.19f*water),visible);\n"
            "KilnLight=Light*glaze;\n"
            "KilnNormal=normalize(float3(visible*(stampSlope*1.28f+gritSlope*(1.f-.41f*water)),1.f));\n"
            "KilnAO=1.f-visible*(.18f*crevice+.16f*pits+.12f*under+.08f*trough);\n"
            "float rough=Finish-.062f-.12f*dust+.14f*pits-.19f*ridge-.47f*water;\n"
            "KilnRough=lerp(Finish,clamp(rough,.28f,.93f),visible);\n"
            "return saturate(Paint*glaze);"),3900);
        Output(Kiln,TEXT("KilnNormal"),CMOT_Float3);
        Output(Kiln,TEXT("KilnRough"),CMOT_Float1);
        Output(Kiln,TEXT("KilnAO"),CMOT_Float1);
        Output(Kiln,TEXT("KilnLight"),CMOT_Float3);
        Output(Kiln,TEXT("KilnMetal"),CMOT_Float1);
        return Kiln;
    };
    return KoopShrineFinish::Apply(M,Map,TEXT("KilnPress"),TEXT("Pressed"),Make);
}
}
