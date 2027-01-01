#pragma once

#include "KoopMatch.h"
#include <algorithm>

namespace KoopMatch
{
// Local Unreal centimetres. The signed orientation is one turn in 65536
// steps. The three linear tint channels follow the source instance order.
struct StandRow
{
    float At[3];
    std::uint16_t Yaw,Tint[3];
    bool Valid() const
    {
        return std::abs(At[0])<16000.f && std::abs(At[1])<16000.f && At[2]>=0.f && At[2]<6000.f;
    }
    float Angle() const { return float(Yaw)*(360.f/65536.f); }
    float Colour(U32 I) const { return I<3 ? Tint[I]/65535.f : 0.f; }
};
static_assert(sizeof(StandRow)==20);

struct FanPlan
{
    static constexpr U32 Max=4096;
    static constexpr U32 Slice=128;
    static constexpr U32 Casts=4;

    // Partition the original ordered prefix. Consecutive rows use
    // different seated poses, even on a partial draw or a late join.
    static U32 Count(U32 Wanted,U32 Cast)
    {
        return Cast<Casts && Wanted>Cast ? (Wanted-1-Cast)/Casts+1 : 0;
    }

    static bool Check(const Byte* Data,std::size_t Bytes)
    {
        if (!Data || !Bytes || Bytes>Max*sizeof(StandRow) || Bytes%sizeof(StandRow)) return false;
        for (std::size_t At=0; At<Bytes; At+=sizeof(StandRow))
        {
            StandRow Row;
            std::memcpy(&Row,Data+At,sizeof(Row));
            if (!Row.Valid()) return false;
        }
        return true;
    }
    // An already full stand can arrive on the first frame if the visitor
    // joined late. Limit new transforms to one short batch per update.
    static U32 Draw(U32 Present,U32 Wanted,U32 Available)
    {
        if (Wanted>Available || Available>Max) return 0;
        return std::min(Wanted,(Present>Wanted?0u:Present)+Slice);
    }
};
}
