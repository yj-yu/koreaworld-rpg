#pragma once
#include "KoopSurveyGranite.h"
#include "Materials/MaterialExpressionConstant3Vector.h"
#include "Materials/MaterialExpressionPixelNormalWS.h"

namespace KoopChannelFinish
{
// The existing granite supplies two bands of filtered stone relief.
// Store height relative to the actual water plane on UV1, in metres.
// World projection keeps the caustics continuous over every bed stone.
inline bool Bind(UMaterial* M,UTexture2D* Granite,bool bWaterline)
{
    using namespace KoopMaterials;
    auto* Data=M->GetEditorOnlyData();
    if (!Granite || !Data->BaseColor.Expression || !Data->Roughness.Expression ||
        !M->bTangentSpaceNormal || Data->Normal.Expression) return false;
    UMaterialExpressionScalarParameter *Wet=nullptr,*Snow=nullptr;
    for (const auto& Item:M->GetExpressionCollection().Expressions)
        if (auto* Param=Cast<UMaterialExpressionScalarParameter>(Item.Get()))
        {
            if (Param->ParameterName==TEXT("Wetness")) Wet=Param;
            if (Param->ParameterName==TEXT("SnowCover")) Snow=Param;
        }
    if (!Wet || !Snow) return false;
    M->PreEditChange(nullptr);
    auto* Flat=Node<UMaterialExpressionConstant3Vector>(M,-1150,4840);
    Flat->Constant=FLinearColor(0,0,1);
    Data->Normal.Connect(0,Flat);
    KoopSurveyGranite::Bind(M,Granite,Wet,Snow);
    // Raised paths and terrace steps share the same filtered mineral
    // surface but have no water datum. Keep UV1 free for other uses.
    if (!bWaterline)
    {
        M->PostEditChange();
        return true;
    }
    auto Custom=[&](const TCHAR* Name,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,100,Y);
        E->Description=Name;
        E->Code=Code;
        E->OutputType=CMOT_Float4;
        E->Inputs.Reset();
        return E;
    };
    auto* Watermark=Custom(TEXT("Channel masonry"),TEXT(
        "float3 n=ChannelNormal; float h=ChannelLevel.x;\n"
        "float up=smoothstep(.38f,.95f,n.z);\n"
        "float storm=saturate(ChannelRain), snow=saturate(ChannelSnow);\n"
        "float2 q=ChannelWorld.xy-1000.f*round(.001f*ChannelWorld.xy);\n"
        "float2 v=q*.006283185307f; float t=frac(ChannelTime/32.f)*6.283185307f;\n"
        "float px=max(length(ddx(ChannelEye)),length(ddy(ChannelEye)));\n"
        "float nearBand=1.f-smoothstep(2.f,12.f,px);\n"
        "float f=clamp(fwidth(h)*.48f,.001f,.16f);\n"
        "float damp=sin(dot(v,float2(7,3)))+cos(dot(v,float2(-4,11)));\n"
        "float w=h-.018f*damp*nearBand;\n"
        "float pool=1.f-smoothstep(-f,f,w);\n"
        "float soak=1.f-smoothstep(.012f-f,.185f+f,w);\n"
        "float frost=up*(1.f-soak)*snow;\n"
        "float film=max(soak,storm*(.35f+.63f*up));\n"
        "float moss=soak*(1.f-pool*.73f)*saturate(.42f+damp*.15f*nearBand);\n"
        "float3 albedo=ChannelTint*lerp(1.f,float3(.675f,.804f,.51f),moss)*(1.f-.31f*film);\n"
        "float rough=lerp(ChannelRough,min(ChannelRough,.31f),film);\n"
        "// Concentrate light on the bed without introducing emissive\n"
        "// surfaces at night. Use periodic phases on both world axes.\n"
        "float amp=pool*nearBand*(1.f-.86f*storm)*(.28f+.72f*ChannelLevel.y);\n"
        "[branch] if(amp>.001f){\n"
        "  float a=dot(v,float2(12,3))+sin(dot(v,float2(2,6))+t*4.f)+t*3.f;\n"
        "  float b=dot(v,float2(-6,15))+cos(dot(v,float2(-4,2))-t*5.f)-t*4.f;\n"
        "  float r=sin(a)+.84f*cos(b)+.37f*sin(a+b+t);\n"
        "  float beam=exp2(-r*r*7.6f);\n"
        "  albedo*=1.f+amp*up*(.43f*beam-.085f);\n"
        "}\n"
        "return float4(lerp(albedo,float3(.73f,.773f,.82f),frost),lerp(rough,.88f,frost));"),4890);
    auto* UV=Node<UMaterialExpressionTextureCoordinate>(M,-1160,5010);
    UV->CoordinateIndex=1;
    auto* Eye=Node<UMaterialExpressionWorldPosition>(M,-1160,5250);
    Eye->WorldPositionShaderOffset=WPT_CameraRelativeNoOffsets;
    Input(Watermark,TEXT("ChannelWorld"),Node<UMaterialExpressionWorldPosition>(M,-1160,5390));
    Input(Watermark,TEXT("ChannelEye"),Eye);
    Input(Watermark,TEXT("ChannelNormal"),Node<UMaterialExpressionPixelNormalWS>(M,-910,5550));
    Input(Watermark,TEXT("ChannelLevel"),UV);
    Input(Watermark,TEXT("ChannelTime"),Node<UMaterialExpressionTime>(M,-910,5720));
    Input(Watermark,TEXT("ChannelRain"),Wet);
    Input(Watermark,TEXT("ChannelSnow"),Snow);
    Input(Watermark,TEXT("ChannelTint"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Watermark,TEXT("ChannelRough"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
    auto* Colour=Node<UMaterialExpressionComponentMask>(M,460,4810);
    Colour->Input.Connect(0,Watermark);
    Colour->R=Colour->G=Colour->B=true;
    Colour->A=false;
    auto* Gloss=Node<UMaterialExpressionComponentMask>(M,460,5060);
    Gloss->Input.Connect(0,Watermark);
    Gloss->R=Gloss->G=Gloss->B=false;
    Gloss->A=true;
    Data->BaseColor.Connect(0,Colour);
    Data->Roughness.Connect(0,Gloss);
    M->PostEditChange();
    return true;
}
}
