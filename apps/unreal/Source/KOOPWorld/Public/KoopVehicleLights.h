#pragma once
#include "KoopFrame.h"
#include <algorithm>
#include <array>

namespace KoopLocalLights
{
// A slot keeps the same optical role even when the turn signal on one
// side blinks. Single-centre lenses occupy the positive side only.
struct Lens
{
    float Intensity = 0;
    bool Amber = false;
    bool On() const { return Intensity > .001f; }
};
struct Vehicle
{
    static constexpr int Count = 4;
    static constexpr bool Head(int I) { return I%2 == 0; }
    static constexpr int Side(int I) { return I < 2 ? -1 : 1; }
    std::array<Lens,Count> Lights{};
    bool Headlights() const { return Lights[0].On() || Lights[2].On(); }
    bool Visible() const { return Headlights() || Lights[1].On() || Lights[3].On(); }
};

inline Vehicle Project(float Night, KoopLive::U32 Weather, float Brake, KoopLive::U32 Signal,
                       float Power, double HeadWidth, double TailWidth)
{
    Vehicle Result;
    for (int I=0; I<Vehicle::Count; I+=2)
    {
        const int Side = Vehicle::Side(I);
        const auto S = KoopLive::RoadBeam(Night,Weather,Brake,Signal,Side);
        if (Side > 0 || HeadWidth > .1) Result.Lights[I].Intensity = 540.f*Power*S.Low;
        if (Side > 0 || TailWidth > .1)
            Result.Lights[I+1] = {9.f*Power*(std::max)(S.Tail,.7f*S.Amber), S.Amber > 0};
    }
    return Result;
}
}
