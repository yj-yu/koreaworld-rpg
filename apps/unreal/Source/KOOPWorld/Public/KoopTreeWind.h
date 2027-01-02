#pragma once

#include <cmath>

// KWF4 sends the game's local flow in m/s, already rotated to north/east.
// Use the browser tree-wind.js pressure law on that sample. The local flow
// can differ from the weather station vector on slopes and beside rivers.
namespace KoopTreeWind
{
struct Bend
{
    float North=0.f,East=0.f;
};

inline Bend Pressure(double North,double East)
{
    const double Speed=std::hypot(North,East);
    if (!(Speed>0.) || !std::isfinite(Speed)) return {};
    const double Wind=Speed<20. ? Speed : 20.;
    const double Scale=.0004*Wind*Wind/Speed;
    return {float(North*Scale),float(East*Scale)};
}

// Rebuild the original x-east, z-south phase at insertion. The tile origin
// stays fixed as the player travels and the UE world origin moves.
inline float Phase(int EastTile,int SouthTile,double NorthCm,double EastCm)
{
    const double East=EastTile*1000.+EastCm*.01,South=SouthTile*1000.-NorthCm*.01;
    return float(std::remainder(East*.21+South*.17,6.283185307179586));
}
}
