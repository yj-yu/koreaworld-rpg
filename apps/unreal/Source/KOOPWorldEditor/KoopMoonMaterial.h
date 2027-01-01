#pragma once
#include "KoopMaterials.h"

namespace KoopMoon
{
inline void Paint(UMaterial* M)
{
    using namespace KoopMaterials;
    M->PreEditChange(nullptr);
    M->SetShadingModel(MSM_Unlit);
    M->BlendMode=BLEND_Translucent;
    M->TwoSided=true;
    M->bUseTranslucencyVertexFog=false;
    M->bDisableDepthTest=false;

    auto* UV=Node<UMaterialExpressionTextureCoordinate>(M,-940,-390);
    auto* Sun=Node<UMaterialExpressionVectorParameter>(M,-940,-240);
    Sun->ParameterName=TEXT("MoonLight");
    Sun->DefaultValue=FLinearColor(0,0,1);
    auto* Tilt=Node<UMaterialExpressionVectorParameter>(M,-940,-40);
    Tilt->ParameterName=TEXT("MoonRoll");
    Tilt->DefaultValue=FLinearColor(1,0,1);
    auto* Enabled=Node<UMaterialExpressionScalarParameter>(M,-940,150);
    Enabled->ParameterName=TEXT("MoonReady");
    Enabled->DefaultValue=0;
    auto* Map=Node<UMaterialExpressionTextureObjectParameter>(M,-940,330);
    Map->ParameterName=TEXT("MoonPlate");
    Map->Texture=LoadObject<UTexture2D>(nullptr,TEXT("/Engine/EngineResources/DefaultTexture.DefaultTexture"));
    Map->SamplerType=SAMPLERTYPE_Color;
    Map->UpdateParameterGuid(true,true);
    const auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-470,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float4;
        E->Inputs.Reset();
        return E;
    };
    auto* Disc=Custom(TEXT("Lunar disc"),TEXT(
        "float2 p=(DiscUV-.5f)*float2(2.f,-2.f);\n"
        "float q=dot(p,p);\n"
        "float r=sqrt(q);\n"
        "float edge=max(.005f,.52f*fwidth(r));\n"
        "float opacity=Spin.z*(1.f-smoothstep(.985f-edge,1.f+edge,r));\n"
        "float3 normal=float3(p,sqrt(saturate(1.f-q)));\n"
        "float beam=smoothstep(-.04f,.06f,dot(normal,Sunward));\n"
        "float3 source=lerp(float3(.05f,.055f,.07f),float3(.93f,.92f,.86f)*(.88f+.12f*normal.z),beam);\n"
        "// The celestial pole, the observer's zenith and the game's actual\n"
        "// solar direction all use the same basis as the telescope painter.\n"
        "float2 local=float2(dot(p,float2(Spin.x,-Spin.y)),dot(p,Spin.yx));\n"
        "float2 pos=.5f+float2(-.49f,.49f)*local;\n"
        "float span=max(length(ddx(pos)),length(ddy(pos)));\n"
        "[branch] if (Ready<.5f) return float4(source,opacity);\n"
        "// Six levels down to a 6 pixel disc. Blend two neighbouring footprints\n"
        "// in linear light so that a distant crater cannot blink between texels.\n"
        "float level=clamp(log2(max(1.f,192.f*span)),0.f,5.f);\n"
        "float m=floor(level);\n"
        "float2 dx=ddx(pos),dy=ddy(pos);\n"
        "// Integrate each pixel across the limb as it shrinks. A uniform\n"
        "// grid for the tiniest discs prevents the thin crescent winking out.\n"
        "int grid=span>.085f ? 3 : (span>.0125f ? 2 : 1);\n"
        "float blur=smoothstep(.0125f,.025f,span);\n"
        "float4 result=0.f;\n"
        "[loop] for (int j=0;j<grid*grid;++j) {\n"
        "    float2 delta=(float2(j%grid,j/grid)+.5f)/float(grid)-.5f;\n"
        "    float2 coord=pos+blur*(delta.x*dx+delta.y*dy);\n"
        "    float distance=length((coord-.5f)/.49f);\n"
        "    float width=lerp(edge,1.3f*span/float(grid),blur);\n"
        "    float a=Spin.z*(1.f-smoothstep(.985f-width,1.f+width,distance));\n"
        "    float4 sampleLight=0.f;\n"
        "    [unroll] for (int i=0;i<2;++i) {\n"
        "        float n=192.f*exp2(-min(5.f,m+float(i)));\n"
        "        float2 origin=(n>=192.f) ? float2(0.f,0.f) : float2(192.f-2.f*n,192.f);\n"
        "        float2 ij=origin+clamp(coord*n,.5f,n-.5f);\n"
        "        float4 seen=Plate.SampleLevel(PlateSampler,ij/float2(192.f,288.f),0.f);\n"
        "        sampleLight+=seen*(i==0 ? 1.f-frac(level) : frac(level));\n"
        "    }\n"
        "    float3 lit=sampleLight.rgb/max(.035f,sampleLight.a);\n"
        "    float earth=1.f-smoothstep(.0025f,.018f,lit.g);\n"
        "    float3 colour=lit*1.74f+float3(.017f,.019f,.026f)*earth;\n"
        "    result+=float4(colour,1.f)*a;\n"
        "}\n"
        "return float4(result.rgb/max(result.w,.00001f),result.w/float(grid*grid));"),0);
    Input(Disc,TEXT("DiscUV"),UV);
    Input(Disc,TEXT("Sunward"),Sun);
    Input(Disc,TEXT("Spin"),Tilt);
    Input(Disc,TEXT("Ready"),Enabled);
    Input(Disc,TEXT("Plate"),Map);
    const auto Channels=[&](bool Alpha,int32 Y)
    {
        auto* E=Node<UMaterialExpressionComponentMask>(M,-220,Y);
        E->Input.Connect(0,Disc);
        E->R=E->G=E->B=!Alpha;
        E->A=Alpha;
        return E;
    };
    M->GetEditorOnlyData()->EmissiveColor.Connect(0,Channels(false,-70));
    M->GetEditorOnlyData()->Opacity.Connect(0,Channels(true,90));
    M->PostEditChange();
}
}
