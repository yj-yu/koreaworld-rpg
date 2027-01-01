#pragma once

#include "KoopFrame.h"

// Only placement data. Asset selection and detail live in the local catalog.
namespace KoopTrees
{
using KoopLive::U32;
using KoopLive::I32;
using KoopLive::Byte;
struct Tree
{
    KoopLive::Position Root;
    float Scale,Yaw;
    bool Valid() const
    {
        return Root.X>=-100000 && Root.X<=0 && Root.Y>=0 && Root.Y<=100000 &&
               Root.Z>=-100000 && Root.Z<=400000 &&
               Scale>0 && Scale<=100 && Yaw>=-180 && Yaw<=180;
    }
};
static_assert(sizeof(Tree)==20,"Unexpected tree packing");

// Counts in the optional district layout describe contiguous KTF1 records.
// An older tile or unusable metadata must still draw all of its trees.
struct Groups
{
    static constexpr U32 Kinds=3;
    U32 Counts[Kinds]{};

    static Groups Read(U32 Total,const double* Values=nullptr,std::size_t Size=0)
    {
        const Groups Legacy{{Total,0,0}};
        if (!Values || Size!=Kinds) return Legacy;
        Groups Result;
        U32 Left=Total;
        for (U32 I=0;I<Kinds;++I)
        {
            const double N=Values[I];
            if (!(N>=0 && N<=Left) || N!=static_cast<U32>(N)) return Legacy;
            Result.Counts[I]=static_cast<U32>(N);
            Left-=Result.Counts[I];
        }
        return Left ? Legacy : Result;
    }
};
struct View
{
    // Forest cells are sown up to three times (src/chunk-worker.js).
    static constexpr U32 Max=4u*51u*51u*3u;
    static constexpr U32 Budget=16+sizeof(Tree)*Max;
    const Byte* Records=nullptr;
    U32 Count=0;

    Tree At(U32 I) const
    {
        Tree Value{};
        if (I<Count) std::memcpy(&Value,Records+I*sizeof(Tree),sizeof(Tree));
        return Value;
    }

    bool Open(const Byte* Data,std::size_t Size,I32 East,I32 South)
    {
        *this=View{};
        if (!Data || Size<16 || Size>Budget || std::memcmp(Data,"KTF1",4)) return false;
        I32 Tile[2]; U32 N;
        std::memcpy(Tile,Data+4,sizeof(Tile));
        std::memcpy(&N,Data+12,4);
        if (Tile[0]!=East || Tile[1]!=South || !N || N>Max || Size!=16+sizeof(Tree)*N) return false;
        const View Result{Data+16,N};
        for (U32 I=0;I<N;++I) if (!Result.At(I).Valid()) return false;
        *this=Result;
        return true;
    }
};
}
