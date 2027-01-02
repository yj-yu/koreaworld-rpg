#pragma once
#include "KoopFrame.h"

// SHP1 and WBR1 both start with kind, position, yaw and scale.
// The last six floats belong to the specific instance material.
namespace KoopFixtures
{
using KoopLive::Byte;
using KoopLive::U32;
template<class Row>
inline bool SameTransform(const Row& A,const Row& B)
{
    return std::memcmp(&A,&B,offsetof(Row,Tint))==0;
}

template<class Row,U32 Limit>
struct Rows
{
    using Element=Row;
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
        *this=Rows{};
        if (!Data || !N || N%sizeof(Row) || N>Limit*sizeof(Row)) return false;
        Rows Next{Data,U32(N/sizeof(Row))};
        U32 Prior=0,Run=0;
        for (U32 I=0;I<Next.Count;++I)
        {
            const Row Item=Next.At(I);
            Run=Item.Kind==Prior ? Run+1 : 1;
            if (!Item.Valid(Run) || Item.Kind<Prior) return false;
            Prior=Item.Kind;
        }
        *this=Next;
        return true;
    }
};
}
