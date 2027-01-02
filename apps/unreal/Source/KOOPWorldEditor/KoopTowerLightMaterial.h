#pragma once

#include "KoopMaterials.h"

// Only the Nanite copy receives the live site colour. Preserve the
// original emission map, the normal and the reflection of the glazing.
namespace KoopTowerLightMaterial
{
inline bool Bind(UMaterial* M,UTexture2D* Map)
{
    using namespace KoopMaterials;
    if (!Map || Map->Source.GetSizeX()!=16 || Map->Source.GetSizeY()!=2048 ||
        Map->SRGB || Map->CompressionSettings!=TC_Masks ||
        Map->AddressX!=TA_Clamp || Map->AddressY!=TA_Clamp) return false;
    auto& Glow=M->GetEditorOnlyData()->EmissiveColor;
    UMaterialExpression* Original=Glow.Expression;
    if (!Original) return false;
    M->PreEditChange(nullptr);

    auto* UV=Node<UMaterialExpressionTextureCoordinate>(M,-1280,2080);
    UV->CoordinateIndex=1;
    auto* Profile=Node<UMaterialExpressionTextureSample>(M,-990,2070);
    Profile->Texture=Map;
    Profile->SamplerType=SAMPLERTYPE_Masks;
    Profile->Coordinates.Connect(0,UV);
    auto* Shape=Node<UMaterialExpressionTextureCoordinate>(M,-980,2380);
    Shape->CoordinateIndex=2;
    auto* Colour=Node<UMaterialExpressionVectorParameter>(M,-980,2610);
    Colour->ParameterName=TEXT("TowerWash");
    Colour->DefaultValue=FLinearColor::Black;
    auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-350,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Wash=Custom(TEXT("Tower wash"),TEXT(
        "// The source mesh floats just outside the walls. Fade towards the\n"
        "// inside of each return and the far side of the open steelwork.\n"
        "float gap=abs(Optics.r*16.-Mount.x);\n"
        "float beam=1.-smoothstep(.62,2.15,gap);\n"
        "float bounce=lerp(.12,1.,saturate(.21+Mount.y));\n"
        "return Original+SpotTint.rgb*(Optics.g*beam*bounce);"),1920);
    Input(Wash,TEXT("Original"),Original,Glow.OutputIndex);
    Input(Wash,TEXT("Optics"),Profile);
    Input(Wash,TEXT("Mount"),Shape);
    Input(Wash,TEXT("SpotTint"),Colour);
    Glow.Connect(0,Wash);
    M->PostEditChange();
    return true;
}
}
