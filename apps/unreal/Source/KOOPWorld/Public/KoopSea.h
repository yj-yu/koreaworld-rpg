#pragma once

#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>

// Optional near field from the game's seaMap. The two layouts represent a
// 1 km street tile and an inspection with the surrounding 3 by 3 tiles.
namespace KoopSea
{
inline constexpr std::size_t Bytes(int Side)
{
    return Side==101 || Side==301 ? 4u*std::size_t(Side)*std::size_t(Side) : 0;
}
struct Sample
{
    float Metres=0.f,Surge=0.f,Sand=0.f,Coast=0.f;
};
struct Field
{
    int Side=0;
    const std::uint8_t* Data=nullptr;
    bool Open(int Grid,const std::uint8_t* Raw,std::size_t Length)
    {
        *this={};
        if (!Raw || !Length || Length!=Bytes(Grid)) return false;
        // The near grid of sea.js fadeEstuary propagates 10 m rings
        // from 5 m through 395 m. Keep the two legacy endpoints and
        // only the encoded smoothstep levels. One marks a river before
        // that source pass and cannot occur in its final near grid.
        static constexpr auto Valid=[]()
        {
            std::array<bool,256> Levels{};
            Levels[0]=Levels[255]=true;
            for (int Metres=5;Metres<400;Metres+=10)
            {
                const double T=Metres/400.;
                const int Share=int(255.*(T*T*(3.-2.*T))+.5);
                Levels[Share<2 ? 2 : Share]=true;
            }
            return Levels;
        }();
        for (std::size_t I=3;I<Length;I+=4)
            if (!Valid[Raw[I]]) return false;
        Side=Grid;
        Data=Raw;
        return true;
    }
    Sample At(double NorthCm,double EastCm) const
    {
        const double Start=(Side-101)*.5;
        const double U=Start+EastCm*.001,V=Start-NorthCm*.001;
        if (!Data || !(U>=-.01 && V>=-.01 && U<=Side-.99 && V<=Side-.99)) return {};
        const auto I=std::size_t(U+.5)+std::size_t(Side)*std::size_t(V+.5);
        const auto* Row=Data+4*I;
        // Preserve the 0.5 m samples around the waterline. Depth is
        // estimated by the material from the distance and bed profile.
        const float D=Row[0]<=168 ? .5f*Row[0]-24.f : 60.f*std::exp2((float(Row[0])-168.f)/16.f);
        return {D,Row[1]/255.f,Row[2]/255.f,1.f+Row[3]/255.f};
    }
};
}
