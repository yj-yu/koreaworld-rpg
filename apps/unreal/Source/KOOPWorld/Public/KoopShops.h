#pragma once
#include "KoopFrame.h"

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

    bool Valid() const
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

inline bool SameTransform(const Row& A,const Row& B)
{
    return std::memcmp(&A,&B,offsetof(Row,Tint))==0;
}
inline bool SameLight(const Row& A,const Row& B)
{
    return !std::memcmp(A.Tint,B.Tint,sizeof(A.Tint)) && !std::memcmp(A.Spill,B.Spill,sizeof(A.Spill));
}

struct Batch
{
    const Byte* Bytes=nullptr;
    U32 Count=0;
    Row At(U32 I) const
    {
        Row Item{};
        if (Bytes && I<Count) std::memcpy(&Item,Bytes+I*sizeof(Row),sizeof(Row));
        return Item;
    }
    bool Open(const Byte* Data,std::size_t N)
    {
        *this=Batch{};
        if (!Data || !N || N%sizeof(Row) || N>Limit*sizeof(Row)) return false;
        Batch Next{Data,U32(N/sizeof(Row))};
        U32 Prior=0;
        for (U32 I=0;I<Next.Count;++I)
        {
            const Row Item=Next.At(I);
            if (!Item.Valid() || Item.Kind<Prior) return false;
            Prior=Item.Kind;
        }
        *this=Next;
        return true;
    }
};
}
