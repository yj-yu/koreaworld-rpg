#pragma once

#include "KoopMesh.h"
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>

// Mid-distance secondary clumps around the original planting cells.
// Measurements are in east, south, up metres in the owning kilometre.
namespace KoopTurf
{
constexpr int Step=4,Width=250,Bytes=Width*Width/4,Range=55;
constexpr int GroundSize=101,Cells=GroundSize-1;
constexpr int Ranges[]={55,41,29,29,20,20,14,14,14};
constexpr int Slots=sizeof(Ranges)/sizeof(*Ranges);
constexpr int MaxCount=1524;
constexpr int ParkBytes=1000*1000/8,ParkCount=616+316+256;
struct Plant
{
    double X,Z,Y,SlopeX,SlopeZ,Angle;
    float Span,Tall,Limit,Phase;
    int Kind;
    bool Long;
};

struct Field
{
    std::array<std::uint8_t,Bytes> Mask{};
    std::vector<std::uint8_t> Park;
    std::array<float,GroundSize*GroundSize> Heights{};
    std::array<std::uint8_t,Cells*Cells> Flip{};
    bool Ready=false;

    int At(int I,int J) const
    {
        if (I<0 || J<0 || I>=Width || J>=Width) return 0;
        const int K=J*Width+I;
        return (Mask[K/4]>>(2*(K%4)))&3;
    }

    // Inspection scenes can start with a neighbour. Only the complete
    // owner grid, with its original shoreline diagonal, may seat roots.
    bool Ground(const KoopGeometry::View& Mesh)
    {
        if (Ready || Mesh.Vertices!=GroundSize*GroundSize || Mesh.Indices!=6*Cells*Cells) return false;
        for (std::uint32_t I=0;I<Mesh.Vertices;++I)
        {
            const auto V=Mesh.At(I);
            if (V.P[0]!=-float(I/GroundSize)*1000.f || V.P[1]!=float(I%GroundSize)*1000.f ||
                std::abs(V.P[2])>500000.f) return false;
            Heights[I]=V.P[2];
        }
        for (std::uint32_t I=0;I<Cells*Cells;++I)
        {
            const std::uint32_t A=I+I/Cells,B=A+1,C=A+GroundSize,D=C+1,J=6*I;
            const bool Other=Mesh.Index(J+2)==D;
            if (Mesh.Index(J)!=A || Mesh.Index(J+1)!=C || Mesh.Index(J+2)!=(Other?D:B) ||
                Mesh.Index(J+3)!=(Other?A:B) || Mesh.Index(J+4)!=(Other?D:C) ||
                Mesh.Index(J+5)!=(Other?B:D)) return false;
            Flip[I]=Other;
        }
        return Ready=true;
    }

    struct Plane { double Y,X,Z; };
    Plane Sample(double X,double Z) const
    {
        const int I=std::clamp(int(X*.1),0,Cells-1),J=std::clamp(int(Z*.1),0,Cells-1);
        const int K=I+J*GroundSize;
        const double A=Heights[K]*.01,B=Heights[K+1]*.01,C=Heights[K+GroundSize]*.01,D=Heights[K+GroundSize+1]*.01;
        const double U=X*.1-I,V=Z*.1-J;
        if (Flip[J*Cells+I])
        {
            if (U>V) return {A+(B-A)*U+(D-B)*V,(B-A)*.1,(D-B)*.1};
            return {A+(D-C)*U+(C-A)*V,(D-C)*.1,(C-A)*.1};
        }
        if (U+V<=1.) return {A+(B-A)*U+(C-A)*V,(B-A)*.1,(C-A)*.1};
        return {D+(C-D)*(1.-U)+(B-D)*(1.-V),(D-C)*.1,(D-B)*.1};
    }

    // Compare both sides of a ridge. On a single ground triangle the
    // tangent plane is exact. Near a cut, evaluate the corners of every
    // intersected triangle clipped to the root envelope.
    double Drop(double X,double Z,double R,Plane P) const
    {
        double Excess=0.;
        const auto Check=[&](double A,double B)
        {
            Excess=std::max(Excess,P.Y+(A-X)*P.X+(B-Z)*P.Z-Sample(A,B).Y);
        };
        for (int J=int((Z-R)*.1);J<=int((Z+R)*.1);++J)
            for (int I=int((X-R)*.1);I<=int((X+R)*.1);++I)
            {
                const double L=std::max(10.*I,X-R),H=std::min(10.*I+10.,X+R);
                const double T=std::max(10.*J,Z-R),B=std::min(10.*J+10.,Z+R);
                Check(L,T);Check(H,T);Check(L,B);Check(H,B);
                const bool Other=Flip[J*Cells+I]!=0;
                const double M=Other?1.:-1.,C=Other?10.*(J-I):10.*(J+I+1);
                for (double A:{L,H}) { const double V=M*A+C;if (V>T && V<B) Check(A,V); }
                for (double V:{T,B}) { const double A=(V-C)*M;if (A>L && A<H) Check(A,V); }
            }
        return Excess;
    }

    // A short cut lawn on the actual 1 m park runs. Their visible top is
    // 4 cm above the unmodified DEM. Use the ordinary lawn instance, with
    // no extra component or run-time scene queries. A snapped camera can
    // be 2.83 m from its real position. The additional half metre keeps
    // every blade fully faded before it leaves a band.
    template<class TSubmit>
    void Lawn(int TX,int TZ,int X,int Z,TSubmit&& Submit) const
    {
        if (Park.size()!=ParkBytes || !Ready) return;
        constexpr int Bands[]={14,10,9};
        for (int J=std::max(0,Z-14);J<std::min(1000,Z+14);++J)
        for (int I=std::max(0,X-14);I<std::min(1000,X+14);++I)
        {
            const int Id=J*1000+I;
            if (!(Park[Id/8]&(1u<<(Id%8)))) continue;
            const double DX=I+.5-X,DZ=J+.5-Z,D=DX*DX+DZ*DZ;
            if (D>196.) continue;
            std::uint32_t Seed=((std::uint32_t(TX*1000+I)*2u+1u)*73856093u)^
                               ((std::uint32_t(TZ*1000+J)*2u+1u)*19349663u);
            const auto Random=[&](){ Seed=1664525u*Seed+1013904223u;return Seed/4294967296.; };
            const double Phase=Random()*6.283185307179586;
            for (int K=0;K<3;++K)
            {
                if (D>Bands[K]*Bands[K]) break;
                const double A=Phase+K*2.094395102393195,Offset=.115+.045*Random();
                const double E=I+.5+Offset*std::cos(A),S=J+.5+Offset*std::sin(A);
                const double Angle=Random()*6.283185307179586;
                const float Span=float(.67+.13*Random()),Tall=float(1.08+.55*Random());
                const Plane P=Sample(E,S);
                if (std::abs(P.X)+std::abs(P.Z)>.32) continue;
                const double Down=Drop(E,S,.315,P);
                if (Down>.018) continue;
                Submit(Plant{E,S,P.Y+.04-Down,P.X,P.Z,Angle,Span,Tall,Bands[K]-3.5f,float(Phase),4,false});
            }
        }
    }

    // X and Z are the camera rounded to the nearest four metres, relative
    // to this field. A fixed world seed and cell ownership keep the same
    // plants through movement, origin shifts and repeated visits.
    template<class TSubmit>
    void Visit(int TX,int TZ,int X,int Z,TSubmit&& Submit) const
    {
        if (!Ready || X<-Range || Z<-Range || X>1000+Range || Z>1000+Range) return;
        Lawn(TX,TZ,X,Z,Submit);
        const int Left=std::max(0,(X-Range)/Step),Right=std::min(Width-1,(X+Range)/Step);
        const int Top=std::max(0,(Z-Range)/Step),Bottom=std::min(Width-1,(Z+Range)/Step);
        for (int J=Top;J<=Bottom;++J) for (int I=Left;I<=Right;++I)
        {
            const int Kind=At(I,J);
            if (!Kind) continue;
            const int CX=I*Step+2,CZ=J*Step+2,DX=CX-X,DZ=CZ-Z,D=DX*DX+DZ*DZ;
            if (D>Range*Range) continue;
            // The same half-metre seed and recurrence as meadow.js.
            std::uint32_t Seed=(std::uint32_t(TX*1000+CX)*2u*73856093u)^
                               (std::uint32_t(TZ*1000+CZ)*2u*19349663u);
            const auto Random=[&](){ Seed=1664525u*Seed+1013904223u;return Seed/4294967296.; };
            const double Phase=Random()*6.283185307179586;
            for (int K=0;K<Slots;++K)
            {
                const int Outer=Kind==1?29:Ranges[K];
                if (D>Outer*Outer || (Kind==1 && K)) break;
                const double A=Phase+K*2.4,Radius=K?.36+.72*Random():.35*Random();
                const double E=CX+Radius*std::cos(A),S=CZ+Radius*std::sin(A);
                const bool Long=Kind==1 || (Kind==3 && (K==0 || K==3 || K==6));
                const float Span=Long?float(.37+.39*Random()):float(1.42+.65*Random());
                const float Tall=Long?float((.26+.31*Random())*(Kind==1?.7:1.)):float(1.21+.88*Random());
                const double Angle=Random()*6.283185307179586;
                const Plane P=Sample(E,S);
                if (std::abs(P.X)+std::abs(P.Z)>.58) continue;
                const double Down=Drop(E,S,(Long?.34:.36)*Span+(Long?.06:.025),P);
                if (Down>(Long?.055:.023)) continue;
                Submit(Plant{E,S,P.Y-Down,P.X,P.Z,Angle,Span,Tall,float(Outer-5),float(Phase),Kind,Long});
            }
        }
    }
};
}
