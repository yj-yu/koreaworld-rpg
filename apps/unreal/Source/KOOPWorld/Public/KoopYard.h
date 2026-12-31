#pragma once

#include "KoopFrame.h"

// Source order is log, dipper, wish lantern and wind chime. The stream
// includes only visible poses, relative to the enclosing KWF4 tile.
namespace KoopYard
{
using KoopLive::U32;
struct Rigid
{
    KoopLive::Position At;
    float X,Y,Z,W;
    bool Valid() const
    {
        const float L=X*X+Y*Y+Z*Z+W*W;
        return L>.995f && L<1.005f && std::abs(At.X)<=400000.f &&
            std::abs(At.Y)<=400000.f && std::abs(At.Z)<=400000.f;
    }
};
static_assert(sizeof(Rigid)==28,"Unexpected temple rig layout");

struct Sample
{
    U32 Flags=0, Mats=0;
    float Flow=0;
    Rigid Piece[4]{};
    bool Park() const { return (Flags&1u)!=0; }
    bool Visible(U32 Index) const { return Index<4 && (Flags&(2u<<Index))!=0; }

    bool Read(const KoopLive::Byte* Data,U32 Bytes)
    {
        if (!Data || Bytes<4) return false;
        Sample Next;
        std::memcpy(&Next.Flags,Data,4);
        if (!Next.Flags || (Next.Flags & ~31u)) return false;
        U32 At=4;
        if (Next.Park())
        {
            if (Bytes<12) return false;
            std::memcpy(&Next.Mats,Data+4,4);
            std::memcpy(&Next.Flow,Data+8,4);
            if (Next.Mats>65535u || !(Next.Flow>=0.f && Next.Flow<=1.f)) return false;
            At=12;
        }
        for (U32 I=0;I<4;I++) if (Next.Visible(I))
        {
            if (Bytes-At<sizeof(Rigid)) return false;
            std::memcpy(&Next.Piece[I],Data+At,sizeof(Rigid));
            if (!Next.Piece[I].Valid()) return false;
            At+=sizeof(Rigid);
        }
        if (Bytes!=At) return false;
        *this=Next;
        return true;
    }
};
}
