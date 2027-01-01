#pragma once

#include "KoopMaterials.h"
#include "KoopSiteSeason.h"

namespace KoopSeasonPaint
{
// Let daylight pass through the two-sided cutouts. Keep the original
// coverage, bark, wall and surface normals. Only the leaf sheets scatter.
inline bool Bind(UMaterial* M,uint32 Bit)
{
    using namespace KoopMaterials;
    const bool bWillow=(Bit&(KoopSiteSeason::Trunks|KoopSiteSeason::Crowns))!=0;
    const bool bLeaf=(Bit&(KoopSiteSeason::Crowns|KoopSiteSeason::Leaves))!=0;
    if (!bWillow && !bLeaf) return true;
    auto* Data=M->GetEditorOnlyData();
    UMaterialExpression* Paint=Data->BaseColor.Expression;
    if (!M->TwoSided || !Paint || !Data->OpacityMask.Expression) return false;
    M->PreEditChange(nullptr);
    if (bWillow)
    {
        auto* Colour=Node<UMaterialExpressionVectorParameter>(M,-910,2080);
        Colour->ParameterName=TEXT("WillowDye");
        Colour->DefaultValue=FLinearColor::White;
        auto* Mix=Node<UMaterialExpressionMultiply>(M,-530,1980);
        Mix->A.Connect(Data->BaseColor.OutputIndex,Paint);
        Mix->B.Connect(0,Colour);
        Data->BaseColor.Connect(0,Mix);
        Paint=Mix;
    }
    if (bLeaf)
    {
        M->SetShadingModel(MSM_TwoSidedFoliage);
        auto* Through=Node<UMaterialExpressionMultiply>(M,-270,2220);
        Through->A.Connect(Data->BaseColor.OutputIndex,Paint);
        Through->ConstB=.48f;
        Data->SubsurfaceColor.Connect(0,Through);
    }
    M->PostEditChange();
    return true;
}
}
