#pragma once
#include "KoopFrame.h"

// ONS1. Each position is in cm relative to the current tile. The post
// pivots on the bulb. Each attachment pair defines a sheared local frame.
namespace KoopOnsong
{
using KoopLive::Byte;
using KoopLive::U32;
struct Header
{
    U32 Count,Spans;
    float Power,Strength;
    bool Valid() const
    {
        return Count>0 && Count<=60 && Spans<=Count &&
               Power>=0 && Power<=4 && Strength>=0 && Strength<=2;
    }
};
struct Point
{
    float North,East,Up;
    bool Local() const
    {
        return std::abs(North)<=500000.f && std::abs(East)<=500000.f && std::abs(Up)<=400000.f;
    }
};
struct Pose
{
    Point Bulb;
    float C,S;
    bool Valid() const { return Bulb.Local() && std::abs(C*C+S*S-1.f)<.00002f; }
};
struct Span
{
    Point Start,Along;
    float Vertical,AcrossN,AcrossE;
    Point Apply(float U,float V,float W) const
    {
        return {Start.North+Along.North*U+AcrossN*W,Start.East+Along.East*U+AcrossE*W,
                Start.Up+Along.Up*U+Vertical*V};
    }
    bool Valid() const
    {
        const float Length=std::hypot(Along.North,Along.East);
        return Start.Local() && Length>=100 && Length<=20000 && std::abs(Along.Up)<=5000 &&
               Vertical>=1 && Vertical<=250 && std::abs(AcrossN+100*Along.East/Length)<.002f &&
               std::abs(AcrossE-100*Along.North/Length)<.002f;
    }
};
static_assert(sizeof(Header)==16 && sizeof(Pose)==20 && sizeof(Span)==36);
struct Batch
{
    Header Layout{};
    const Byte* Rows=nullptr;
    U32 Bytes() const { return U32(sizeof(Pose)*Layout.Count+sizeof(Span)*Layout.Spans); }
    Pose At(U32 I) const
    {
        Pose P{};
        if (Rows && I<Layout.Count) std::memcpy(&P,Rows+sizeof(Pose)*I,sizeof(P));
        return P;
    }
    Span Wire(U32 I) const
    {
        Span P{};
        if (Rows && I<Layout.Spans)
            std::memcpy(&P,Rows+sizeof(Pose)*Layout.Count+sizeof(Span)*I,sizeof(P));
        return P;
    }
    bool Open(const Byte* Data,std::size_t Size)
    {
        *this=Batch{};
        if (!Data || Size<sizeof(Header)) return false;
        Batch B;
        std::memcpy(&B.Layout,Data,sizeof(Header));
        if (!B.Layout.Valid() || Size!=sizeof(Header)+B.Bytes()) return false;
        B.Rows=Data+sizeof(Header);
        for (U32 I=0;I<B.Layout.Count;++I) if (!B.At(I).Valid()) return false;
        for (U32 I=0;I<B.Layout.Spans;++I) if (!B.Wire(I).Valid()) return false;
        *this=B;
        return true;
    }
};
}
