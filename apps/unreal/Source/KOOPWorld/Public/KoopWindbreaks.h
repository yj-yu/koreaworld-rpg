#pragma once
#include "KoopFixtures.h"

namespace KoopWindbreaks
{
using KoopLive::U32;
inline constexpr U32 Kinds=2,Limit=126;
struct Row
{
    U32 Kind;
    float North,East,Up,C,S,Width,Height,Depth;
    float Tint[3],LocalNorth,LocalEast,Season;

    bool Valid(U32 Count) const
    {
        if (!(Kind<Kinds && Count<=(Kind ? 66u : 60u) &&
              std::abs(North)<=500000 && std::abs(East)<=500000 && std::abs(Up)<=400000 &&
              std::abs(C*C+S*S-1.f)<.00002f && Width>=.0001f && Width<=2.f &&
              Depth==Width && Height>=.0001f && Height<=2.f &&
              LocalNorth*LocalNorth+LocalEast*LocalEast<=.548f*Width*Width &&
              Season>=0 && Season<=3 && Season==std::floor(Season))) return false;
        for (float V:Tint) if (!(V>=0.f && V<=2.f)) return false;
        return true;
    }

    // FTransform handles yaw and scale. The two local height derivatives
    // still refer to the original unscaled vertex. Their rotated versions
    // correct the normal after applying the slope in the material.
    float GradeNorth() const {return (C*LocalNorth+S*LocalEast)/Width;}
    float GradeEast() const {return (C*LocalEast-S*LocalNorth)/Width;}
};
static_assert(sizeof(Row)==60,"Unexpected windbreak packing");
using Batch=KoopFixtures::Rows<Row,Limit>;
}
