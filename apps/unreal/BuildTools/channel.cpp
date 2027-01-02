// Exercise the render-only cut on rotated and skewed terrain cells.
// Keep the closed triangle intact for a missing or rejected survey.
#include "../Source/KOOPWorld/Public/KoopChannel.h"
#include <algorithm>
#include <iostream>
#include <fstream>
#include <limits>

namespace
{
using namespace KoopChannel;
struct Audit
{
    Frame Box;
    double Removed=0.;
    int Inside=0, Crossing=0, Far=0;

    bool Cut(Point A,Point B,Point C)
    {
        Partition P;
        const auto Action=P.Subtract(Box,A,B,C);
        if (Action==Result::Outside) { ++Far; return true; }
        if (Action==Result::Invalid || P.Removed<=0.) return false;
        Removed+=P.Removed;
        double Whole=TwiceArea(A,B,C),Kept=0.;
        for (const Polygon& Part:P.Strips)
        {
            for (int I=0;I<Part.Count;++I)
            {
                const auto V=Part.Vertices[I];
                if (V.B<-1.e-9 || V.C<-1.e-9 || V.B+V.C>1.000000001 ||
                    std::abs(V.X-A.X-V.B*(B.X-A.X)-V.C*(C.X-A.X))>1.e-8 ||
                    std::abs(V.Z-A.Z-V.B*(B.Z-A.Z)-V.C*(C.Z-A.Z))>1.e-8) return false;
            }
            for (int I=2;I<Part.Count;++I)
            {
                const Point U=Part.Vertices[0], V=Part.Vertices[I-1], W=Part.Vertices[I];
                const double Twice=TwiceArea(U,V,W);
                if (std::abs(Twice)<1.e-8) continue;
                if (Twice*Whole<0. || (std::abs(U.X+V.X+W.X)<3.*Box.Length-1.e-7 &&
                    std::abs(U.Z+V.Z+W.Z)<3.*Box.Width-1.e-7)) return false;
                Kept+=.5*std::abs(Twice);
            }
        }
        if (std::abs(.5*std::abs(Whole)-Kept-P.Removed)>1.e-6) return false;
        if (Kept>0.) ++Crossing;
        else ++Inside;
        return true;
    }
};
}

int main(int ArgC,char** ArgV)
{
    using namespace KoopChannel;
    int Crossings=0,Covered=0,Untouched=0;
    for (int Turn=0;Turn<120;++Turn)
    {
        const double Radians=Turn*.05235987755982988;
        const double Jitter=Turn%3 ? .041*Turn : 0.;
        Frame Box={-32000.+Jitter,22000.-Jitter,std::cos(Radians),std::sin(Radians),
                   1800.+100.*(Turn%5),300.+50.*(Turn%7)};
        if (!Box.Valid() || Box.Covers(0.)) return 1;
        Audit Check{Box};
        auto P=[&](int X,int Z)
        {
            return Box.Project(-32000.-Z*300.,22000.+X*300.);
        };
        for (int Z=-10;Z<10;++Z)
        for (int X=-10;X<10;++X)
        {
            Point A=P(X,Z),B=P(X+1,Z),C=P(X+1,Z+1),D=P(X,Z+1);
            if (Turn%2) std::swap(B,D);
            if (!Check.Cut(A,B,C) || !Check.Cut(A,C,D)) return 2;
        }
        if (!Box.Covers(Check.Removed) || Box.Covers(Check.Removed-100.) ||
            !Check.Far || !Check.Inside) return 3;
        Crossings+=Check.Crossing;
        Covered+=Check.Inside;
        Untouched+=Check.Far;
    }
    Frame Invalid={-30000.,500.,1.,0.,1800.,570.};
    if (Invalid.Valid()) return 4;
    Invalid.East=38000.;
    Invalid.Sin=std::numeric_limits<double>::quiet_NaN();
    if (Invalid.Valid()) return 5;
    // A coarse triangle can contain the entire opening. Intersections
    // still have to cover exactly the area between its perimeter stones.
    Audit Wide{{-59000.,38500.,1.,0.,2000.,500.}};
    if (!Wide.Cut({-5000.,-4000.},{5000.,-4000.},{0.,5000.}) ||
        !Wide.Box.Covers(Wide.Removed)) return 6;
    if (ArgC==2)
    {
        std::ifstream Stream(ArgV[1]);
        for (int I=0;I<3;++I)
        {
            Frame Site;
            int Count=0;
            if (!(Stream>>Site.North>>Site.East>>Site.Cos>>Site.Sin>>Site.Length>>Site.Width>>Count)
                || !Site.Valid() || Count<1 || Count>2048) return 7;
            Audit Check{Site};
            for (int J=0;J<Count;++J)
            {
                Point V[3];
                for (Point& Vertex:V)
                {
                    double N=0.,E=0.;
                    if (!(Stream>>N>>E)) return 8;
                    Vertex=Site.Project(N,E);
                }
                if (!Check.Cut(V[0],V[1],V[2])) return 9;
            }
            if (!Site.Covers(Check.Removed) || !Check.Crossing) return 10;
            std::cout<<"Survey "<<I<<" affected "<<Check.Crossing+Check.Inside
                     <<" faces, "<<Check.Removed*.0001<<" m2\n";
        }
    }
    std::cout<<"Channel cut 120 headings, clipped "<<Crossings<<", covered "<<Covered
             <<", unchanged "<<Untouched<<"\n";
    return 0;
}
