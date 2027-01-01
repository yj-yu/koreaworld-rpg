#pragma once
#include "KoopGateRelief.h"

// Inspect the original hero_pbr.Model.rod strips. Each run is one
// open prism with four matching faces in the steel or mast paint.
// No second tower layout, elevations, antenna list or texture atlas.
namespace KoopNamsan
{
using KoopGate::Add;
using KoopGate::Cross;
using KoopGate::Delta;
using KoopGate::Dot;
using KoopGate::Id;
using KoopGate::Length;
using KoopGate::Normal;
using KoopGate::Point;
using KoopGate::Position;
using KoopGate::Unit;
using KoopGate::Vec;
using Source=KoopGeometry::View;

inline Vec Along(Vec A,Vec B,double T) {return Add(A,Delta(B,A),T);}
inline double Mix(double A,double B,double T) {return A+(B-A)*T;}
inline bool Close(double A,double B) {return std::abs(A-B)<.1;}

struct Quad
{
    Point A{},B{},C{},D{};
    bool Read(const Source& Input,Id I)
    {
        const Id P=Input.Index(I),Q=Input.Index(I+1),R=Input.Index(I+2);
        if (P!=Input.Index(I+3) || R!=Input.Index(I+4)) return false;
        A=Input.At(P);
        B=Input.At(Q);
        C=Input.At(R);
        D=Input.At(Input.Index(I+5));
        return true;
    }
    Point Paint(double U,double V) const
    {
        const auto Value=[&](double L,double R,double T,double W)
        {return float(Mix(Mix(L,R,U),Mix(W,T,U),V));};
        Point P=A;
        for (int J=0;J<4;++J) P.Colour[J]=Value(A.Colour[J],B.Colour[J],C.Colour[J],D.Colour[J]);
        for (int J=0;J<2;++J) P.UV[J]=Value(A.UV[J],B.UV[J],C.UV[J],D.UV[J]);
        return P;
    }
    bool Region(double U,double V,double X,double Y) const
    {
        const auto At=[](const Point& P,double S,double T)
        {
            return Close(P.UV[0]*1024.,S) && Close(P.UV[1]*1024.,T) && !P.Tags[0] && !P.Tags[1];
        };
        return At(A,U,V) && At(B,X,V) && At(C,X,Y) && At(D,U,Y);
    }
};

struct Beam
{
    Quad Side[4];
    Vec Start{},End{},Axis{},U{},V{};
    double Radius=0,Span=0;
    bool Read(const Source& Input,Id I)
    {
        if (I>Input.Indices || Input.Indices-I<24 || !Side[0].Read(Input,I)) return false;
        const double X=1024.*Side[0].A.UV[0];
        if (!Close(X,300) && !Close(X,364) && !Close(X,428)) return false;
        Start=End={};
        for (int J=0;J<4;++J)
        {
            auto& F=Side[J];
            if ((J && !F.Read(Input,I+6*J)) || !F.Region(X,188,X+56,132)) return false;
            Start=Add(Start,Position(F.A),.25);
            End=Add(End,Position(F.D),.25);
        }
        Span=Length(Delta(End,Start));
        if (Span<60. || Span>1200.) return false;
        Axis=Unit(Delta(End,Start));
        Radius=0;
        for (const auto& S:Side) Radius+=.125*(Length(Delta(Position(S.A),Start))+Length(Delta(Position(S.D),End)));
        if (Radius<2.5 || Radius>25. || Span<5.*Radius) return false;
        const Vec Angle=Delta(Position(Side[0].A),Start);
        U=Unit(Add(Angle,Axis,-Dot(Angle,Axis)));
        V=Cross(Axis,U);
        if (Dot(V,Delta(Position(Side[0].B),Start))<0.) V=Delta({},V);
        const Vec Test[4]={U,V,Delta({},U),Delta({},V)};
        for (int J=0;J<4;++J)
        {
            const auto& F=Side[J];
            const auto& Next=Side[(J+1)%4];
            if (Length(Delta(Position(F.B),Position(Next.A)))>.05 ||
                Length(Delta(Position(F.C),Position(Next.D)))>.05 ||
                Length(Delta(Position(F.A),Add(Start,Test[J],Radius)))>.9 ||
                Length(Delta(Position(F.D),Add(End,Test[J],Radius)))>.9 ||
                Dot(Normal(F.A),Unit(Add(Test[J],Test[(J+1)%4])))<.96) return false;
        }
        return true;
    }
};


// On the glass strip sixteen leaning panes span the width of the chart.
// The shared lathing may pick either diagonal, including on a UV seam.
struct Bay : Quad
{
    bool Read(const Source& Input,Id I)
    {
        if (I>Input.Indices || Input.Indices-I<6) return false;
        const Point First=Input.At(Input.Index(I));
        if (First.P[2]<10900 || First.P[2]>13400 || First.UV[0]*1024.<491.9 ||
            (!Close(1024.*First.UV[1],96) && !Close(1024.*First.UV[1],4))) return false;
        Point Corners[6];
        double X=1024;
        for (Id K=0;K<6;++K)
        {
            Corners[K]=Input.At(Input.Index(I+K));
            X=std::min(X,1024.*Corners[K].UV[0]);
        }
        const double Column=std::round((X-492.)/33.);
        if (Column<0 || Column>=16 || !Close(X,492.+33.*Column)) return false;
        unsigned Covered[2]{};
        Id Seen[4]{};
        Point* P[4]={&A,&B,&C,&D};
        for (Id K=0;K<6;++K)
        {
            const auto& V=Corners[K];
            const bool Right=V.UV[0]*1024.>X+16.,Top=V.UV[1]*1024.<50.;
            const Id Slot=Top ? (Right ? 2 : 3) : (Right ? 1 : 0);
            const unsigned Bit=1u<<Slot;
            const Id Index=Input.Index(I+K);
            if ((Covered[K/3]&Bit) || ((Covered[0]&Bit) && Index!=Seen[Slot])) return false;
            Seen[Slot]=Index;
            *P[Slot]=V;
            Covered[K/3]|=Bit;
        }
        const auto Diagonal=Covered[0]&Covered[1];
        if ((Diagonal!=5 && Diagonal!=10) || !Region(492.+33.*Column,96,525.+33.*Column,4)) return false;
        if (!Close(A.P[2],B.P[2]) || !Close(C.P[2],D.P[2]) || A.P[2]<10900 || D.P[2]>13400 ||
            D.P[2]-A.P[2]<285 || D.P[2]-A.P[2]>350) return false;
        const Vec Across=Delta(Position(B),Position(A)),Up=Delta(Position(D),Position(A));
        if (Length(Across)<115 || Length(Across)>136 ||
            Length(Delta(Across,Delta(Position(C),Position(D))))>7. || Length(Up)>360) return false;
        const Vec Face=Unit(Cross(Up,Across));
        for (const auto* V:P) if (Dot(Normal(*V),Face)<.98 || Normal(*V)[2]>=0.) return false;
        return true;
    }

    // The author painted vertical rails every 1.3 m, sill and head
    // 10 cm deep, and an 8 cm bar with its centre at 1.02 m.
    static double Edge(double X,double Y)
    {
        return std::min({X-.05,1.25-X,Y-.1,3.4-Y,std::abs(Y-1.02)-.04});
    }
    Vec Sample(double X,double Y) const
    {
        const double U=X/1.30,V=Y/3.50;
        const Vec L=Along(Position(A),Position(B),U),R=Along(Position(D),Position(C),U);
        const Vec Start=Along(Normal(A),Normal(B),U),End=Along(Normal(D),Normal(C),U);
        const double Gap=Edge(X,Y);
        // Soft bevel, dark seal, then the glass behind the seal. Bring the
        // ends back to the painted drum so the slab sees no open rim.
        const double Lip=2.16-.15*KoopGate::Ease(-.020,-.012,Gap)
            -2.38*KoopGate::Ease(-.012,.002,Gap)+.45*KoopGate::Ease(.002,.008,Gap)
            -.60*KoopGate::Ease(.010,.019,Gap);
        const double Flush=KoopGate::Ease(0.,.016,std::min(Y,3.5-Y));
        return Add(Along(L,R,V),Unit(Along(Start,End,V)),Lip*Flush);
    }
};

class Tower : public KoopGate::Surface
{
    Id Vertex(Point P,Vec Location,Vec Direction,double Tone=1.)
    {
        for (int J=0;J<3;++J)
        {
            P.P[J]=float(Location[J]);
            P.N[J]=float(Direction[J]);
            P.Colour[J]*=float(Tone);
        }
        return Place(P);
    }
    void Panel(Id A,Id B,Id C,Id D)
    {
        const Vec Out=Cross(Delta(Position(At(B)),Position(At(A))),Delta(Position(At(D)),Position(At(A))));
        if (Dot(Out,Normal(At(A)))<0.)
        {
            Face(A,B,C); Face(A,C,D);
        }
        else
        {
            Face(A,C,B); Face(A,D,C);
        }
    }

    void Tube(const Beam& B)
    {
        // Flared sockets around larger members, rolled ends on the rail.
        // Radius and end distances below are fractions of the measured
        // prism radius. Keep the joins within the original swept envelope.
        struct Section { double Axial,Scale,Slope,Tone; };
        static constexpr Section Mast[]={
            {0.,.87,1.,.46},{.055,.956,.45,.78},{.12,.97,0.,.98},
            {.40,.97,0.,1.},{.45,.95,-1.,.93},{.50,.838,-1.,.51},
            {.54,.824,0.,.67},{.58,.85,.30,.92},{.625,.847,-.30,.96},{.69,.82,0.,1.}
        };
        static constexpr Section Rail[]={
            {0.,.84,.8,.68},{.085,.92,0.,1.},{.42,.92,0.,.94},
            {.48,.835,-.6,.57},{.56,.815,0.,1.}
        };
        constexpr double Tau=6.28318530717958647693;
        const bool Heavy=B.Radius>8.;
        const auto* Rows=Heavy ? Mast : Rail;
        const int Count=Heavy ? int(sizeof(Mast)/sizeof(*Mast)) : int(sizeof(Rail)/sizeof(*Rail));
        const int Steps=Heavy ? 6 : 4;
        for (int Side=0;Side<4;++Side)
        {
            const auto& Tile=B.Side[Side];
            const Id First=Vertices;
            for (int I=0;I<=Steps;++I)
            {
                const double U=double(I)/Steps;
                const double Angle=(Side+U)*.25*Tau;
                const Vec Across=Add(Add({},B.U,std::cos(Angle)),B.V,std::sin(Angle));
                for (int J=0;J<Count*2;++J)
                {
                    const bool Far=J>=Count;
                    const auto& Row=Rows[Far ? 2*Count-J-1 : J];
                    const double T=Row.Axial*B.Radius/B.Span;
                    const double V=Far ? 1.-T : T;
                    const Vec Out=Unit(Add(Across,B.Axis,Far ? Row.Slope : -Row.Slope));
                    const Vec P=Add(Along(B.Start,B.End,V),Across,Row.Scale*B.Radius);
                    Vertex(Tile.Paint(U,V),P,Out,Row.Tone);
                }
            }
            const Id Pitch=2*Count;
            for (int I=0;I<Steps;++I) for (Id J=0;J+1<Pitch;++J)
            {
                const Id A=First+I*Pitch+J;
                Panel(A,A+Pitch,A+Pitch+1,A+1);
            }
        }
        ++Beams;
    }


    void Rails(const Bay& Tile)
    {
        constexpr double Xs[]={0,.030,.038,.041,.045,.049,.052,.058,.060,.064,.069,
                               1.231,1.236,1.240,1.242,1.248,1.251,1.255,1.259,1.262,1.270,1.3};
        constexpr double Ys[]={0,.004,.012,.016,
            .080,.088,.091,.095,.099,.102,.108,.110,.114,.119,
            .961,.966,.970,.972,.978,.981,.985,.989,.992,1.000,
            1.040,1.048,1.051,1.055,1.059,1.062,1.068,1.070,1.074,1.079,
            3.381,3.386,3.390,3.392,3.398,3.401,3.405,3.409,3.412,3.420,
            3.484,3.488,3.496,3.5};
        constexpr Id Width=sizeof(Xs)/sizeof(*Xs),Height=sizeof(Ys)/sizeof(*Ys);
        const Id First=Vertices;
        for (double Y:Ys)
        for (double X:Xs)
        {
            // Derivatives in the source bay, before position rounding.
            constexpr double E=.002;
            const Vec DX=Delta(Tile.Sample(X+E,Y),Tile.Sample(X-E,Y));
            const Vec DY=Delta(Tile.Sample(X,Y+E),Tile.Sample(X,Y-E));
            const double Gap=Bay::Edge(X,Y);
            const double Seal=KoopGate::Ease(-.001,.004,Gap)*(1.-KoopGate::Ease(.012,.019,Gap));
            Vertex(Tile.Paint(X/1.30,Y/3.5),Tile.Sample(X,Y),Unit(Cross(DY,DX)),1.-.73*Seal);
        }
        for (Id Row=0;Row+1<Height;++Row) for (Id Col=0;Col+1<Width;++Col)
        {
            const Id A=First+Row*Width+Col;
            // At a gasket corner the two bevels meet at a right angle.
            // Keep the diagonal whose worse facet best follows the normals.
            const Id B=A+1,C=A+Width+1,D=A+Width;
            auto Fit=[&](Id I,Id J,Id K)
            {
                const Point& L=At(I);
                const Point& M=At(J);
                const Point& R=At(K);
                const Vec Face=Cross(Delta(Position(R),Position(L)),Delta(Position(M),Position(L)));
                return Dot(Unit(Face),Unit(Add(Add(Normal(L),Normal(M)),Normal(R))));
            };
            if (std::min(Fit(B,C,D),Fit(B,D,A))>std::min(Fit(A,B,C),Fit(A,C,D))) Panel(B,C,D,A);
            else Panel(A,B,C,D);
        }
        ++Bays;
    }

public:
    Id Beams=0,Bays=0;
    bool Form(const Source& Input)
    {
        if (Vertices || !Input.Vertices || Input.Vertices>120000 || Input.Indices>300000) return false;
        std::vector<Id> Copy(Input.Vertices,~Id(0));
        auto Original=[&](Id I)
        {
            const Id AtIndex=Input.Index(I);
            auto& Result=Copy[AtIndex];
            if (Result==~Id(0)) Result=Place(Input.At(AtIndex));
            return Result;
        };
        for (Id I=0;I<Input.Indices;)
        {
            Bay Tile;
            if (Tile.Read(Input,I))
            {
                if (Bays>=400) return false;
                Rails(Tile);
                I+=6;
                continue;
            }
            Beam B;
            if (B.Read(Input,I))
            {
                if (Beams>=1600) return false;
                Tube(B);
                I+=24;
                continue;
            }
            // A lathed disk at radius zero can have distinct UVs at the
            // same point. Drop only its zero-area half before the build.
            const Vec A=Position(Input.At(Input.Index(I)));
            const Vec R=Position(Input.At(Input.Index(I+1)));
            const Vec C=Position(Input.At(Input.Index(I+2)));
            if (Length(Cross(Delta(R,A),Delta(C,A)))>0.)
            {
                const Id First=Original(I),Second=Original(I+1),Third=Original(I+2);
                Face(First,Second,Third);
            }
            I+=3;
        }
        // If the original modelling recipe changes, load the unmodified part.
        return Beams>=300 && Bays>=180;
    }
};
}
