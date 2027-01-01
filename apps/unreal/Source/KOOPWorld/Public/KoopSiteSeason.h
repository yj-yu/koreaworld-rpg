#pragma once

#include "KoopFrame.h"

namespace KoopSiteSeason
{
using KoopLive::U32;
using KoopLive::Byte;
enum Feature : U32 { Stone=1,Leaves=2,Piers=4,Trunks=8,Crowns=16,Course=32 };

struct State
{
    U32 Active=0;
    float Colour[3]={1,1,1};
    bool Open(const Byte* Bytes,U32 Length)
    {
        *this={};
        if (!Bytes || (Length!=4 && Length!=16)) return false;
        State Next;
        std::memcpy(&Next.Active,Bytes,4);
        const U32 F=Next.Active;
        if (!F || F>63 || ((F&Leaves) && !(F&Stone)) || ((F&Crowns) && !(F&Trunks)) ||
            bool(F&Trunks)!=(Length==16)) return false;
        if (F&Trunks)
        {
            std::memcpy(Next.Colour,Bytes+4,12);
            for (float Channel:Next.Colour) if (!KoopLive::Level(Channel)) return false;
        }
        *this=Next;
        return true;
    }
};
}
