#pragma once

#include "KoopMatch.h"
#include <algorithm>

namespace KoopMatch
{
// Local Unreal centimetres. The signed orientation is one turn in 65536
// steps. The last three words are the atlas centre in pixels and card rise in mm.
struct StandRow
{
    float At[3];
    std::uint16_t Yaw,Frame[3];
    bool Valid() const
    {
        return std::abs(At[0])<16000.f && std::abs(At[1])<16000.f && At[2]>=0.f && At[2]<6000.f &&
               Frame[0]<512 && Frame[0]%64==32 && Frame[1]<512 && Frame[1]%128==64 &&
               Frame[2]>=1400 && Frame[2]<=1800;
    }
    float Angle() const { return float(Yaw)*(360.f/65536.f); }
};
static_assert(sizeof(StandRow)==20);

struct FanPlan
{
    static constexpr U32 Max=16384;
    static constexpr U32 Slice=500;
    static constexpr U32 Casts=20;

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
