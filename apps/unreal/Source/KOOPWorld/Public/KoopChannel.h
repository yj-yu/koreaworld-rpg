#pragma once

#include <cmath>

// Subtract one oriented channel from a render-only triangle. The input
// stays intact. A closed patch is always available if the survey fails.
// Positions are relative to the original cell in centimetres, including
// when the active world origin has moved to the next cell.
namespace KoopChannel
{
struct Point
{
    double X=0., Z=0.;
    double B=0., C=0.; // barycentric coordinates on the original triangle
};

inline double TwiceArea(const Point& A,const Point& B,const Point& C)
{
    return (B.X-A.X)*(C.Z-A.Z)-(B.Z-A.Z)*(C.X-A.X);
}

struct Frame
{
    double North=0., East=0., Cos=1., Sin=0., Length=0., Width=0.; // half dimensions

    bool Valid() const
    {
        if (!(Length>=100. && Length<=6000. && Width>=100. && Width<=2000. &&
              std::abs(Cos*Cos+Sin*Sin-1.)<1.e-6)) return false;
        const double N=std::abs(Sin)*Length+std::abs(Cos)*Width+1.;
        const double E=std::abs(Cos)*Length+std::abs(Sin)*Width+1.;
        return North<=-N && North>=-100000.+N && East>=E && East<=100000.-E;
    }

    Point Project(double N,double E) const
    {
        return {(E-East)*Cos+(N-North)*Sin, (E-East)*Sin-(N-North)*Cos};
    }

    bool Covers(double Area) const
    {
        // Reject a missing strip, duplicated layer or wrong terrain mesh.
        return std::abs(Area-4.*Length*Width)<.000004*Length*Width;
    }
};

struct Polygon
{
    Point Vertices[8]{};
    int Count=0;

    bool Push(const Point& V)
    {
        if (Count==8) return false;
        Vertices[Count++]=V;
        return true;
    }

    double Area() const
    {
        double Sum=0.;
        for (int I=2;I<Count;++I)
            Sum+=TwiceArea(Vertices[0],Vertices[I-1],Vertices[I]);
        return .5*std::abs(Sum);
    }
};

enum class Result { Outside, Cut, Invalid };

struct Partition
{
    Polygon Strips[4];
    double Removed=0.;

    // Intersect the remaining convex polygon with each half-plane. Emit
    // only the outside strip each time, so the corners cannot overlap.
    Result Subtract(const Frame& Box,Point A,Point B,Point C)
    {
        if ((A.X<=-Box.Length && B.X<=-Box.Length && C.X<=-Box.Length) ||
            (A.X>= Box.Length && B.X>= Box.Length && C.X>= Box.Length) ||
            (A.Z<=-Box.Width  && B.Z<=-Box.Width  && C.Z<=-Box.Width) ||
            (A.Z>= Box.Width  && B.Z>= Box.Width  && C.Z>= Box.Width)) return Result::Outside;
        A.B=A.C=B.C=C.B=0.;
        B.B=C.C=1.;
        Polygon Remainder;
        Remainder.Push(A);
        Remainder.Push(B);
        Remainder.Push(C);
        for (int Edge=0;Edge<4;++Edge)
        {
            const auto Side=[&](const Point& V)
            {
                const double Axis=Edge<2 ? V.X : V.Z;
                return (Edge<2 ? Box.Length : Box.Width)+(Edge%2 ? -Axis : Axis);
            };
            Polygon Next;
            Polygon& Strip=Strips[Edge];
            Strip.Count=0;
            for (int I=0;I<Remainder.Count;++I)
            {
                const Point& U=Remainder.Vertices[I];
                const Point& V=Remainder.Vertices[(I+1)%Remainder.Count];
                const double P=Side(U),Q=Side(V);
                if (P>=0. && !Next.Push(U)) return Result::Invalid;
                if (P<=0. && !Strip.Push(U)) return Result::Invalid;
                if ((P<0. && Q>0.) || (P>0. && Q<0.))
                {
                    const double F=P/(P-Q);
                    const Point J={U.X+(V.X-U.X)*F,U.Z+(V.Z-U.Z)*F,
                                   U.B+(V.B-U.B)*F,U.C+(V.C-U.C)*F};
                    if (!Next.Push(J) || !Strip.Push(J)) return Result::Invalid;
                }
            }
            if (Next.Count<3) return Result::Outside;
            Remainder=Next;
        }
        Removed=Remainder.Area();
        if (!std::isfinite(Removed)) return Result::Invalid;
        return Removed>1.e-8 ? Result::Cut : Result::Outside;
    }
};
}
