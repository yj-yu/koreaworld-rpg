#pragma once
#include <cmath>
#include <cstdint>

// Each facade line is in the original far mesh's east/up/south metres.
// The far renderer uses a translated anchor, even on the rotated towers.
namespace KoopSkyline
{
inline constexpr int SiteLimit=256,TileLimit=512;
struct Point { double North,East,Up; };
struct Beam
{
    Point A{},B{},Delta{};
    double Radius=0.;
    std::uint32_t Colour=0;

    bool Open(const double (&V)[8])
    {
        *this={};
        for (int I=0;I<6;++I) if (!(std::abs(V[I])<=1024.)) return false;
        if (!(V[6]>=0. && V[6]<=16777215. && V[6]==std::floor(V[6]) && V[7]>=.01 && V[7]<=4.)) return false;
        const Point D{V[2]-V[5],V[3]-V[0],V[4]-V[1]};
        if (D.North*D.North+D.East*D.East+D.Up*D.Up<.0001) return false;
        Delta=D;
        A={-100.*V[2],100.*V[0],100.*V[1]};
        B={-100.*V[5],100.*V[3],100.*V[4]};
        Radius=V[7];
        Colour=std::uint32_t(V[6]);
        return true;
    }
};
}
