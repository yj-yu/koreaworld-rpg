#pragma once
#include "KoopMaterials.h"

namespace KoopJamsilFinish
{
// Use only the spare coordinates of the refined mesh. No new map, texture
// lookup or per-window uniform. All zeroes preserve the original material.
inline bool Bind(UMaterial* M)
{
    using namespace KoopMaterials;
    auto* Data=M->GetEditorOnlyData();
    if (!M->TwoSided || !Data->BaseColor.Expression || !Data->EmissiveColor.Expression ||
        !Data->Roughness.Expression || !Data->Metallic.Expression || !Data->Normal.Expression) return false;
    M->PreEditChange(nullptr);
    auto* Profile=Node<UMaterialExpressionTextureCoordinate>(M,-420,2820);
    Profile->CoordinateIndex=1;
    auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,840,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Glazing=Custom(TEXT("Jamsil coating"),TEXT(
        "// Two independent coverage channels for the metal and gasket.\n"
        "// Nanite can blend them at a distance. Keep the mass at one.\n"
        "float2 w=saturate(Trim.xy);\n"
        "w/=max(1.f,w.x+w.y);\n"
        "float pane=saturate(1.f-w.x-w.y);\n"
        "float3 metalTint=float3(.405,.45,.485)+.13*min(1.f,Day.rgb);\n"
        "float3 rubber=float3(.018,.021,.025);\n"
        "SheetMetal=saturate(Coated*pane+dot(w,float2(.86,.018)));\n"
        "SheetRough=saturate(OriginalRough*pane+dot(w,float2(.29,.62)));\n"
        "SheetNormal=lerp(float3(0,0,1),Bump.xyz,pane);\n"
        "SheetLight=Light.rgb*pane;\n"
        "return Day.rgb*pane+metalTint*w.x+rubber*w.y;"),2540);
    Input(Glazing,TEXT("Trim"),Profile);
    Input(Glazing,TEXT("Day"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Glazing,TEXT("Light"),Data->EmissiveColor.Expression,Data->EmissiveColor.OutputIndex);
    Input(Glazing,TEXT("Coated"),Data->Metallic.Expression,Data->Metallic.OutputIndex);
    Input(Glazing,TEXT("OriginalRough"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
    Input(Glazing,TEXT("Bump"),Data->Normal.Expression,Data->Normal.OutputIndex);
    Output(Glazing,TEXT("SheetMetal"),CMOT_Float1);
    Output(Glazing,TEXT("SheetRough"),CMOT_Float1);
    Output(Glazing,TEXT("SheetNormal"),CMOT_Float3);
    Output(Glazing,TEXT("SheetLight"),CMOT_Float3);
    Data->BaseColor.Connect(0,Glazing);
    Data->Metallic.Connect(1,Glazing);
    Data->Roughness.Connect(2,Glazing);
    Data->Normal.Connect(3,Glazing);
    Data->EmissiveColor.Connect(4,Glazing);
    M->PostEditChange();
    return true;
}
}
