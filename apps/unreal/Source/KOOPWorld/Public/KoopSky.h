#pragma once
#include <cmath>
#include <cstdint>
#include <cstring>

// SKY1 is local visual data. The existing game computes celestial
// directions, atmospheric extinction and city glow for the current place.
namespace KoopSky
{
struct Star
{
    std::int16_t North,East,Up;
    std::uint8_t R,G,B,Power;
    std::uint16_t Radius;
    bool Valid() const
    {
        const double Length=(double(North)*North+double(East)*East+double(Up)*Up)/(32767.*32767.);
        return Length>.999 && Length<1.001 && Up>0 && Radius>=120 && Radius<=4000;
    }
};
struct Location
{
    float Glow,Limit;
    std::uint32_t Count,Epoch;
};
static_assert(sizeof(Star)==12 && sizeof(Location)==16);

struct View
{
    Location Sky{};
    const std::uint8_t* Stars=nullptr;
    Star At(std::uint32_t Index) const
    {
        Star S{};
        if (Stars && Index<Sky.Count) std::memcpy(&S,Stars+Index*sizeof(S),sizeof(S));
        return S;
    }
    bool Open(const std::uint8_t* Data,std::size_t Size)
    {
        *this={};
        if (!Data || Size<sizeof(Location)) return false;
        View V;
        std::memcpy(&V.Sky,Data,sizeof(Location));
        if (!(V.Sky.Glow>=0.f && V.Sky.Glow<=1.f && V.Sky.Limit>=-10.f && V.Sky.Limit<=10.f) ||
            V.Sky.Count>4096 || Size!=sizeof(Location)+V.Sky.Count*sizeof(Star)) return false;
        V.Stars=Data+sizeof(Location);
        for (std::uint32_t I=0;I<V.Sky.Count;++I) if (!V.At(I).Valid()) return false;
        *this=V;
        return true;
    }
};
}
