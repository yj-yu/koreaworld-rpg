#pragma once
#include "KoopMaterials.h"
#include "KoopPine.h"

namespace KoopJeongjeonFinish
{
// Attach before the hall bounce. PixelNormalWS may read this grain,
// but it must never become an input to its own tangent normal.
inline bool Bind(UMaterial* M,UTexture2D* Map)
{
    using namespace KoopMaterials;
    if (!Map || Map->SRGB || Map->Source.GetSizeX()!=KoopPine::Edge ||
        Map->Source.GetSizeY()!=KoopPine::Edge ||
        Map->AddressX!=TA_Wrap || Map->AddressY!=TA_Wrap) return false;
    auto* Data=M->GetEditorOnlyData();
    if (!M->TwoSided || !Data->BaseColor.Expression || !Data->EmissiveColor.Expression ||
        !Data->Metallic.Expression || !Data->Roughness.Expression || Data->Normal.Expression || Data->AmbientOcclusion.Expression)
        return false;
    UMaterialExpressionScalarParameter* Wet=nullptr;
    for (const auto& Item:M->GetExpressionCollection().Expressions)
        if (auto* Param=Cast<UMaterialExpressionScalarParameter>(Item.Get()))
            if (Param->ParameterName==TEXT("Wetness")) Wet=Param;
    if (!Wet) return false;
    M->PreEditChange(nullptr);
    auto* MapNode=Node<UMaterialExpressionTextureObjectParameter>(M,-980,4090);
    MapNode->Texture=Map;
    MapNode->SamplerType=SAMPLERTYPE_LinearColor;
    MapNode->ParameterName=TEXT("RedPine");
    MapNode->UpdateParameterGuid(true,true);
    auto* Chart=Node<UMaterialExpressionTextureCoordinate>(M,-980,4310);
    auto* Part=Node<UMaterialExpressionTextureCoordinate>(M,-980,4570);
    Part->CoordinateIndex=1;
    auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,80,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Pine=Custom(TEXT("Jeongjeon pine"),TEXT(
        "// Unit wrap in u and metres of height in v. Both charts meet at the\n"
        "// column seam. A separate phase per shaft breaks up the repeated bays.\n"
        "PineNormal=float3(0.f,0.f,1.f);\n"
        "PineRough=Finish;\n"
        "PineMetal=Metal;\n"
        "PineAO=1.f;\n"
        "PineLight=Light;\n"
        "float2 dx=ddx(Chart),dy=ddy(Chart);\n"
        "[branch] if (Strip.x<.5f || Strip.x>5.5f) return Paint.rgb;\n"
        "bool iron=Strip.x>2.5f;\n"
        "float2 metric=float2(Strip.x>4.5f?Strip.y*1000.f:iron?1000.f:2048.f,1000.f);\n"
        "float footprint=max(length(dx*metric),length(dy*metric));\n"
        "float visible=1.f-smoothstep(12.f,53.f,footprint);\n"
        "[branch] if (visible<=0.f) return Paint.rgb;\n"
        "// A single channel along the stalks, three strands along a pull.\n"
        "[branch] if (Strip.x>3.5f)\n"
        "{\n"
        "    bool corded=Strip.x>4.5f;\n"
        "    float2 pitch=corded?float2(1.f,1.9f):float2(3.4f,.73f);\n"
        "    float2 shift=corded?0.f:frac(Strip.yy*float2(.0371f,.0985f));\n"
        "    float4 fibre=Wood.SampleGrad(WoodSampler,Chart*pitch+shift,dx*pitch,dy*pitch);\n"
        "    float ridge=0.f;\n"
        "    float tilt=0.f;\n"
        "    [branch] if (corded)\n"
        "    {\n"
        "        // Three plies meet exactly on the seam. Reject subpixel twist\n"
        "        // using the projected spacing, independent of viewing angle.\n"
        "        float2 turns=float2(3.f,-42.f);\n"
        "        float freq=length(float2(dot(dx,turns),dot(dy,turns)));\n"
        "        float twist=1.f-smoothstep(.14f,.42f,freq);\n"
        "        float angle=dot(Chart,turns)*6.2831853f;\n"
        "        ridge=twist*cos(angle);\n"
        "        tilt=twist*sin(angle);\n"
        "    }\n"
        "    float speck=fibre.b-.48f;\n"
        "    float dry=corded?.76f:.64f;\n"
        "    float damp=.12f*saturate(Wetness);\n"
        "    float shade=.99f+.12f*ridge-.31f*fibre.a+.43f*speck-damp;\n"
        "    float3 tint=lerp(1.f,float3(shade,shade+.094f*speck,shade+.24f*speck),visible);\n"
        "    float2 slope=(fibre.rg-128.f/255.f)*.5f+float2(.31f,-.24f)*tilt;\n"
        "    PineNormal=normalize(float3(slope*visible,1.f));\n"
        "    PineAO=1.f-visible*(.065f*(1.f-ridge)+.091f*fibre.a);\n"
        "    PineRough=lerp(Finish,clamp(dry-damp-.23f*speck-.073f*ridge,.39f,.93f),visible);\n"
        "    PineLight=Light*tint;\n"
        "    return saturate(Paint.rgb*tint);\n"
        "}\n"
        "// Rolled arrises polish first. The recess and the shank stay dark.\n"
        "// Repurpose the high-frequency height channel at a shorter scale.\n"
        "[branch] if (iron)\n"
        "{\n"
        "    float2 hammer=float2(17.f,63.f);\n"
        "    float4 tool=Wood.SampleGrad(WoodSampler,Chart*hammer,dx*hammer,dy*hammer);\n"
        "    float pits=tool.b-.48f;\n"
        "    float burnish=saturate(Strip.y+.24f*pits);\n"
        "    float damp=.14f*saturate(Wetness);\n"
        "    float3 oxide=float3(.054f,.035f,.021f)*saturate(-2.3f*pits);\n"
        "    float3 steel=lerp(Paint.rgb+oxide,float3(.185f,.162f,.134f),burnish*burnish);\n"
        "    PineMetal=lerp(Metal,.28f+.64f*burnish,visible);\n"
        "    PineRough=lerp(Finish,clamp(.74f-.41f*burnish+.14f*pits-damp,.28f,.87f),visible);\n"
        "    PineAO=1.f-.19f*visible*(1.f-burnish);\n"
        "    PineNormal=normalize(float3((tool.rg-128.f/255.f)*visible*.31f,1.f));\n"
        "    PineLight=Light*lerp(1.f,.29f+.31f*burnish,visible);\n"
        "    return lerp(Paint.rgb,steel*(1.f-damp),visible);\n"
        "}\n"
        "float2 shift=frac(Strip.yy*float2(.13853f,.34709f));\n"
        "// A slow turn of the grain keeps adjacent quarter-turns distinct.\n"
        "// Use whole angular harmonics so the wrap has no split in the light.\n"
        "float angle=6.2831853f*Chart.x;\n"
        "float2 bend=sin(float2(3.f*angle+.38f*Chart.y,angle-.32f*Chart.y)+shift*6.2831853f);\n"
        "shift+=float2(.007f,.103f)*bend;\n"
        "float2 scale=float2(4.f,.9765625f);\n"
        "float4 under=Wood.SampleGrad(WoodSampler,Chart*scale+shift,dx*scale,dy*scale);\n"
        "float fine=1.f-smoothstep(.62f,2.85f,footprint);\n"
        "float4 fibres=float4(128.f/255.f,128.f/255.f,.48f,0.f);\n"
        "[branch] if (fine>0.f)\n"
        "{\n"
        "    scale=float2(17.f,3.75f);\n"
        "    fibres=Wood.SampleGrad(WoodSampler,Chart*scale+shift.yx,dx*scale,dy*scale);\n"
        "}\n"
        "float split=saturate(under.a+.32f*fine*fibres.a);\n"
        "float tone=under.b-.48f+.46f*fine*(fibres.b-.48f);\n"
        "float base=1.f-smoothstep(.03f,.61f,Chart.y+.19f*tone);\n"
        "float reach=Strip.x>1.5f ? .07f+.11f*base : base+.11f*(1.f-base);\n"
        "float damp=saturate(Wetness)*reach;\n"
        "float2 slope=(under.rg-128.f/255.f)+fine*.42f*(fibres.rg-128.f/255.f);\n"
        "PineNormal=normalize(float3(visible*slope*.64f*(1.f-.51f*damp),1.f));\n"
        "float rough=Finish-.094f+.19f*split-.17f*tone+.07f*base-.25f*damp;\n"
        "PineRough=lerp(Finish,clamp(rough,.29f,.91f),visible);\n"
        "PineAO=1.f-visible*(.28f*split+.031f*base);\n"
        "float3 dye=1.f+tone*float3(.55f,.62f,.47f);\n"
        "dye*=1.f-.24f*split-.29f*damp-.071f*base;\n"
        "dye=lerp(1.f,dye,visible);\n"
        "PineLight=Light.rgb*dye;\n"
        "return saturate(Paint.rgb*dye);"),3900);
    Input(Pine,TEXT("Wood"),MapNode);
    Input(Pine,TEXT("Chart"),Chart);
    Input(Pine,TEXT("Strip"),Part);
    Input(Pine,TEXT("Wetness"),Wet);
    Input(Pine,TEXT("Paint"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Pine,TEXT("Finish"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
    Input(Pine,TEXT("Light"),Data->EmissiveColor.Expression,Data->EmissiveColor.OutputIndex);
    Input(Pine,TEXT("Metal"),Data->Metallic.Expression,Data->Metallic.OutputIndex);
    Output(Pine,TEXT("PineNormal"),CMOT_Float3);
    Output(Pine,TEXT("PineRough"),CMOT_Float1);
    Output(Pine,TEXT("PineAO"),CMOT_Float1);
    Output(Pine,TEXT("PineLight"),CMOT_Float3);
    Output(Pine,TEXT("PineMetal"),CMOT_Float1);
    Data->BaseColor.Connect(0,Pine);
    Data->Normal.Connect(1,Pine);
    Data->Roughness.Connect(2,Pine);
    Data->AmbientOcclusion.Connect(3,Pine);
    Data->EmissiveColor.Connect(4,Pine);
    Data->Metallic.Connect(5,Pine);
    M->PostEditChange();
    return true;
}
}
