#pragma once
#include <cmath>
#include <vector>

// The anchor is the original site in centimetres. A camera change can
// vary intensity, never membership, colour, position or slot assignment.
namespace KoopCanopy
{
constexpr int Limit=9;
constexpr double Step=840.;
constexpr float Reach=770.f;

struct Cell
{
    int I=0,J=0;
    double X=0.,Y=0.,Z=0.,Area=0.,Pink=0.;

    static int Slot(int U,int V)
    {
        // The active interval is less than three cells on either axis.
        // Positions separated by three cells can reuse one component.
        return (U%3+3)%3+3*((V%3+3)%3);
    }
    double Candela() const
    {
        // Bound a dense canopy. The falloff of a large paper shade is
        // softer than a point source and the original glow remains lit.
        return 168.*(1.-std::exp(-Area/15.));
    }
    static double Fade(double D,double Near,double Far)
    {
        if (!(D<Far)) return 0.;
        if (D<=Near) return 1.;
        const double T=(Far-D)/(Far-Near);
        return T*T*(3.-2.*T);
    }
    static double Weight(int East,int North,double Level,double A,double B,double Height)
    {
        const double U=A/Step-East,V=B/Step-North;
        const double D=U*U+V*V;
        if (D>=1.44*1.44) return 0.;
        const double T=Fade(std::sqrt(D),.82,1.44);
        return T*Fade(std::abs(Height-Level),690.,1480.);
    }
};

// Called by the editor only, never on a live frame. Weight by the
// measured emitting area. The pink and ivory strings share each cell.
inline bool Add(std::vector<Cell>& Cells,double X,double Y,double Z,double BulbRadius,bool Rose)
{
    if (!(std::abs(X)<50000. && std::abs(Y)<50000. && std::abs(Z)<100000. &&
        BulbRadius>5. && BulbRadius<=60.)) return false;
    const int I=int(std::floor(X/Step+.5)),J=int(std::floor(Y/Step+.5));
    const double A=BulbRadius*BulbRadius/400.;
    for (auto& C:Cells)
    {
        if (C.I!=I || C.J!=J) continue;
        C.Area+=A;
        const double W=A/C.Area;
        C.X+=W*(X-C.X);
        C.Y+=W*(Y-C.Y);
        C.Z+=W*(Z-C.Z);
        C.Pink+=W*((Rose?1.:0.)-C.Pink);
        return true;
    }
    Cells.push_back({I,J,X,Y,Z,A,Rose?1.:0.});
    return true;
}
}
