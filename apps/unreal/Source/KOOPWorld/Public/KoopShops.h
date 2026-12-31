#pragma once
#include "KoopFixtures.h"

// SHP1. Tile centimetres in the same yaw convention as STR1. The two
// halves of the shared door and shutter batch have positive scales here.
namespace KoopShops
{
using KoopLive::Byte;
using KoopLive::U32;
inline constexpr U32 Kinds=14,Limit=128;

struct Row
{
    U32 Kind;
    float North,East,Up,C,S,Width,Height,Depth;
    float Tint[3],Spill[3];

    bool Valid(U32=1) const
    {
        if (!(Kind<Kinds && std::abs(North)<=500000 && std::abs(East)<=500000 && std::abs(Up)<=400000 &&
            std::abs(C*C+S*S-1.f)<.00002f && Width>=.01f && Width<=32.f && Height>=.01f &&
            Height<=32.f && Depth>=.01f && Depth<=64.f)) return false;
        for (float V:Tint) if (!(V>=0.f && V<=8.f)) return false;
        for (float V:Spill) if (!(V>=0.f && V<=1.f)) return false;
        return true;
    }
};
static_assert(sizeof(Row)==60,"Unexpected storefront packing");

using KoopFixtures::SameTransform;
inline bool SameLight(const Row& A,const Row& B)
{
    return !std::memcmp(A.Tint,B.Tint,sizeof(A.Tint)) && !std::memcmp(A.Spill,B.Spill,sizeof(A.Spill));
}

using Batch=KoopFixtures::Rows<Row,Limit>;
}
