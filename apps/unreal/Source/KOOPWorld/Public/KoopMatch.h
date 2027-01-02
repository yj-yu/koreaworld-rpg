#pragma once

#include "KoopScene.h"
#include <cmath>
#include <cstring>

// Rigid bodies in the source sports mesh. A fixed number of 3x4 matrices
// replaces a full vertex upload. The root translation is in centimetres
// relative to the base view. Rigid translations are local to that root.
namespace KoopMatch
{
using KoopLive::Byte;
using KoopLive::U32;

constexpr U32 MaxJoints=256;
enum Field : U32 { Football=1, Diamond=2, Dome=3 };
struct Header
{
    U32 Mesh,Kind,Joints;
    float Night,Roughness,Centre[3];
    bool Valid() const
    {
        if (!KoopScene::Id(Mesh) || Kind<Football || Kind>Dome || !Joints || Joints>MaxJoints ||
            !(Night>=0.f && Night<=1.f && Roughness>=0.f && Roughness<=1.f)) return false;
        for (float V:Centre) if (!(std::abs(V)<1.e6f)) return false;
        return true;
    }
};
static_assert(sizeof(Header)==32);

struct Rigid
{
    float A[3][4];
    bool Valid() const
    {
        float Scale=0.f;
        for (int Row=0; Row<3; ++Row)
        {
            if (!(std::abs(A[Row][3])<=40000.f)) return false;
            const float Length=Dot(Row,Row);
            if (!Row) Scale=Length;
            if (!(Length<=64.f && std::abs(Length-Scale)<=Scale*.0002f)) return false;
            for (int J=0; J<Row; ++J) if (!(std::abs(Dot(Row,J))<=Scale*.0002f)) return false;
        }
        if (Scale==0.f) return A[0][3]==0.f && A[1][3]==0.f && A[2][3]==0.f;
        return Scale>1.e-8f;
    }
    float Dot(int J,int K) const
    {
        return A[J][0]*A[K][0]+A[J][1]*A[K][1]+A[J][2]*A[K][2];
    }
};
static_assert(sizeof(Rigid)==48);

// Uploaded as one row of six RGBA32F texels. Hold a newly visible joint
// at its true pose on the first frame and collapse a hidden one at once.
struct History
{
    Rigid Current{},Previous{};
    bool Advance(const Rigid& Pose,bool Cut)
    {
        const bool Stable=std::memcmp(&Pose,&Current,sizeof(Pose))==0;
        if (Stable && !std::memcmp(&Pose,&Previous,sizeof(Pose))) return false;
        Previous=Cut || Current.Dot(0,0)==0.f || Pose.Dot(0,0)==0.f ? Pose : Current;
        Current=Pose;
        return true;
    }
};
static_assert(sizeof(History)==96);

struct Supporters
{
    U32 Count=0;
    float Centre[3]{};
    bool Valid(const Header& Match) const
    {
        if (Match.Kind!=Football || !Count || Count>16384) return false;
        for (U32 I=0;I<3;++I) if (!(std::abs(Centre[I]-Match.Centre[I])<=400.f)) return false;
        return true;
    }
};
static_assert(sizeof(Supporters)==16);

struct View
{
    Header Info{};
    Supporters Fans;
    U32 Print=0;
    const Byte* Rows=nullptr;
    Rigid At(U32 I) const
    {
        Rigid Pose{};
        if (Rows && I<Info.Joints) std::memcpy(&Pose,Rows+I*sizeof(Rigid),sizeof(Pose));
        return Pose;
    }
    bool Open(const Byte* Data,std::size_t Bytes)
    {
        *this={};
        View Next;
        if (!Data || Bytes<sizeof(Header)) return false;
        std::memcpy(&Next.Info,Data,sizeof(Header));
        if (!Next.Info.Valid()) return false;
        const auto Tail=sizeof(Header)+sizeof(Rigid)*Next.Info.Joints;
        if (Next.Info.Kind!=Football && Bytes==Tail+sizeof(U32))
        {
            std::memcpy(&Next.Print,Data+Tail,sizeof(U32));
            if (!KoopScene::Id(Next.Print) || Next.Print==Next.Info.Mesh) return false;
        }
        else if (Bytes!=Tail)
        {
            if (Bytes!=Tail+sizeof(Supporters)) return false;
            std::memcpy(&Next.Fans,Data+Tail,sizeof(Supporters));
            if (!Next.Fans.Valid(Next.Info)) return false;
        }
        Next.Rows=Data+sizeof(Header);
        for (U32 I=0; I<Next.Info.Joints; ++I) if (!Next.At(I).Valid()) return false;
        *this=Next;
        return true;
    }
};

inline bool Printed(const KoopGeometry::Vertex& V)
{
    return (V.Tags[0]==-1.f && V.Tags[1]==-1.f) ||
           (V.Tags[0]>=0.f && V.Tags[0]<=1.f && V.Tags[1]>=0.f && V.Tags[1]<=1.f);
}

inline bool Vertex(const KoopGeometry::Vertex& V,U32 Joints)
{
    if (!(V.UV[0]>=0.f && V.UV[0]<Joints && V.UV[0]==std::floor(V.UV[0]) &&
        V.UV[1]>=0.f && V.UV[1]<=1.f)) return false;
    if (!Printed(V)) return false;
    for (float P:V.P) if (!(std::abs(P)<=40000.f)) return false;
    return true;
}
}
