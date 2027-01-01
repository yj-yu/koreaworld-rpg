#pragma once
#include <cmath>

namespace KoopRainbow
{
// RBW1, relative to the same eye as the rest of the frame. The source
// already did the visibility, sun angle, wetness, fade and placement.
struct Pair
{
    float Centre[3]{},Axis[3]{};
    float Radius[4]{};
    float Secondary=0,Amount=0,Height=0;

    bool Valid() const
    {
        return std::hypot(Centre[0],Centre[1],Centre[2])<5000.f &&
            std::abs(std::hypot(Axis[0],Axis[1],Axis[2])-1.f)<.001f &&
            Radius[0]>1.f && Radius[1]>Radius[0]+.1f && Radius[2]>Radius[1]+.1f &&
            Radius[3]>Radius[2]+.1f && Radius[3]<4000.f &&
            Secondary>=0 && Secondary<=1 && Amount>0 && Amount<=1 && std::abs(Height)<5000.f;
    }

    bool SameSheet(const Pair& Other) const
    {
        for (int I=0;I<4;++I) if (Radius[I]!=Other.Radius[I]) return false;
        return true;
    }

    // The pixel shader resolves the true circle. Expand just the outer
    // chords of this proxy so that the polygon never clips a coloured ray.
    static constexpr int Sides=96;
    template<class Vertex,class Face> void Rings(Vertex Emit,Face Triangle) const
    {
        constexpr double Step=6.2831853071795864769/Sides;
        const double Pad=1./std::cos(.5*Step);
        for (int Ring=0;Ring<2;++Ring)
        {
            const int Start=2*Ring*Sides;
            for (int I=0;I<Sides;++I)
            {
                const double X=std::cos(I*Step),Y=std::sin(I*Step);
                const double In=Radius[2*Ring],Out=Radius[2*Ring+1]*Pad;
                Emit(X*In,Y*In);
                Emit(X*Out,Y*Out);
            }
            for (int I=0;I<Sides;++I)
            {
                const int A=Start+2*I,B=Start+2*((I+1)%Sides);
                Triangle(A,A+1,B);
                Triangle(A+1,B+1,B);
            }
        }
    }
};
static_assert(sizeof(Pair)==52,"Rainbow packet layout");
}
