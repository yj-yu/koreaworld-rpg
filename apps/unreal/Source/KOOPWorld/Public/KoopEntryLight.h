#pragma once
#include "KoopStreetLight.h"

// Selected model parts only. A stair pane has its own night emission and
// must never be mistaken for the small downlight beneath the canopy.
namespace KoopEntry
{
using KoopStreet::Fitting;
struct Point
{
    double N,E,U;
    bool Close(Point Other,double Tolerance) const
    {
        return std::abs(N-Other.N)<=Tolerance && std::abs(E-Other.E)<=Tolerance &&
            std::abs(U-Other.U)<=Tolerance;
    }
};

struct Mount
{
    Fitting Type=Fitting::Mast;
    Point Local{};
    int Matches=0;

    // The same local bounds in centimetres are checked against the GLBs.
    // Fit the optical centre to the loaded aperture, not the building pivot.
    void Observe(Fitting Kind,Point Low,Point High,Point Colour)
    {
        if (Kind==Fitting::PathMarker)
        {
            if (!Low.Close({-3.21,-5.,65.75},.2) || !High.Close({-2.99,5.,77.25},.2) ||
                !Colour.Close({1.,.65,.29},.002)) return;
            // The diffuser is recessed. Clear the three louvres and the
            // front of the 18 cm housing before casting the small pool.
            Local={Low.N-7.3,(Low.E+High.E)*.5,(Low.U+High.U)*.5};
        }
        else if (Kind==Fitting::VillaEntry)
        {
            if (!Low.Close({-83.,-38.,236.},.2) || !High.Close({-57.,-12.,236.},.2) ||
                !Colour.Close({1.,.78,.45},.002)) return;
            Local={(Low.N+High.N)*.5,(Low.E+High.E)*.5,Low.U-3.5};
        }
        else return;
        Type=Kind;
        ++Matches;
    }

    // The villa footprint fitter may shorten its depth. Keep the width
    // and height constraints so a cone never spreads into the next bay.
    bool Fits(Point Scale) const
    {
        return Matches==1 && Scale.N>=(Type==Fitting::VillaEntry ? .499 : .999) &&
            Scale.N<=1.001 && std::abs(Scale.E-1.)<.001 && std::abs(Scale.U-1.)<.001;
    }
};
}
