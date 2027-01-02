#pragma once

#include "KoopPassers.h"
#include "KoopCrowdView.h"

// FAC1 owns the choice to wear glasses or a mask. KGF1 owns the original
// geometry. Keep the street instances light by referring to those same
// points and triangles only for selected, visible faces.
namespace KoopFacewear
{
using KoopLive::Position;
using KoopLive::U32;
using KoopCrowd::Rig;
inline constexpr int Capacity=12;
inline constexpr float Range2=4500.f*4500.f;

struct Piece
{
    U32 First=0,Count=0,Start=0,Indices=0;

    bool Read(const Rig& Base,const Rig& R,U32 Kind)
    {
        *this=Piece{};
        if (!R.Detailed || (Kind!=7 && Kind!=8) || std::strcmp(Base.Name,R.Name) ||
            Base.Rest.size()>=R.Rest.size() || Base.Triangles.size()>=R.Triangles.size() ||
            Base.Triangles.size()%3 || R.Triangles.size()%3) return false;
        for (U32 I=U32(Base.Rest.size());I<R.Rest.size();++I)
        {
            const auto& V=R.Rest[I];
            if (V.Tags[1]!=float(Kind)) continue;
            if (!Count) First=I;
            if (I!=First+Count || V.UV[0]!=5*257 || V.UV[1]!=1 || V.Tags[0]!=1) return false;
            ++Count;
        }
        if (!Count || Count>256) return false;
        for (U32 T=U32(Base.Triangles.size());T<R.Triangles.size();T+=3)
        {
            U32 Joined=0;
            for (int K=0;K<3;++K)
            {
                const U32 Index=R.Triangles[T+K];
                if (Index>=First && Index<First+Count) ++Joined;
            }
            if (!Joined) continue;
            if (!Indices) Start=T;
            if (Joined!=3 || T!=Start+Indices) return false;
            Indices+=3;
        }
        return Indices && Indices<=1024;
    }
};

struct Shape
{
    Piece Glass,Mask;
    U32 Available=0;
    void Read(const Rig& Base,const Rig& R)
    {
        Available=0;
        if (Glass.Read(Base,R,7)) Available|=KoopCrowd::Glasses;
        if (Mask.Read(Base,R,8)) Available|=KoopCrowd::FaceMask;
    }
};

// The middle distance shader turns the head before applying the pose.
// Reproduce its affine transform once per wearer, including width,
// transition and root rotation. No depth offset or invented position.
struct Anchor
{
    Position Origin{},Axes[3]{};
    void Set(const Rig& R,const KoopCrowd::WalkTable& Clips,U32 Body,U32 Row,
        const KoopLive::Actor& A,const KoopLayers::Gait& G,const KoopLayers::Walk& W,
        const KoopPassers::Instance& Input)
    {
        const bool Moving=Input.V[15]>0;
        const auto P=Moving ? Clips.Sample(R,Body,Row,G,W) : R.Rows[Row];
        const float Width=Moving ? Input.V[14] : 1.f;
        const float Yaw=A.Yaw*.017453292519943295f;
        const float C=std::cos(Yaw)*Width,S=std::sin(Yaw)*Width;
        KoopCrowd::Face F{};
        F.Yaw=Input.V[6];
        const KoopCrowd::Expression E(F,A.Id);
        const auto Point=[&](int Axis)
        {
            KoopCrowd::Vertex V{};
            V.UV[0]=5*257;
            V.UV[1]=1;
            if (Axis>=0) V.P[Axis]=100;
            V=E.Skin(R,V,P,Row,G,F);
            return Position{A.Scale*(V.P[0]*C-V.P[1]*S),A.Scale*(V.P[0]*S+V.P[1]*C),A.Scale*V.P[2]};
        };
        const auto O=Point(-1);
        Origin={O.X+A.At.X,O.Y+A.At.Y,O.Z+A.At.Z};
        for (int I=0;I<3;++I)
        {
            const auto Q=Point(I);
            Axes[I]={(Q.X-O.X)*.01f,(Q.Y-O.Y)*.01f,(Q.Z-O.Z)*.01f};
        }
    }
    Position Place(const KoopCrowd::Vertex& V) const
    {
        Position Result=Origin;
        for (int I=0;I<3;++I)
        {
            Result.X+=Axes[I].X*V.P[I];
            Result.Y+=Axes[I].Y*V.P[I];
            Result.Z+=Axes[I].Z*V.P[I];
        }
        return Result;
    }
};
}
