#pragma once
#include "KoopFrame.h"
#include <cmath>
#include <cstring>

namespace KoopMoon
{
using KoopLive::Byte;
using KoopLive::U32;

// LUN1. Only the original game decides whether to draw a moon. While
// the optional painting is in flight the source phase is always usable.
struct Disc
{
    U32 Revision=0;
    float Distance=0,Radius=0,Opacity=0;
    float X=0,Y=0,Z=0,Cos=0,Sin=0;

    bool Valid(const KoopLive::Frame& F) const
    {
        return !F.Inside && F.MoonAltitude>0 && F.Altitude<0 &&
            Distance>=1000 && Distance<=50000 && Radius>.001f*Distance && Radius<.02f*Distance &&
            Opacity>=0 && Opacity<=1 && std::abs(std::hypot(X,Y,Z)-1.f)<.001f &&
            std::abs(std::hypot(Cos,Sin)-1.f)<.001f;
    }
};
static_assert(sizeof(Disc)==36,"Moon light layout");

// One sRGB atlas per active session. Match the header even when an old
// read completes after the user jumps to a different date or save.
inline constexpr U32 Width=192,Height=288,Header=16,Bytes=Header+4*Width*Height;
inline bool Matches(const Byte* Data,std::size_t Size,U32 Session,U32 Revision)
{
    if (!Data || Size!=Bytes || !Session || !Revision || std::memcmp(Data,"KML1",4)) return false;
    U32 Fields[3];
    std::memcpy(Fields,Data+4,sizeof(Fields));
    return Fields[0]==Session && Fields[1]==Revision && Fields[2]==Width;
}
}
