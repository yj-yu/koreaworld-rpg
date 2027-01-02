#pragma once

#include "KoopFrame.h"

// VTC1 is a sparse table of actor indices and 0xRRGGBB sRGB paint.
// The packet owns the bytes. No colour is kept between frames or sessions.
namespace KoopVehicleTint
{
using KoopLive::Byte;
using KoopLive::U32;
inline constexpr U32 White=0xffffffu;

struct Entry
{
    U32 Index,RGB;
};
static_assert(sizeof(Entry)==8,"Unexpected traffic paint layout");

class Batch
{
    const Byte* Rows=nullptr;
    Entry At(U32 I) const
    {
        Entry Item{};
        std::memcpy(&Item,Rows+std::size_t(I)*sizeof(Entry),sizeof(Entry));
        return Item;
    }
public:
    U32 Count=0;

    bool Open(const Byte* Data,std::size_t Size,const KoopLive::Packet& Base)
    {
        *this=Batch{};
        if (!Data || !Size || Size>524288 || Size%sizeof(Entry) ||
            Base.State.Inside || Size/sizeof(Entry)>Base.State.Count) return false;
        Batch Next;
        Next.Rows=Data;
        Next.Count=U32(Size/sizeof(Entry));
        U32 Last=0;
        for (U32 I=0;I<Next.Count;++I)
        {
            const auto Item=Next.At(I);
            if ((I && Item.Index<=Last) || Item.Index>=Base.State.Count ||
                Item.RGB>White || Base.At(Item.Index).Type!=2) return false;
            Last=Item.Index;
        }
        *this=Next;
        return true;
    }

    // Linear pass when drawing in KWF4 order. Initialise Cursor once per
    // frame, including the first frame after a parked car leaves its bay.
    U32 Colour(U32 Index,U32& Cursor) const
    {
        while (Cursor<Count)
        {
            const auto Item=At(Cursor);
            if (Item.Index>=Index) return Item.Index==Index ? Item.RGB : White;
            ++Cursor;
        }
        return White;
    }

    U32 Colour(U32 Index) const
    {
        U32 Lo=0,Hi=Count;
        while (Lo<Hi)
        {
            const U32 Mid=Lo+(Hi-Lo)/2;
            const auto Item=At(Mid);
            if (Item.Index==Index) return Item.RGB;
            if (Item.Index<Index) Lo=Mid+1;
            else Hi=Mid;
        }
        return White;
    }
};
}
