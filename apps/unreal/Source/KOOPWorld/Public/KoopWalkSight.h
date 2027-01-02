#pragma once
// Third person camera against the PC-only opaque geometry. Keep the
// simulation collision and the original lens. Units are local centimetres.
#include <algorithm>
#include <cmath>
#include <cstdint>

namespace KoopWalkSight
{
struct Point
{
    double X,Y,Z;
    Point operator-(Point P) const {return {X-P.X,Y-P.Y,Z-P.Z};}
    double Dot(Point P) const {return X*P.X+Y*P.Y+Z*P.Z;}
    Point Cross(Point P) const {return {Y*P.Z-Z*P.Y,Z*P.X-X*P.Z,X*P.Y-Y*P.X};}
    double Length() const {return std::sqrt(Dot(*this));}
};

// No copied vertex data or per-tick allocation. Small consecutive groups
// in KWR1 share a footprint. Keep their index offsets, never mesh pointers.
struct Span
{
    float Lo[3],Hi[3];
    static constexpr int Indices=96;
    template<class Read> void Measure(int First,int End,const Read& At)
    {
        const auto P=At(First);
        Lo[0]=Hi[0]=float(P.X); Lo[1]=Hi[1]=float(P.Y); Lo[2]=Hi[2]=float(P.Z);
        for (int I=First+1;I<End;++I)
        {
            const auto V=At(I);
            Lo[0]=std::min(Lo[0],float(V.X)); Hi[0]=std::max(Hi[0],float(V.X));
            Lo[1]=std::min(Lo[1],float(V.Y)); Hi[1]=std::max(Hi[1],float(V.Y));
            Lo[2]=std::min(Lo[2],float(V.Z)); Hi[2]=std::max(Hi[2],float(V.Z));
        }
    }
};
struct Segment
{
    Point Origin,Delta;
    double Length,Limit;
    Span Box;
    Segment(Point Pivot,Point Eye):Origin(Pivot),Delta(Eye-Pivot),Length(Delta.Length()),Limit(Length)
    {
        Box.Measure(0,2,[&](int I){return I?Eye:Pivot;});
    }
    bool MayHit(const Span& B) const
    {
        for (int I=0;I<3;++I)
            if (B.Lo[I]>Box.Hi[I] || B.Hi[I]<Box.Lo[I]) return false;
        return true;
    }
    void Check(Point A,Point B,Point C)
    {
        // Double-sided Moller-Trumbore. Test both windings because the
        // same station roof can be approached from above or below.
        const Point U=B-A,V=C-A,P=Delta.Cross(V);
        const double Det=U.Dot(P);
        if (std::abs(Det)<1e-7) return;
        const Point S=Origin-A;
        const double X=S.Dot(P)/Det;
        if (X< -1e-7 || X>1.0000001) return;
        const Point Q=S.Cross(U);
        const double Y=Delta.Dot(Q)/Det;
        if (Y< -1e-7 || X+Y>1.0000001) return;
        const double T=V.Dot(Q)/Det;
        if (T>0. && T<=1.) Limit=std::min(Limit,std::max(40.,Length*T-24.));
    }
    template<class Read> void Scan(const Span* Bounds,int Count,const Read& At)
    {
        for (int I=0;I<Count && Limit>40.;I+=Span::Indices)
        {
            if (!MayHit(Bounds[I/Span::Indices])) continue;
            const int End=std::min(I+Span::Indices,Count);
            for (int J=I;J+2<End;J+=3) Check(At(J),At(J+1),At(J+2));
        }
    }
};

// Match the source camera return spring. New cover retracts immediately.
// Moving the floating origin cannot trigger a snap. A teleport does.
struct Return
{
    Point Last{};
    double Reach=0.,Clock=0.;
    bool Hidden=false;
    double Fit(Point Target,double Desired,double Limit,double Now)
    {
        double R=std::min(Desired,Limit);
        if (Reach>0. && (Last-Target).Length()<400. && Now>=Clock && Now-Clock<.5)
        {
            if (R>Reach) R=std::min(R,Reach+(R-Reach+5.)*(1.-std::exp(-7.*(Now-Clock))));
        }
        else Hidden=false;
        Reach=R; Last=Target; Clock=Now;
        Hidden=R<160. || (Hidden && R<180.);
        return R;
    }
};

// Limit the car lens to the safe side of a railway screen. The segment
// test already provides 24 cm of clearance. Leave an extra 38 cm for
// oblique panels. If space behind the vehicle is insufficient, retain the
// chase camera and allow the local rail material to resolve the overlap.
struct Chase
{
    Return Spring;
    bool Active=false;
    double Fit(Point Target,double Desired,double Limit,double Body,double Now)
    {
        const double Min=std::max({360.,Body+245.,Desired*.54});
        if (!(Desired>Min) || !(Desired<1800.) || !(Limit>=0.) || !(Body>=0.)) {
            *this={};
            return Desired;
        }
        const double Room=Limit-38.;
        const double Wanted=Limit<Desired && Room>=Min ? Room : Desired;
        if(Spring.Reach<Min || (Limit<Desired && Room<Min)) Spring={};
        const double Reach=Spring.Fit(Target,Desired,Wanted,Now);
        Active=Reach<Desired-.5;
        return Active ? Reach : Desired;
    }
};
}
