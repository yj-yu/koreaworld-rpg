#pragma once
#include "KoopMaterials.h"
#include "KoopSurfaces.h"
#include "Materials/MaterialExpressionConstant2Vector.h"
#include "Materials/MaterialExpressionConstant3Vector.h"
#include "Materials/MaterialExpressionPixelNormalWS.h"

namespace KoopHallLight
{
inline bool Bind(UMaterial* M,const FJsonObject& Part)
{
    using namespace KoopMaterials;
    auto* Data=M->GetEditorOnlyData();
    KoopSurfaces::FShrineLight Fit;
    if (!M->TwoSided || !Data->EmissiveColor.Expression || !Fit.Read(Part)) return false;
    M->PreEditChange(nullptr);
    auto* Axis=Node<UMaterialExpressionConstant3Vector>(M,-910,3190);
    Axis->Constant=FLinearColor(Fit.Values[0],Fit.Values[1],Fit.Values[2]);
    auto* Gain=Node<UMaterialExpressionConstant2Vector>(M,-910,3410);
    Gain->R=Fit.Values[3];
    Gain->G=Fit.Values[4];
    auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,850,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Shrine=Custom(TEXT("Jeongjeon bounce"),TEXT(
        "// PixelNormalWS includes the back-face sign and the placed rotation.\n"
        "// Convert Unreal north, east, up to the original world direction.\n"
        "float3 shrineNormal=float3(WorldN.y,WorldN.z,-WorldN.x);\n"
        "float bounce=max(0.f,dot(shrineNormal,normalize(Direction)));\n"
        "return Light.rgb*(Weights.x+Weights.y*bounce);"),3090);
    Input(Shrine,TEXT("WorldN"),Node<UMaterialExpressionPixelNormalWS>(M,-910,2940));
    Input(Shrine,TEXT("Direction"),Axis);
    Input(Shrine,TEXT("Weights"),Gain);
    Input(Shrine,TEXT("Light"),Data->EmissiveColor.Expression,Data->EmissiveColor.OutputIndex);
    Data->EmissiveColor.Connect(0,Shrine);
    M->PostEditChange();
    return true;
}
}
