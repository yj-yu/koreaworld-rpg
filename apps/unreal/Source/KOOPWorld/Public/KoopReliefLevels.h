#pragma once
#include <cstdint>
#include "KoopScenery.h"

namespace KoopSurfaces
{
enum class EFinish : std::uint8_t { Original, Yard, Plaza, Tablet, GateTiles, GateTimber, ChannelLetters, Namsan, JamsilCurtain, JamsilSteel, JamsilLights, Lighthouse, Gallery, Yeouido, GateStone, Observatory, JeongjeonTimber, JeongjeonRoof, Bakseok, Garden };

// Only the near cell requests a fitted palace survey. Artist packages
// still take precedence at every distance. The live renderer and the
// asynchronous request must make the same decision for one cell.
inline constexpr bool SurveyInRange(int Layer,bool Nanite)
{
    return Layer==KoopScenery::Streets && Nanite;
}

inline constexpr EFinish InRange(EFinish Finish,int Layer)
{
    if (Layer==KoopScenery::Streets) return Finish;
    // At a kilometre away the handrails, grain and courses are below
    // a pixel. Keep the silhouette and all skyline lights and water.
    switch (Finish)
    {
        case EFinish::Garden:
        case EFinish::Bakseok:
        case EFinish::GateStone:
        case EFinish::GateTimber:
        case EFinish::GateTiles:
        case EFinish::JeongjeonTimber:
        case EFinish::JeongjeonRoof:
            return EFinish::Original;
        default:
            return Finish;
    }
}

// A conventional renderer may only use detail with a profiled fallback.
// The editor checks this same list before committing generated levels.
inline constexpr bool HasRaster(EFinish Finish)
{
    return Finish==EFinish::Garden || Finish==EFinish::Bakseok || Finish==EFinish::JeongjeonRoof || Finish==EFinish::JeongjeonTimber ||
        Finish==EFinish::Observatory || Finish==EFinish::ChannelLetters || Finish==EFinish::Lighthouse ||
        Finish==EFinish::Gallery || Finish==EFinish::JamsilCurtain ||
        Finish==EFinish::JamsilLights || Finish==EFinish::JamsilSteel ||
        Finish==EFinish::Namsan || Finish==EFinish::Yeouido || Finish==EFinish::Plaza ||
        Finish==EFinish::GateStone || Finish==EFinish::GateTimber || Finish==EFinish::GateTiles || Finish==EFinish::Tablet;
}
}
