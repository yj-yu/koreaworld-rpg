#pragma once

#include <cmath>

// The shared sign vertex shader works in east/south metres. Reconstruct
// them once from a half-kilometre cell before moving the player's origin.
// Thus a return visit does not move rust streaks or reset light phases.
namespace KoopLettering
{
struct Sample
{
    float Along;
    float Phase;
};

struct Frame
{
    int East = 0;
    int South = 0;

    bool Open(const double (&Anchor)[5])
    {
        for (int I=0; I<2; ++I)
            if (!(std::abs(Anchor[I])<1000 && Anchor[I]==std::floor(Anchor[I]))) return false;
        if ((Anchor[2]!=-25000 && Anchor[2]!=-75000) ||
            (Anchor[3]!=25000 && Anchor[3]!=75000) || Anchor[4]!=0) return false;
        East=int(Anchor[0])*1000+int(Anchor[3])/100;
        South=int(Anchor[1])*1000-int(Anchor[2])/100;
        return true;
    }

    Sample Project(float NorthCm, float EastCm, float NorthNormal, float EastNormal) const
    {
        const float X=float(double(East)+double(EastCm)*.01);
        const float Z=float(double(South)-double(NorthCm)*.01);
        const float Key=std::floor(X*.25f)*12.9898f+std::floor(Z*.25f)*78.233f;
        const float Cycle=std::sin(Key)*43758.5453f;
        return {-X*NorthNormal-Z*EastNormal,Cycle-std::floor(Cycle)};
    }
};
}
