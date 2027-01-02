#pragma once

#include "../KOOPWorld/Public/KoopMesh.h"
#include <algorithm>
#include <cmath>
#include <vector>

// A seat has one occupant. Share each of the existing twenty citizens
// across the stand. Only the near two levels need a solid model.
namespace KoopSupportMould
{
using KoopGeometry::Vertex;
using KoopGeometry::View;
using U32=std::uint32_t;

// The existing posed citizens carry separate indexed islands for hands,
// trousers, hair and clothing. Use the whole connected jacket or sleeve,
// including its cuffs. One horizontal split would also dye skin in a lap.
struct Island
{
    U32 Parent;
    float Low,High;
    bool Jacket(float Sit,float Rise) const
    {
        return Low>Sit && Low<Sit+.32f*Rise && High>Sit+.46f*Rise && High<Sit+.85f*Rise;
    }
};

inline std::vector<Island> Fabrics(const View& Person)
{
    std::vector<Island> Pieces(Person.Vertices);
    for (U32 I=0;I<Person.Vertices;++I)
    {
        const float Z=Person.At(I).P[2];
        Pieces[I]={I,Z,Z};
    }
    const auto Root=[&](U32 I)
    {
        while (I!=Pieces[I].Parent)
        {
            Pieces[I].Parent=Pieces[Pieces[I].Parent].Parent;
            I=Pieces[I].Parent;
        }
        return I;
    };
    for (U32 I=0;I<Person.Indices;I+=3)
    {
        const auto P=Root(Person.Index(I));
        auto& A=Pieces[P];
        for (U32 J=1;J<3;++J)
        {
            auto& B=Pieces[Root(Person.Index(I+J))];
            B.Parent=P;
            A.Low=std::min(A.Low,B.Low);
            A.High=std::max(A.High,B.High);
        }
    }
    for (U32 I=0;I<Person.Vertices;++I) Pieces[I].Parent=Root(I);
    return Pieces;
}

struct Mesh
{
    U32 Vertices=0,Indices=0;
    std::vector<Vertex> Points;
    std::vector<U32> Faces;
    Vertex At(U32 I) const { return Points[I]; }
    U32 Index(U32 I) const { return Faces[I]; }

    bool Fit(const View& Far,const View& Person)
    {
        if (Far.Vertices!=4 || Far.Indices!=6 || Vertices || Person.Vertices<64 || Person.Vertices>16384 ||
            !Person.Indices || Person.Indices>98304) return false;
        float Hip=80.f,Top=0.f;
        for (U32 I=0;I<Person.Vertices;++I)
        {
            const auto V=Person.At(I);
            if (!(std::abs(V.P[0])<100.f && std::abs(V.P[1])<60.f && V.P[2]>-8.f && V.P[2]<180.f)) return false;
            Top=std::max(Top,V.P[2]);
            if (V.P[0]>-12.f && std::abs(V.P[1])<14.f && V.P[2]>32.f) Hip=std::min(Hip,V.P[2]);
        }
        if (!(Hip>=33.f && Hip<=52.f && Top-Hip>45.f)) return false;
        const auto Pieces=Fabrics(Person);
        for (U32 I=0;I<Person.Vertices;++I)
        {
            auto V=Person.At(I);
            const float Y=V.P[1],Z=V.P[2];
            // Eased clearance for elbows in a half-metre seat, leaving
            // the face, torso centre and spacing of the eyes untouched.
            const float T=std::max(std::abs(Y)-16.f,0.f)/8.f;
            const float Bend=std::tanh(T);
            if (T>0.f)
            {
                V.P[1]=std::copysign(16.f+8.f*Bend,Y);
                V.N[1]/=std::max(.06f,1.f-Bend*Bend);
            }
            // The new single seat is at the sole plane.
            const float Lift=(43.f-Hip);
            V.P[2]=Z+Lift*std::clamp(Z/Hip,0.f,1.f);
            if (Z<Hip) V.N[2]*=Hip/43.f;
            const float Length=std::sqrt(V.N[0]*V.N[0]+V.N[1]*V.N[1]+V.N[2]*V.N[2]);
            if (Length>1.e-5f) for (auto& A:V.N) A/=Length;
            const float Shirt=Pieces[Pieces[I].Parent].Jacket(Hip,Top-Hip)?1.f:0.f;
            V.Tags[0]=1.f;
            V.Tags[1]=Shirt;
            Points.push_back(V);
        }
        for (U32 I=0;I<Person.Indices;++I) Faces.push_back(Vertices+Person.Index(I));
        Vertices+=Person.Vertices;
        Indices+=Person.Indices;
        return true;
    }
};
}

#if defined(WITH_EDITOR) && WITH_EDITOR
#include "KoopMaterials.h"

namespace KoopSupportMould
{
// This graph shares the stand cook key. A new spectator atlas or a
// different near fit must not invalidate the rest of the city's assets.
inline void Paint(UMaterial* M,const KoopMaterials::FLayer& Sheet)
{
    using namespace KoopMaterials;
    M->PreEditChange(nullptr);
    M->SetShadingModel(MSM_DefaultLit);
    M->TwoSided=true;
    M->bUsedWithInstancedStaticMeshes=true;
    M->bUsedWithNanite=false;
    M->BlendMode=BLEND_Masked;
    M->OpacityMaskClipValue=.36f;
    auto* Data=M->GetEditorOnlyData();
    auto* Atlas=Node<UMaterialExpressionTextureObjectParameter>(M,-1120,-650);
    Atlas->ParameterName=TEXT("SupporterSheet");
    Atlas->Texture=Sheet.Texture;
    Atlas->SamplerType=Sheet.Sampler;
    auto* Tag=Node<UMaterialExpressionTextureCoordinate>(M,-900,-180);
    Tag->CoordinateIndex=1;
    const auto Custom=[&](const TCHAR* Title,const FString& Code,int32 Y)
    {
        auto* E=Node<UMaterialExpressionCustom>(M,-380,Y);
        E->Description=Title;
        E->Code=Code;
        E->OutputType=CMOT_Float4;
        E->Inputs.Reset();
        Input(E,TEXT("Sheet"),Atlas);
        Input(E,TEXT("Tint"),Node<UMaterialExpressionVertexColor>(M,-910,-500));
        Input(E,TEXT("Ribbon"),Node<UMaterialExpressionTextureCoordinate>(M,-910,-350));
        Input(E,TEXT("RoadTag"),Tag);
        const TCHAR* Names[]={TEXT("SeatU"),TEXT("SeatV"),TEXT("HeightRatio")};
        for (int32 I=0;I<3;++I)
        {
            auto* Index=Node<UMaterialExpressionPerInstanceCustomData>(M,-1250,170*I);
            Index->DataIndex=I;
            auto* Vary=Node<UMaterialExpressionVertexInterpolator>(M,-920,170*I);
            Vary->Input.Connect(0,Index);
            Input(E,Names[I],Vary);
        }
        return E;
    };
    // Zero is the original quad. The other two levels use the solid
    // citizen. Only the coat takes the seated spectator's team colour.
    auto* Crowd=Custom(TEXT("Supporter atlas"),TEXT(
        "float2 cell=float2(SeatU,SeatV);\n"
        "float2 local=float2(Ribbon.x,1.f-Ribbon.y*HeightRatio);\n"
        "float2 texels=(local-.5f)*float2(62.f,126.f);\n"
        "float2 dx=ddx(texels),dy=ddy(texels);\n"
        "[branch] if(RoadTag.x>.5f){\n"
        "    float3 coat=Sheet.SampleLevel(SheetSampler,cell-float2(0.f,5.f/512.f),3.f).rgb;\n"
        "    float3 cloth=coat*(.55f+.7f*sqrt(saturate(Tint)));\n"
        "    return float4(lerp(Tint,cloth,saturate(RoadTag.y)*.93f),1.f);\n"
        "}\n"
        "float level=clamp(.5f*log2(max(1.f,max(dot(dx,dx),dot(dy,dy)))),0.f,2.5f);\n"
        "float2 pad=max(1.f,exp2(level)*.82f).xx;\n"
        "float2 edge=float2(32.f,64.f)-pad;\n"
        "float4 card=Sheet.SampleLevel(SheetSampler,cell+clamp(texels,-edge,edge)/512.f,level);\n"
        "card.a*=step(0.f,local.y);\n"
        "return card;\n"),-340);
    auto Mask=[&](bool bAlpha,int32 Y)
    {
        auto* Out=Node<UMaterialExpressionComponentMask>(M,-140,Y);
        Out->Input.Connect(0,Crowd);
        Out->R=Out->G=Out->B=!bAlpha;
        Out->A=bAlpha;
        return Out;
    };
    Data->BaseColor.Connect(0,Mask(false,-330));
    Data->OpacityMask.Connect(0,Mask(true,-160));
    auto* Cloth=Node<UMaterialExpressionConstant>(M,-160,150);
    Cloth->R=.9f;
    Data->Roughness.Connect(0,Cloth);
    M->PostEditChange();
}
}
#endif
