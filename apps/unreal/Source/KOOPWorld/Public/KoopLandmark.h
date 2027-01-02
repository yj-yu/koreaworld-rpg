#pragma once
#include <cmath>
#include <cstdint>
#include <limits>

// Per-place lighting and per-material colour stay independent of mesh
// identity. No engine clock, weather curve or guessed sunset belongs here.
namespace KoopLandmark
{
inline bool Level(double V)
{
    return std::isfinite(V) && V>=0 && V<=(std::numeric_limits<float>::max)();
}

// The civic sheet has two strips in each row, six bays in each strip.
// Pack three roller heights and lamp bits into each FP32 component.
struct Offices
{
    std::uint32_t Words[4][4]{};
    bool Set(const double (&Codes)[48])
    {
        Offices Next;
        for (int I=0;I<48;++I)
        {
            const auto V=Codes[I];
            if (!(V>=0. && V<128.) || V!=int(V)) return false;
            const auto Code=std::uint32_t(V),Stop=Code&63u;
            if (Stop!=9u && (Stop<20u || Stop>51u)) return false;
            Next.Words[I/12][I/3%4]|=Code<<(7*(I%3));
        }
        *this=Next;
        return true;
    }
};

struct Schedule
{
    double Ramp[3]{};
    double Override=0;
    bool Enabled=false,HasOverride=false;

    bool Set(double Day,double Sunset,double Night,bool HasPower,double Power)
    {
        if (!Level(Day) || !Level(Sunset) || !Level(Night) || (HasPower && !Level(Power))) return false;
        Ramp[0]=Day;
        Ramp[1]=Sunset;
        Ramp[2]=Night;
        HasOverride=HasPower;
        Override=HasPower?Power:0.;
        Enabled=true;
        return true;
    }
    bool operator==(const Schedule& Other) const
    {
        return Enabled==Other.Enabled && HasOverride==Other.HasOverride && Override==Other.Override &&
            Ramp[0]==Other.Ramp[0] && Ramp[1]==Other.Ramp[1] && Ramp[2]==Other.Ramp[2];
    }
};

struct Light
{
    struct Color { float R,G,B; };
    Color Phases[4]{};

    bool Bind(const Schedule& Site,const double (&Tint)[3],double Strength,const double (&Original)[3])
    {
        if (!Site.Enabled || !Level(Strength)) return false;
        for (const double Value:Tint) if (!Level(Value)) return false;
        for (const double Value:Original) if (!Level(Value)) return false;
        for (int Phase=0;Phase<3;++Phase)
        {
            const double Weight=(Site.HasOverride?Site.Override:Strength)*Site.Ramp[Phase];
            const double R=Tint[0]*Weight,G=Tint[1]*Weight,B=Tint[2]*Weight;
            if (!Level(R) || !Level(G) || !Level(B)) return false;
            Phases[Phase]={float(R),float(G),float(B)};
        }
        Phases[3]={float(Original[0]),float(Original[1]),float(Original[2])};
        return true;
    }
    Color At(std::uint32_t Phase) const { return Phases[Phase<3u?Phase:3u]; }
};
}
