#pragma once
#include <cstdint>

namespace KoopSurfaces
{
enum class EFinish : std::uint8_t { Original, Yard, Plaza, Tablet, GateTiles, GateTimber, ChannelLetters, Namsan, JamsilCurtain, JamsilSteel, JamsilLights, Lighthouse, Gallery, Yeouido, GateStone, Observatory, JeongjeonTimber, JeongjeonRoof, Bakseok, Garden };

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
