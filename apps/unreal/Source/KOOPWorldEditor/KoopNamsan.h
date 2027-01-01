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

public:
    Id Beams=0;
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
        return Beams>=300;
    }
};
}
