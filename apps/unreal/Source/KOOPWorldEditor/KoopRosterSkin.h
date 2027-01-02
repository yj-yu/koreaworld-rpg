#pragma once

#include "KoopMaterials.h"

// Two skin influences at distance, up to four in close shots. Read one joint
// texture layout as the equipment, before rasterising. The normal follows
// the pose as well, including on a turn away from the stadium lights.
namespace KoopRosterSkin
{
inline bool Paint(UMaterial* M)
{
    using namespace KoopMaterials;
    auto* Default=LoadObject<UTexture2D>(nullptr,TEXT("/Engine/EngineResources/DefaultTexture.DefaultTexture"));
    if (!Default) return false;
    M->PreEditChange(nullptr);
    M->SetShadingModel(MSM_DefaultLit);
    M->TwoSided=true;
    M->bUsedWithNanite=false;
    M->bTangentSpaceNormal=false;
    auto* Data=M->GetEditorOnlyData();
    auto* Poses=Node<UMaterialExpressionTextureObjectParameter>(M,-1320,-930);
    Poses->ParameterName=TEXT("SportsJoints");
    Poses->Texture=Default;
    Poses->SamplerType=SAMPLERTYPE_Color;
    Poses->UpdateParameterGuid(true,true);
    auto* A=Node<UMaterialExpressionTextureCoordinate>(M,-1320,-700);
    auto* B=Node<UMaterialExpressionTextureCoordinate>(M,-1320,-560);
    B->CoordinateIndex=1;
    auto* C=Node<UMaterialExpressionTextureCoordinate>(M,-1320,-420);
    auto* D=Node<UMaterialExpressionTextureCoordinate>(M,-1320,-280);
    C->CoordinateIndex=2;
    D->CoordinateIndex=3;
    auto* Which=Node<UMaterialExpressionPreviousFrameSwitch>(M,-1070,-1170);
    auto* Now=Node<UMaterialExpressionConstant>(M,-1320,-1310);
    auto* Earlier=Node<UMaterialExpressionConstant>(M,-1320,-1170);
    Earlier->R=3.f;
    Which->CurrentFrame.Connect(0,Now);
    Which->PreviousFrame.Connect(0,Earlier);
    const auto Custom=[&](const TCHAR* Label,const FString& Body,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-720,Y);
        E->Description=Label;
        E->Code=Body;
        E->Inputs.Reset();
        E->OutputType=CMOT_Float3;
        Input(E,TEXT("BoneMap"),Poses);
        Input(E,TEXT("Joint"),A);
        Input(E,TEXT("Other"),B);
        Input(E,TEXT("Third"),C);
        Input(E,TEXT("Fourth"),D);
        return E;
    };
    const FString PlayerRows = TEXT(
        "int j=int(Joint.x+.5f),k=int(Other.x+.5f),r=int(RowStart);\n"
        "float4 a=BoneMap.Load(int3(r,j,0));\n"
        "float4 b=BoneMap.Load(int3(r+1,j,0));\n"
        "float4 c=BoneMap.Load(int3(r+2,j,0));\n"
        "float w=saturate(Other.y);\n"
        "[branch] if(Third.y+Fourth.y>0.f){\n"
        " int l=int(Third.x+.5f),m=int(Fourth.x+.5f);\n"
        " float4 t=float4(Joint.y,w,Third.y,Fourth.y);\n"
        " t/=max(1.e-6f,dot(t,float4(1,1,1,1)));\n"
        " a=a*t.x+BoneMap.Load(int3(r,k,0))*t.y+BoneMap.Load(int3(r,l,0))*t.z+BoneMap.Load(int3(r,m,0))*t.w;\n"
        " b=b*t.x+BoneMap.Load(int3(r+1,k,0))*t.y+BoneMap.Load(int3(r+1,l,0))*t.z+BoneMap.Load(int3(r+1,m,0))*t.w;\n"
        " c=c*t.x+BoneMap.Load(int3(r+2,k,0))*t.y+BoneMap.Load(int3(r+2,l,0))*t.z+BoneMap.Load(int3(r+2,m,0))*t.w;\n"
        "}else if(w>0.f){\n"
        " a=lerp(a,BoneMap.Load(int3(r,k,0)),w);\n"
        " b=lerp(b,BoneMap.Load(int3(r+1,k,0)),w);\n"
        " c=lerp(c,BoneMap.Load(int3(r+2,k,0)),w);\n"
        "}\n");
    auto* Motion=Custom(TEXT("Sports body"),PlayerRows+TEXT(
        "float4 v=float4(RestPosition,1.f);\n"
        "return float3(dot(a,v),dot(b,v),dot(c,v))-RestPosition;\n"),-960);
    Input(Motion,TEXT("RowStart"),Which);
    Input(Motion,TEXT("RestPosition"),Node<UMaterialExpressionPreSkinnedPosition>(M,-1020,-790));
    Data->WorldPositionOffset.Connect(0,Motion);
    auto* Light=Custom(TEXT("Sports facing"),PlayerRows+TEXT(
        "float3 n=float3(dot(a.xyz,Facing),dot(b.xyz,Facing),dot(c.xyz,Facing));\n"
        "float s=dot(n,n);\n"
        "return s>1.e-10f ? n*rsqrt(max(s,1.e-10f)) : float3(0,0,1);\n"),-490);
    Input(Light,TEXT("RowStart"),Now);
    Input(Light,TEXT("Facing"),Node<UMaterialExpressionVertexNormalWS>(M,-1000,-340));
    auto* Normal=Node<UMaterialExpressionVertexInterpolator>(M,-350,-500);
    Normal->Input.Connect(0,Light);
    Data->Normal.Connect(0,Normal);
    auto* Swatch=Node<UMaterialExpressionVertexColor>(M,-330,-200);
    Data->BaseColor.Connect(0,Swatch);
    Data->Roughness.Connect(4,Swatch);
    M->PostEditChange();
    return true;
}
}
