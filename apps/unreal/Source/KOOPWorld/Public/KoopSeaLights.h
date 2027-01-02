#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>

// Portable form of the sea-lights.js vertex shader. The catalogue holds
// only the source's beams. Space here is north, east, up in metres.
namespace KoopSeaLights
{
constexpr int Most=24;
constexpr double Seen=21000.,Reach=2600.;
constexpr int VertexCount=10,IndexCount=18;
constexpr int Indices[IndexCount]={0,1,3,3,1,4,1,2,4,4,2,5,6,7,8,6,8,9};

struct Point
{
    double N=0.,E=0.,U=0.;
    Point operator+(Point B) const { return {N+B.N,E+B.E,U+B.U}; }
    Point operator-(Point B) const { return {N-B.N,E-B.E,U-B.U}; }
    Point operator*(double K) const { return {N*K,E*K,U*K}; }
    double Length() const { return std::sqrt(N*N+E*E+U*U); }
    bool Valid() const { return std::isfinite(N) && std::isfinite(E) && std::isfinite(U); }
    Point Unit(Point Fallback) const
    {
        const double L=Length();
        return L>1e-9 ? *this*(1./L) : Fallback;
    }
};

// Source axes east, up, south reverse handedness when mapped to UE.
inline Point Cross(Point A,Point B)
{
    return {B.E*A.U-B.U*A.E,B.U*A.N-B.N*A.U,B.N*A.E-B.E*A.N};
}

struct Ray
{
    Point Lamp;
    double Turn=0.,Behind=0.;
    int Index=0,Slot=0,Priority=0;
    bool Valid() const
    {
        return Lamp.Valid() && std::abs(Lamp.E)<1000000. && std::abs(Lamp.N)<1000000. &&
            Lamp.U>=0. && Lamp.U<4000. && Turn>=1. && Turn<=3600. && Behind>=0. && Behind<1. &&
            Index>=0 && Index<4096 && Slot>=0 && Slot<Most && Priority>=0 && Priority<=2;
    }
};

struct Selection
{
    Ray Rays[Most];
    int Count=0;
    void Add(const Ray& R,Point At)
    {
        if (!R.Valid() || !At.Valid()) return;
        const Point D=R.Lamp-At;
        if (D.N*D.N+D.E*D.E>=Seen*Seen) return;
        int I=0;
        for (;I<Count;++I)
        {
            const Ray& Old=Rays[I];
            if (Old.Index==R.Index && Old.Slot==R.Slot)
            {
                if (Old.Priority<R.Priority) Rays[I]=R;
                return;
            }
            if (Old.Index>R.Index || (Old.Index==R.Index && Old.Slot>R.Slot)) break;
        }
        if (I==Most) return;
        Count=std::min(Count+1,Most);
        for (int J=Count-1;J>I;--J) Rays[J]=Rays[J-1];
        Rays[I]=R;
    }
    // When the owner tile replaces the distant height hint, blend the
    // existing origin. The flash clock, ray count and bearings do not reset.
    void Settle(const Selection& Previous,double Delta)
    {
        if (!(Delta>=0. && Delta<1.)) return;
        const double Keep=std::exp(-8.*Delta);
        for (int I=0;I<Count;++I) for (int J=0;J<Previous.Count;++J)
        {
            Ray& R=Rays[I];
            const Ray& Old=Previous.Rays[J];
            if (Old.Index!=R.Index || Old.Slot!=R.Slot) continue;
            const Point D=Old.Lamp-R.Lamp;
            if (D.Length()>.001) R.Lamp=R.Lamp+D*Keep;
            break;
        }
    }
};

inline double On(double Glow)
{
    return std::isfinite(Glow) ? std::clamp((Glow-.15)/.5,0.,1.) : 0.;
}
inline double Heading(const Ray& R,double UtcMs)
{
    const double T=std::fmod(UtcMs*.001,86400.)/R.Turn-R.Behind;
    return (T-std::floor(T))*6.2831853071795864769;
}
struct Vertex
{
    Point P;
    double X,Y,Wide,Hit;
};

inline void Project(const Ray& R,Point Eye,double UtcMs,Vertex* Out)
{
    const Point Lamp=R.Lamp,Delta=Eye-Lamp;
    const double Away=Delta.Length(),A=Heading(R,UtcMs);
    const Point To=Delta*(1./std::max(Away,1.));
    const Point Dir={std::cos(A),std::sin(A),-.004};
    const Point Flat=Point{To.N-1e-5,To.E+1e-5,0.}.Unit({1.,0.,0.});
    const double Angle=std::acos(std::clamp(Flat.N*Dir.N+Flat.E*Dir.E,-1.,1.))/.085;
    const double Hit=std::exp(-Angle*Angle);
    const Point Right=Cross({0.,0.,1.},To).Unit({0.,1.,0.}),Up=Cross(To,Right);
    for (int X=0;X<=1;++X)
    {
        const double Along=double(X)*Reach,Wide=.9+Along*.03;
        const Point Q=Lamp+Dir*Along,Side=Cross(Dir,Eye-Q).Unit(Right);
        for (int Y=-1;Y<=1;++Y)
            Out[3*X+Y+1]={Q+Side*(Y*Wide),double(X),Y*Wide,Wide,Hit};
    }
    const Point Glare=Lamp+To*std::min(3.,Away*.3);
    const double Radius=(2.2+Away*.011)*(.6+2.4*Hit);
    for (int I=0;I<4;++I)
    {
        const double X=I==0 || I==3?-1.:1.,Y=I<2?-1.:1.;
        Out[I+6]={Glare+(Right*X+Up*Y)*Radius,X,Y,0.,Hit};
    }
}
}
