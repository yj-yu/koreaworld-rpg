#pragma once

#include <algorithm>
#include <cmath>

// Unit conversion and the distance transition are shared with the
// portable reader. Component positions are centimetres, lens areas m^2.
namespace KoopPitch
{
constexpr double Inner=17500.,Outer=21800.,Wake=23000.,Sleep=25500.;
constexpr double Reach=20500.;
constexpr unsigned MaxBanks=8;
constexpr float Fill=.22f;
constexpr float MinimumLens=.12f; // lens floor in KoopMaterials.h

inline float Blend(double Distance)
{
    if (!std::isfinite(Distance) || Distance<0.) return 0.f;
    const double T=std::clamp((Outer-Distance)/(Outer-Inner),0.,1.);
    return float(T*T*(3.-2.*T));
}
inline bool Warm(double Distance,bool Live)
{
    return Distance>=0. && Distance<(Live ? Sleep : Wake);
}
inline float FieldNight(float Original,float Weight)
{
    // Preserve a little of the baked bounce. The existing shader applies
    // lerp(.12,1,Night), so setting Night to zero cannot turn it off.
    const float Base=MinimumLens+(1.f-MinimumLens)*Original;
    return std::max(0.f,Original-Base*Weight*((1.f-Fill)/(1.f-MinimumLens)));
}

// Approximate direct response at pitch centre per candela per m^2 of
// lit glass. Match the source's emissive level using the same lighting
// units as the live city. This is a game calibration, not measured lux.
inline double Response(double Area,double Height,double Down,double Luma)
{
    if (!(Area>0. && Area<=100. && Height>=2500. && Height<10000. &&
          Down>.1 && Down<=1. && Luma>0. && Luma<=1.001)) return 0.;
    const double Distance=Height/Down;
    if (Distance>=Reach) return 0.;
    const double S=Distance/Reach,Attenuation=1.-S*S*S*S;
    const double Metres=.01*Distance;
    return Area*Luma*Down*Attenuation*Attenuation/(Metres*Metres*3.141592653589793);
}
inline float Drive(double Total,float Emission,float Weight)
{
    if (!(Total>0.) || !(Emission>0.f) || !(Weight>0.f)) return 0.f;
    return float(std::min(1000.,Emission*(1.-Fill)*Weight/Total));
}
}
