#pragma once
#include "KoopFrame.h"
#include <algorithm>
#include <cmath>
#include <cstring>

namespace KoopStars
{
using KoopLive::U32;
using KoopLive::Byte;

struct Point
{
    float X,Y,Z,Magnitude,Red,Green,Blue;

    bool Valid(bool Planet) const
    {
        return std::abs(X*X+Y*Y+Z*Z-1.f)<.001f &&
            (std::abs(Magnitude)<=20.f || (Planet && Magnitude==99.f)) &&
            KoopLive::Level(Red) && KoopLive::Level(Green) && KoopLive::Level(Blue);
    }
};
static_assert(sizeof(Point)==28,"BSC1 star");

struct Light
{
    float North,East,Up;
    float Diameter,Strength,Variation,Frequency,Phase;
};

// AST1 carries the page's current transform, cloud and city limits,
// scintillation clock and five moving objects. No time or sky model here.
struct View
{
    U32 Revision=0,Count=0;
    float Extinction=0,Radius=0,Limit=0,Clear=0,Seconds=0;
    float Axes[9]{};
    Point Planets[5]{};

    U32 TableSize() const {return 16+Count*U32(sizeof(Point));}

    bool Valid() const
    {
        if (!Revision || !Count || Count>4096 || !(Extinction>=0 && Extinction<=1 &&
            Radius>=1000 && Radius<=50000 && std::abs(Limit)<=12 && Clear>0 && Clear<=1 &&
            Seconds>=0 && Seconds<=10000)) return false;
        for (int I=0;I<9;I+=3) for (int J=0;J<=I;J+=3)
        {
            const float Dot=Axes[I]*Axes[J]+Axes[I+1]*Axes[J+1]+Axes[I+2]*Axes[J+2];
            if (!(std::abs(Dot-(I==J ? 1.f : 0.f))<.001f)) return false;
        }
        for (const auto& Planet : Planets) if (!Planet.Valid(true)) return false;
        return true;
    }

    bool SameLayout(const View& Other) const
    {
        return Revision==Other.Revision && Count==Other.Count && Radius==Other.Radius &&
            Extinction==Other.Extinction && Limit==Other.Limit &&
            !std::memcmp(Axes,Other.Axes,sizeof(Axes)) && !std::memcmp(Planets,Other.Planets,sizeof(Planets));
    }

    bool Matches(const Byte* Data,std::size_t Size,U32 Session) const
    {
        if (!Session || !Valid() || !Data || Size!=TableSize() || std::memcmp(Data,"BSC1",4)) return false;
        U32 Fields[3];
        std::memcpy(Fields,Data+4,sizeof(Fields));
        if (Fields[0]!=Session || Fields[1]!=Revision || Fields[2]!=Count) return false;
        for (U32 I=0;I<Count;++I)
        {
            Point Item;
            std::memcpy(&Item,Data+16+I*sizeof(Item),sizeof(Item));
            if (!Item.Valid(false)) return false;
        }
        return true;
    }

    // Mirror public/lib/star-sky.js's vertex shader once per sky rotation.
    // Under the horizon or the local visibility threshold, emit no quad.
    bool Project(const Point& Body,Light& Out) const
    {
        const auto Axis=[&](int I){return Axes[I]*Body.X+Axes[I+1]*Body.Y+Axes[I+2]*Body.Z;};
        const float E=Axis(0),U=Axis(3),N=-Axis(6);
        const float Norm=std::sqrt(E*E+U*U+N*N);
        if (!(Norm>0.f && U>=.035f*Norm)) return false;
        const float Air=Norm/U;
        const float D=Limit-Body.Magnitude-Extinction*(Air-1.f);
        if (D<=-.2f) return false;
        const float Speed=Body.Magnitude*37.1f;
        Out={N/Norm,E/Norm,U/Norm,1.4f+.5f*std::clamp(D,0.f,7.f),
            std::clamp((D+.2f)/1.2f,0.f,1.f),std::min(.45f,.06f*Air),
            9.f+(Speed-std::floor(Speed))*7.f,std::remainder(Body.Magnitude*91.7f,6.283185307f)};
        return true;
    }
};
static_assert(sizeof(View)==204,"AST1 view");
}
