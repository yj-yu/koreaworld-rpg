#pragma once
#include "KoopCloudField.h"
#include "KoopMaterials.h"
#include "Engine/VolumeTexture.h"
#include "Materials/MaterialExpressionVolumetricAdvancedMaterialOutput.h"

// A single native volume material. The engine integrates the density,
// atmosphere and directional lighting into the view, sky and reflections.
namespace KoopClouds
{
inline void Fill(UVolumeTexture* Map)
{
    TArray<uint8> Bytes;
    Bytes.SetNumUninitialized(Field::Bytes);
    Field::Bake(Bytes.GetData());
    Map->PreEditChange(nullptr);
    Map->Source.Init(Field::Size,Field::Size,Field::Size,1,TSF_BGRA8,Bytes.GetData());
    Map->AddressMode=TA_Wrap;
    Map->SRGB=false;
    Map->CompressionSettings=TC_VectorDisplacementmap;
    Map->Filter=TF_Bilinear;
    Map->NeverStream=true;
    Map->PostEditChange();
}

inline void Paint(UMaterial* M,UVolumeTexture* Map)
{
    using namespace KoopMaterials;
    M->PreEditChange(nullptr);
    M->MaterialDomain=MD_Volume;
    M->BlendMode=BLEND_Additive;
    auto* Data=M->GetEditorOnlyData();
    auto* Albedo=Node<UMaterialExpressionVectorParameter>(M,-460,-320);
    Albedo->ParameterName=TEXT("Droplets");
    Albedo->DefaultValue=FLinearColor(.946f,.958f,.972f);
    Data->BaseColor.Connect(0,Albedo);
    auto* FieldMap=Node<UMaterialExpressionTextureObjectParameter>(M,-1050,400);
    FieldMap->Texture=Map;
    FieldMap->ParameterName=TEXT("WeatherCells");
    FieldMap->SamplerType=SAMPLERTYPE_LinearColor;
    auto* Flow=Node<UMaterialExpressionVectorParameter>(M,-1080,60);
    Flow->ParameterName=TEXT("WindAndCover");
    Flow->DefaultValue=FLinearColor::Black;
    auto* Fine=Node<UMaterialExpressionScalarParameter>(M,-1080,290);
    Fine->ParameterName=TEXT("CloudErosion");
    Fine->DefaultValue=1.f;
    auto* Here=Node<UMaterialExpressionWorldPosition>(M,-1080,-450);
    auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1080,-210);
    Eye->WorldPositionShaderOffset=WPT_CameraRelativeNoOffsets;
    const auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-490,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Water=Custom(TEXT("Cloud water"),TEXT(
        "// Local metres above sea level. Account for the curvature of the\n"
        "// same 6360 km atmosphere when the ray grazes a distant bank.\n"
        "float3 p=Here*.01f;\n"
        "float h=(p.z+dot(Relative.xy,Relative.xy)/127200000000.f-1550.f)/2400.f;\n"
        "float cover=saturate(Current.z);\n"
        "[branch] if (cover<=.012f || h<=0.f || h>=1.f) return 0.f;\n"
        "float2 key=(p.xy+Current.xy)/65536.f;\n"
        "float4 weather=Cells.SampleLevel(CellsSampler,float3(key*3.f,.41f),0.f);\n"
        "float storm=smoothstep(.48f,.94f,cover);\n"
        "float amount=.73f*weather.r+.27f*weather.a+.60f*cover-.73f;\n"
        "float low=.042f+.11f*weather.g;\n"
        "float top=.27f+.7f*saturate(1.9f*amount+.28f*weather.a+.29f*storm);\n"
        "[branch] if (amount<-.47f || h<=low || h>=top) return 0.f;\n"
        "// Three frequencies with a common 65536 m repeat. Warp the column\n"
        "// gently with height without sliding the foot of the cloud.\n"
        "float2 warped=key*10.f+.072f*(weather.ag-.5f)+h*float2(.046f,-.025f);\n"
        "float4 body=Cells.SampleLevel(CellsSampler,float3(warped,.36f*h),0.f);\n"
        "float shape=amount+.42f*(body.r-.5f)+.32f*(body.g-.49f);\n"
        "float head=smoothstep(.18f,.8f,h);\n"
        "float height=saturate((h-low)/max(.001f,top-low));\n"
        "shape-=.125f*smoothstep(.45f,.98f,height);\n"
        "[branch] if (shape<-.1f) return 0.f;\n"
        "float4 rim=Cells.SampleLevel(CellsSampler,float3(key*31.f+.069f*body.ar,.85f*h),0.f);\n"
        "float erosion=lerp(rim.g,1.f-rim.g,head)*.72f+.28f*rim.b;\n"
        "shape+=.19f*(erosion-.52f);\n"
        "// Give the sunward fringe smaller tufts without perturbing the core.\n"
        "// Only cinematic views need the finest scale.\n"
        "[branch] if (Fine>.5f && abs(shape-.055f)<.158f && dot(Relative,Relative)<1.44e12f) {\n"
        "    float3 f=float3(key*53.f,1.48f*h)+.092f*rim.arg;\n"
        "    float4 wisps=Cells.SampleLevel(CellsSampler,f,0.f);\n"
        "    float contour=1.f-smoothstep(.086f,.158f,abs(shape-.055f));\n"
        "    float nearField=1.f-smoothstep(340000.f,1200000.f,length(Relative));\n"
        "    shape+=contour*nearField*(.106f*(wisps.g-.48f)+.037f*(wisps.b-.48f));\n"
        "}\n"
        "float profile=smoothstep(0.f,.12f,height)*(1.f-smoothstep(.56f,1.f,height));\n"
        "float water=smoothstep(-.014f,.205f,shape);\n"
        "float density=profile*water*smoothstep(.012f,.12f,cover);\n"
        "return density*lerp(.006f,.019f,storm);"),0);
    Input(Water,TEXT("Here"),Here);
    Input(Water,TEXT("Relative"),Eye);
    Input(Water,TEXT("Current"),Flow);
    Input(Water,TEXT("Fine"),Fine);
    Input(Water,TEXT("Cells"),FieldMap);
    // In the Volume domain the subsurface input represents extinction.
    Data->SubsurfaceColor.Connect(0,Water);

    auto* Scatter=Node<UMaterialExpressionVolumetricAdvancedMaterialOutput>(M,-420,540);
    // Reuse the directional cloud shadow map instead of launching a
    // secondary march per view sample. Keep one scattering octave.
    Scatter->bRayMarchVolumeShadow=false;
    Scatter->MultiScatteringApproximationOctaveCount=1;
    Scatter->ConstMultiScatteringContribution=.48f;
    Scatter->ConstMultiScatteringOcclusion=.38f;
    Scatter->ConstMultiScatteringEccentricity=.48f;
    Scatter->ConstPhaseG=-.53f;
    Scatter->ConstPhaseG2=.17f;
    Scatter->ConstPhaseBlend=.23f;
    M->PostEditChange();
}
}
