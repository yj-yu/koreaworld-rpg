#pragma once
#include "KoopMaterials.h"
#include "KoopGranite.h"
#include "Materials/MaterialExpressionConstant2Vector.h"

namespace KoopGateStoneFinish
{
inline bool Bind(UMaterial* M,UTexture2D* Map,int32 ChartIndex,bool bPaving=false)
{
    using namespace KoopMaterials;
    if (!Map || Map->SRGB || Map->Source.GetSizeX()!=KoopGranite::Edge ||
        Map->Source.GetSizeY()!=KoopGranite::Edge ||
        Map->AddressX!=TA_Wrap || Map->AddressY!=TA_Wrap) return false;
    auto* Data=M->GetEditorOnlyData();
    if (bool(M->TwoSided)!=bPaving || !Data->BaseColor.Expression || !Data->EmissiveColor.Expression ||
        !Data->Roughness.Expression || Data->Normal.Expression || Data->AmbientOcclusion.Expression)
        return false;
    UMaterialExpressionScalarParameter *Wet=nullptr,*Snow=nullptr;
    for (const auto& Item:M->GetExpressionCollection().Expressions)
    {
        if (auto* Scalar=Cast<UMaterialExpressionScalarParameter>(Item.Get()))
        {
            if (Scalar->ParameterName==TEXT("Wetness")) Wet=Scalar;
            if (Scalar->ParameterName==TEXT("SnowCover")) Snow=Scalar;
        }
    }
    if (!Wet || !Snow) return false;
    M->PreEditChange(nullptr);
    auto* Chart=Node<UMaterialExpressionTextureCoordinate>(M,-420,2820);
    Chart->CoordinateIndex=ChartIndex;
    auto* Rock=Node<UMaterialExpressionTextureObjectParameter>(M,-470,3060);
    Rock->Texture=Map;
    Rock->SamplerType=SAMPLERTYPE_LinearColor;
    Rock->ParameterName=TEXT("Granite");
    Rock->UpdateParameterGuid(true,true);
    auto* Face=Node<UMaterialExpressionVertexInterpolator>(M,-470,3290);
    Face->Input.Connect(0,Node<UMaterialExpressionVertexNormalWS>(M,-950,3290));
    auto Custom=[&](const TCHAR* Title,const TCHAR* Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,840,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float3;
        E->Inputs.Reset();
        return E;
    };
    auto* Block=Custom(TEXT("Gate granite"),TEXT(
        "// One spare channel per source (UV0 or UV2). Only carved faces\n"
        "// have a positive grain coordinate. All distances are centimetres.\n"
        "float2 dx=ddx(StoneCm),dy=ddy(StoneCm);\n"
        "float pixel=max(length(dx),length(dy));\n"
        "float influence=1.f-smoothstep(.98f,3.2f,pixel);\n"
        "BlockNormal=float3(0.f,0.f,1.f);\n"
        "BlockRough=Finish;\n"
        "BlockLight=Light.rgb;\n"
        "BlockAO=1.f;\n"
        "[branch] if (StoneCm.x<1.f || influence<=0.f) return Day.rgb;\n"
        "// The second cut is rotated and four times wider. Transform slopes\n"
        "// back into the same tangent basis before combining both scales.\n"
        "float2x2 turn=float2x2(.8f,-.6f,.6f,.8f);\n"
        "float coarse=1.f/163.84f;\n"
        "float4 bed=Rock.SampleGrad(RockSampler,mul(turn,StoneCm)*coarse,\n"
        "    mul(turn,dx)*coarse,mul(turn,dy)*coarse);\n"
        "float detail=1.f-smoothstep(.065f,.54f,pixel);\n"
        "float4 grit=float4(128.f/255.f,128.f/255.f,.494f,.445f);\n"
        "[branch] if (detail>0.f) {\n"
        "    grit=Rock.SampleGrad(RockSampler,StoneCm/40.96f,dx/40.96f,dy/40.96f);\n"
        "}\n"
        "float pores=saturate(.42f*bed.a+.58f*grit.a);\n"
        "float mica=detail*(1.f-smoothstep(.05f,.285f,grit.b));\n"
        "float quartz=detail*smoothstep(.62f,.91f,grit.b);\n"
        "float3 tint=float3(1.f,.991f,.98f);\n"
        "float grain=(bed.b-.494f)*.52f+(grit.b-.494f)*1.26f*detail;\n"
        "tint+=grain+quartz*float3(-.05f,.01f,.087f)-mica*float3(.18f,.13f,.096f);\n"
        "// Weathered Cheomseongdae stone. The gates pass a constant zero.\n"
        "// Break up the baked runoff using the existing two mineral samples.\n"
        "float growth=0.f,spots=0.f;\n"
        "if (Wear.x>0.f) {\n"
        "    float film=Wear.x+(bed.b-.494f)*.57f+(bed.a-.445f)*.39f;\n"
        "    float crystal=detail*((grit.b-.494f)*.8f+(grit.a-.445f)*.6f);\n"
        "    float patch=film+crystal;\n"
        "    float blur=.046f*smoothstep(.23f,1.64f,pixel);\n"
        "    float colony=smoothstep(.548f-blur,.688f+blur,patch);\n"
        "    float iron=smoothstep(.502f,.761f,Wear.y-crystal*.62f)*(1.f-.75f*colony);\n"
        "    float wash=smoothstep(.32f,.68f,film);\n"
        "    float rind=colony*(1.f-smoothstep(.667f,.777f+blur,patch));\n"
        "    spots=smoothstep(.715f,.879f,patch+1.12f*crystal);\n"
        "    growth=colony*smoothstep(.37f,.72f,Wear.x);\n"
        "    tint*=lerp(1.f,float3(1.118f,.871f,.592f),iron);\n"
        "    tint*=lerp(1.f,float3(.641f,.657f,.629f),wash);\n"
        "    tint*=lerp(1.f,float3(.551f,.598f,.518f),growth);\n"
        "    tint=lerp(tint,float3(.685f,.756f,.484f),rind*.55f);\n"
        "    tint=lerp(tint,float3(1.54f,1.72f,1.79f),spots*.87f);\n"
        "}\n"
        "float facing=FaceNormal.z*rsqrt(max(dot(FaceNormal,FaceNormal),.000001f));\n"
        "float ledge=smoothstep(.36f,.9f,facing);\n"
        "float catchment=saturate(.09f+.76f*smoothstep(-.72f,.57f,facing)+.15f*ledge+.09f*growth);\n"
        "float wet=saturate(Wetness)*catchment;\n"
        "float absorb=wet*lerp(.21f,.58f,pores);\n"
        "float snow=saturate(SnowCover)*ledge*saturate(.68f+.59f*pores);\n"
        "float polish=saturate(wet*(1.25f-.42f*pores));\n"
        "tint=max(.12f,tint)*(1.f-absorb);\n"
        "float3 colour=lerp(Day.rgb*tint,float3(.76f,.805f,.87f),snow);\n"
        "// Diffuse return only. The original night map and its colour stay\n"
        "// authoritative and black texels stay dark, even under snow.\n"
        "BlockLight=Light.rgb*lerp(float3(1.f,1.f,1.f),lerp(tint,1.f,snow),.72f*influence);\n"
        "float2 slope=mul(bed.rg*255.f-128.f,turn)*(.176f/127.f);\n"
        "slope+=(grit.rg*255.f-128.f)*(.414f/127.f)*detail;\n"
        "slope*=influence*(1.f-.24f*growth+.086f*spots)*(1.f-.37f*polish)*(1.f-.84f*snow);\n"
        "BlockNormal=normalize(float3(slope,1.f));\n"
        "float dry=Finish+.036f*growth+.019f*spots+.135f*(pores-.445f)-.085f*quartz-.091f*mica;\n"
        "float shine=lerp(dry,.244f+.084f*pores,polish);\n"
        "BlockRough=lerp(Finish,clamp(lerp(shine,.925f,snow),.238f,.97f),influence);\n"
        "BlockAO=1.f-.27f*influence*smoothstep(.54f,.91f,pores)*(1.f-polish)*(1.f-snow);\n"
        "return lerp(Day.rgb,colour,influence);"),2660);
    Input(Block,TEXT("Rock"),Rock);
    Input(Block,TEXT("StoneCm"),Chart);
    Input(Block,TEXT("FaceNormal"),Face);
    if (ChartIndex==0)
    {
        auto* Age=Node<UMaterialExpressionTextureCoordinate>(M,-470,3580);
        Age->CoordinateIndex=1;
        Input(Block,TEXT("Wear"),Age);
    }
    else
    {
        auto* Clean=Node<UMaterialExpressionConstant2Vector>(M,-470,3580);
        Clean->R=Clean->G=0.f;
        Input(Block,TEXT("Wear"),Clean);
    }
    Input(Block,TEXT("Wetness"),Wet);
    Input(Block,TEXT("SnowCover"),Snow);
    Input(Block,TEXT("Day"),Data->BaseColor.Expression,Data->BaseColor.OutputIndex);
    Input(Block,TEXT("Light"),Data->EmissiveColor.Expression,Data->EmissiveColor.OutputIndex);
    Input(Block,TEXT("Finish"),Data->Roughness.Expression,Data->Roughness.OutputIndex);
    Output(Block,TEXT("BlockNormal"),CMOT_Float3);
    Output(Block,TEXT("BlockLight"),CMOT_Float3);
    Output(Block,TEXT("BlockRough"),CMOT_Float1);
    Output(Block,TEXT("BlockAO"),CMOT_Float1);
    Data->BaseColor.Connect(0,Block);
    Data->Normal.Connect(1,Block);
    Data->EmissiveColor.Connect(2,Block);
    Data->Roughness.Connect(3,Block);
    Data->AmbientOcclusion.Connect(4,Block);
    M->PostEditChange();
    return true;
}
}
