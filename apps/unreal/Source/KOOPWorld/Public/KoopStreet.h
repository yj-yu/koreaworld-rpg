#pragma once
#include "KoopFrame.h"

// STR1. Centimetres relative to the current tile. One shared pool under
// twin campus heads, two independent head positions under each canopy.
namespace KoopStreet
{
using KoopLive::Byte;
using KoopLive::U32;
enum Model : U32 { Shelter=1, Twin=2 };
struct Light
{
    float North,East,Up,Strength;
};
struct Mount
{
    float Offset,Height,Strength,Led;
    bool Valid() const
    {
        return Offset>0 && Offset<500 && Height>0 && Height<500 &&
            Strength>0 && Strength<=1 && Led>0 && Led<2000;
    }
};
struct Pose
{
    U32 Kind;
    float North,East,Up,C,S,Gain;
    bool Valid() const
    {
        return ((Kind==Shelter && Gain==1.f) || (Kind==Twin && Gain>0 && Gain<=4)) && std::abs(North)<=500000 && std::abs(East)<=500000 &&
            std::abs(Up)<=400000 && std::abs(C*C+S*S-1.f)<.00002f;
    }
    Light Head(const Mount& Kit,float Sign) const
    {
        if (Kind==Twin) return {North,East,Up+Kit.Led,Gain};
        return {North+Sign*Kit.Offset*S,East+Sign*Kit.Offset*C,Up+Kit.Height,Kit.Strength};
    }
};
static_assert(sizeof(Mount)==16 && sizeof(Pose)==28,"Unexpected street layout packing");

struct Batch
{
    const Byte* Bytes=nullptr;
    Mount Kit{};
    U32 Count=0;
    Pose At(U32 I) const
    {
        Pose P{};
        if (Bytes && I<Count) std::memcpy(&P,Bytes+sizeof(Mount)+I*sizeof(P),sizeof(P));
        return P;
    }
    bool Open(const Byte* Start,std::size_t Size)
    {
        *this=Batch{};
        if (!Start || Size<=sizeof(Mount) || Size>sizeof(Mount)+224*sizeof(Pose) ||
            (Size-sizeof(Mount))%sizeof(Pose)) return false;
        Batch B;
        B.Bytes=Start;
        B.Count=U32((Size-sizeof(Mount))/sizeof(Pose));
        std::memcpy(&B.Kit,Start,sizeof(Mount));
        if (!B.Kit.Valid()) return false;
        U32 Shelters=0,Twins=0;
        for (U32 I=0;I<B.Count;++I)
        {
            const auto Row=B.At(I);
            if (!Row.Valid() || (Row.Kind==Shelter ? ++Shelters>160 : ++Twins>64)) return false;
        }
        *this=B;
        return true;
    }
};
}
