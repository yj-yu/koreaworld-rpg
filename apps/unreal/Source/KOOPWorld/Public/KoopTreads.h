#pragma once

#include <cmath>

// Collision, camera and saves follow the shared continuous ramp. Only
// the displayed walker's root follows the flat surveyed stones. Input
// units are centimetres in the original seated landmark frame.
struct FKoopTreads
{
    struct FStep { double Edge,Height; };
    static constexpr int Capacity=32;
    FStep Rows[Capacity]{};
    int Count=0;

    bool Append(double Edge,double Height)
    {
        if (Count>=Capacity || !(Edge>=1200 && Edge<=2800 && Height>=8 && Height<=400)) return false;
        if (Count)
        {
            const double Run=Edge-Rows[Count-1].Edge,Rise=Rows[Count-1].Height-Height;
            if (!(Run>21 && Run<42 && Rise>8 && Rise<24)) return false;
        }
        Rows[Count++]={Edge,Height};
        return true;
    }
    bool Valid() const
    {
        return Count>=4 && Count<=Capacity && Rows[Count-1].Height<24;
    }
    static double Ease(double T)
    {
        return T<=0. ? 0. : T>=1. ? 1. : T*T*(3.-2.*T);
    }
    double Lift(double Across,double Along,double Z) const
    {
        if (!Valid() || !(std::abs(Across)<440 && Along>Rows[0].Edge-42 &&
            Along<Rows[Count-1].Edge+90 && std::isfinite(Z))) return 0.;
        // A short roll at each nose, independent of speed and direction.
        // In between, both a stopped foot and a moving one stay level.
        double Ground=0.;
        for (int I=0;I<Count;++I)
        {
            const double D=Along-Rows[I].Edge;
            if (D>=8.) continue;
            const double Next=I+1<Count ? Rows[I+1].Height : 0.;
            Ground=Rows[I].Height+(Next-Rows[I].Height)*Ease((D+8.)/16.);
            break;
        }
        const double Delta=Ground-Z;
        if (!(std::abs(Delta)<34.)) return 0.;
        return Delta*Ease((34.-std::abs(Delta))/8.)*Ease((440.-std::abs(Across))/60.)*
            Ease((Along-Rows[0].Edge+42.)/22.)*Ease((Rows[Count-1].Edge+90.-Along)/30.);
    }
};
