#pragma once

#include "KoopLatheCells.h"
#include "../KOOPWorld/Public/KoopBeaconSites.h"
#include <map>

namespace KoopGallery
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
inline constexpr double Tau=6.283185307179586;

struct Station
{
    Vec Centre{};
    std::vector<Id> Profile;
};

// In leveled-kit.mjs a round tube stores the intended radial direction
// on each vertex, even with only three samples per cross section. Face
// normals on squared beams do not converge at a common centre.
struct Pipe
{
    bool Loop=false;
    double Radius=0.;
    std::vector<Station> Path;
    Id Sides=0;

    bool Read(const Source& Input,const std::vector<Id>& Faces)
    {
        if (Faces.size()<6 || Faces.size()>384) return false;
        Loop=Faces.size()>16;
        std::map<Id,Id> Slots;
        for (Id I:Faces) for (Id K=0;K<3;++K) Slots.emplace(Input.Index(I+K),0);
        if ((Loop ? 2 : 1)*Slots.size()!=Faces.size()) return false;
        Vec Centre{};
        double Lo=1.e9,Hi=-1.e9,Down=1.,Up=-1.;
        const auto Paint=Input.At(Slots.begin()->first);
        for (const auto& Pair:Slots)
        {
            const Point P=Input.At(Pair.first);
            for (Id K=0;K<4;++K) if (P.Colour[K]!=Paint.Colour[K]) return false;
            if (P.Tags[0] || P.Tags[1] || P.UV[0] || P.UV[1]) return false;
            const Vec Q=Position(P),N=Normal(P);
            if (std::abs(Length(N)-1.)>.01) return false;
            Centre=Add(Centre,Q,1./Slots.size());
            Lo=std::min(Lo,Q[2]);Hi=std::max(Hi,Q[2]);
            Down=std::min(Down,N[2]);Up=std::max(Up,N[2]);
        }
        if (Loop)
        {
            if (Up-Down<1.66) return false;
            Radius=(Hi-Lo)/(Up-Down);
        }
        else
        {
            if (Hi-Lo<6. || Hi-Lo>235. || Down<-.01 || Up>.01) return false;
            for (auto Entry:Slots)
            {
                const Vec P=Position(Input.At(Entry.first));
                Radius+=std::hypot(P[0]-Centre[0],P[1]-Centre[1])/Slots.size();
            }
        }
        if (Radius<1.32 || Radius>8.) return false;

        // Resolve the generator's shared spine before reading adjacency.
        // Account for GLB position quantisation and packed vertex normals.
        for (const auto& Pair:Slots)
        {
            const auto P=Input.At(Pair.first);
            const Vec C=Add(Position(P),Normal(P),-Radius);
            auto It=std::find_if(Path.begin(),Path.end(),[&](const Station& Row)
            {
                return Length(Delta(C,Row.Centre))<.61;
            });
            if (It==Path.end()) Path.push_back({C,{Pair.first}});
            else It->Profile.push_back(Pair.first);
        }
        if (Loop ? (Path.size()<8 || Path.size()>40) : Path.size()!=2) return false;
        Sides=Id(Path.front().Profile.size());
        if (Sides<3 || Sides>8 || Sides*Path.size()!=Slots.size()) return false;
        const auto Phase=[&](const Station& Row)
        {
            return std::atan2(Row.Centre[1]-Centre[1],Row.Centre[0]-Centre[0]);
        };
        for (auto& Row:Path)
        {
            if (Row.Profile.size()!=Sides) return false;
            Row.Centre={};
            for (const Id P:Row.Profile) Row.Centre=Add(Row.Centre,Position(Input.At(P)),1./Sides);
        }
        if (Loop)
            std::sort(Path.begin(),Path.end(),[&](const Station& A,const Station& B){return Phase(A)<Phase(B);});
        else if (Path.front().Centre[2]>Path.back().Centre[2]) std::reverse(Path.begin(),Path.end());
        const Id N=Id(Path.size());
        const double Circumradius=Length(Delta(Path.front().Centre,Centre));
        for (Id J=0;J<N;++J)
        {
            auto& Row=Path[J];
            const Vec Spoke=Delta(Row.Centre,Centre);
            if (Loop && (std::abs(Length(Spoke)-Circumradius)>.45 || Circumradius<20. ||
                std::abs(Spoke[2])>.29)) return false;
            const Vec Axis=Loop ? Unit(Delta(Path[(J+1)%N].Centre,Path[(J+N-1)%N].Centre)) : Vec{0,0,1};
            const Vec U=Loop ? Unit(Spoke) : Vec{1,0,0},V=Cross(Axis,U);
            const auto Angle=[&](Id I)
            {
                const Vec M=Normal(Input.At(I));
                const double A=std::atan2(Dot(M,V),Dot(M,U));
                return A<-.15 ? A+Tau : A;
            };
            auto& Points=Row.Profile;
            std::sort(Points.begin(),Points.end(),[&](Id A,Id B){return Angle(A)<Angle(B);});
            const double Initial=Angle(Points[0]);
            for (Id K=0;K<Sides;++K)
            {
                const auto P=Input.At(Points[K]);
                if (std::abs(Dot(Normal(P),Axis))>.032 ||
                    std::abs(Angle(Points[K])-Initial-K*Tau/Sides)>.038 ||
                    Length(Delta(Add(Position(P),Normal(P),-Radius),Row.Centre))>.39) return false;
                Slots[Points[K]]=J*Sides+K;
            }
        }
        KoopLathe::Cells Cells(Sides,N,Loop);
        for (Id I:Faces)
        {
            Id Index[3];
            Point P[3];
            for (Id J=0;J<3;++J)
            {
                const auto K=Input.Index(I+J);
                Index[J]=Slots[K];
                P[J]=Input.At(K);
            }
            const Vec Out=Cross(Delta(Position(P[2]),Position(P[0])),Delta(Position(P[1]),Position(P[0])));
            if (Dot(Unit(Out),Normal(P[0]))<.32 || !Cells.Add(Index)) return false;
        }
        return Cells.Complete();
    }
};

class Gallery : public KoopGate::Surface
{
    using Ring=std::vector<Id>;

    Id Put(Point P,Vec PositionCm,Vec N)
    {
        for (Id I=0;I<3;++I)
        {
            P.P[I]=float(PositionCm[I]);
            P.N[I]=float(N[I]);
        }
        return Place(P);
    }
    void Strip(const Ring& A,const Ring& B)
    {
        for (Id I=0;I<A.size();++I)
        {
            const Id J=(I+1)%Id(A.size());
            Face(A[I],B[I],B[J]);
            Face(A[I],B[J],A[J]);
        }
    }
    void Round(const Source& Input,const Pipe& Tube)
    {
        const Id Steps=Tube.Sides==3 ? 8 : Tube.Sides==4 ? 8 : 6;
        const double Angle=Tau/Tube.Sides;
        Ring First,Last;
        for (const auto& Row:Tube.Path)
        {
            Ring Next;
            for (Id K=0;K<Tube.Sides;++K)
            {
                const auto A=Input.At(Row.Profile[K]);
                const auto B=Input.At(Row.Profile[(K+1)%Tube.Sides]);
                const Vec U=Normal(A),V=Normal(B);
                // Pass through every decoded sample, even when positions
                // and normals have been quantised at different scales.
                Next.push_back(Place(A));
                for (Id J=1;J<Steps;++J)
                {
                    const double T=double(J)/Steps;
                    const Vec N=Unit(Add(Add({},U,std::sin((1.-T)*Angle)),V,std::sin(T*Angle)));
                    const Vec Chord=Add(Position(A),Delta(Position(B),Position(A)),T);
                    const Vec Correction=Delta(N,Add(U,Delta(V,U),T));
                    Next.push_back(Put(A,Add(Chord,Correction,Tube.Radius),N));
                }
            }
            if (Last.empty()) First=Next;
            else Strip(Last,Next);
            Last=std::move(Next);
        }
        if (Tube.Loop) Strip(Last,First);
        else OpenEdges+=2*Id(First.size());
    }

    static constexpr Id Segments=48;
    static Vec Direction(Id K)
    {
        const double A=Tau*K/Segments;
        return {std::cos(A),std::sin(A),0.};
    }

    using Hex=std::array<Vec,6>;
    void Fastener(const Ring& Outer,const Ring& Inner,Id I,const Point& Paint,bool High)
    {
        // Replace two strips of the annular seat with one fitted socket
        // screw. Its bottom perimeter is shared with the seat, so the dark
        // hexagonal recess needs no overlaid faces or decals.
        const Id K=(I+2)%Segments;
        Hex Prev{Position(At(Outer[I])),Position(At(Inner[I])),Position(At(Inner[I+1])),
                 Position(At(Inner[K])),Position(At(Outer[K])),Position(At(Outer[I+1]))};
        const Vec Mid=Add(Prev[2],Delta(Prev[5],Prev[2]),.5);
        const Vec U=Direction(I+1),V=Cross({0.,0.,1.},U);
        const double Radius=std::min(.51,.34*Length(Delta(Prev[5],Prev[2])));
        const Vec Up{0.,0.,High ? -1. : 1.};
        auto Step=[&](double Scale,double Z,double Shade)
        {
            Hex Next{};
            for (Id J=0;J<6;++J)
            {
                const double A=-Tau*(J+1)/6.;
                const Vec Along=Add(Add({},U,std::cos(A)),V,std::sin(A));
                Next[J]=Add(Add(Mid,Along,Radius*Scale),Up,Z);
            }
            Point Finish=Paint;
            for (Id C=0;C<3;++C) Finish.Colour[C]*=float(Shade);
            for (Id J=0;J<6;++J)
            {
                const Id L=(J+1)%6;
                auto N=Unit(Cross(Delta(Next[J],Prev[L]),Delta(Next[L],Prev[J])));
                if (High) N=Add({},N,-1.);
                const Id A=Put(Finish,Prev[J],N),B=Put(Finish,Prev[L],N);
                const Id C=Put(Finish,Next[L],N),D=Put(Finish,Next[J],N);
                // On both wide sides anchor the diagonal to the outside
                // edge. The inside corner can be level with a hex flat.
                if (J==3)
                {
                    if (High) {Face(A,D,B);Face(B,D,C);}
                    else {Face(A,B,D);Face(B,C,D);}
                }
                else if (High) {Face(A,C,B);Face(A,D,C);}
                else {Face(A,B,C);Face(A,C,D);}
            }
            Prev=Next;
        };
        Step(1.,0.,1.);
        Step(1.,.26,.53);
        Step(.81,.40,.71);
        Step(.43,.40,.61);
        Step(.43,.17,.18);
        Point Well=Paint;
        for (Id C=0;C<3;++C) Well.Colour[C]*=.085f;
        const Id Begin=Vertices;
        for (Vec P:Prev) Put(Well,P,Up);
        for (Id J=1;J<5;++J)
        {
            if (High) Face(Begin,Begin+J+1,Begin+J);
            else Face(Begin,Begin+J,Begin+J+1);
        }
        ++Bolts;
    }

    // Keep the two original radii, axis, paint and outer height. The
    // rolled shoulder, return at the gland and fasteners are estimates.
    Ring Collar(const Source& Input,const Pipe& Sleeve,const Pipe& Stem,bool High)
    {
        const auto& Start=High ? Sleeve.Path.back() : Sleeve.Path.front();
        const auto& End=High ? Sleeve.Path.front() : Sleeve.Path.back();
        const Point Paint=Input.At(Start.Profile[0]);
        const Vec Up{0.,0.,High ? -1. : 1.};
        const double H=Length(Delta(End.Centre,Start.Centre)),R=Sleeve.Radius;
        const Vec Root=Start.Centre;
        const auto& Shaft=High ? Stem.Path.back() : Stem.Path.front();
        const Vec Axis=Add(Shaft.Centre,Up,H);
        Ring Last;
        const auto Turn=[&](double D,double Size,double Outside,double Above)
        {
            Ring Next;
            for (Id I=0;I<Segments;++I)
            {
                const Vec N=Direction(I);
                Next.push_back(Put(Paint,Add(Add(Root,Up,D),N,Size),
                    Unit(Add(Add({},N,Outside),Up,Above))));
            }
            if (!Last.empty())
            {
                if (High) Strip(Next,Last);
                else Strip(Last,Next);
            }
            Last=std::move(Next);
        };
        Turn(0.,R,1.,0.);
        Turn(.72,R,1.,0.);
        Turn(.92,R-.23,.95,.31);
        Turn(1.18,R-.23,.95,-.31);
        Turn(1.4,R,1.,0.);
        Turn(H-.58,R,1.,0.);
        Turn(H-.28,R-.07,.83,.55);
        Turn(H-.08,R-.26,.55,.83);
        Turn(H,R-.52,0.,1.);
        Ring Seat,Joint;
        const Point Body=Input.At(Shaft.Profile[0]);
        for (Id I=0;I<Segments;++I)
        {
            const Vec N=Direction(I);
            Seat.push_back(Put(Paint,Add(Axis,N,Stem.Radius+.34),Up));
            Joint.push_back(Put(Body,Add(Add(Axis,Up,.37),N,Stem.Radius),N));
        }
        for (Id I=0;I<Segments;++I)
        {
            if (I%12==5)
            {
                Fastener(Last,Seat,I,Paint,High);
                ++I;
                continue;
            }
            const Id K=(I+1)%Segments;
            const Ring& A=High ? Seat : Last;
            const Ring& B=High ? Last : Seat;
            Face(A[I],B[I],B[K]);
            Face(A[I],B[K],A[K]);
        }
        if (High) Strip(Joint,Seat);
        else Strip(Seat,Joint);
        return Joint;
    }

    // Identify only a concentric short socket sharing one end of a longer
    // post. A standalone railing post keeps both original ends.
    static bool Mate(const Pipe& Stem,const Pipe& Candidate,bool High)
    {
        if (Stem.Loop || Candidate.Loop || Stem.Sides!=4 || Candidate.Sides!=6 ||
            Stem.Radius<2.9 || Stem.Radius>5.9 || Candidate.Radius<Stem.Radius+1.9) return false;
        const auto Height=[](const Pipe& P){return P.Path.back().Centre[2]-P.Path.front().Centre[2];};
        if (Height(Stem)<23 || Height(Candidate)>16) return false;
        const auto End=[High](const Pipe& P){return High ? P.Path.back().Centre : P.Path.front().Centre;};
        return Length(Delta(End(Stem),End(Candidate)))<.38;
    }
    void Assemble(const Source& Input,const std::vector<Pipe>& Pipes)
    {
        std::vector<bool> Done(Pipes.size());
        for (Id I=0;I<Pipes.size();++I)
        {
            const auto& Stem=Pipes[I];
            if (Stem.Loop || Stem.Sides!=4) continue;
            const Pipe *Lower=nullptr,*Upper=nullptr;
            for (Id J=0;J<Pipes.size();++J)
            {
                if (Done[J]) continue;
                if (!Lower && Mate(Stem,Pipes[J],false)) { Lower=&Pipes[J];Done[J]=true; }
                if (!Upper && Mate(Stem,Pipes[J],true)) { Upper=&Pipes[J];Done[J]=true; }
            }
            if (!Lower && !Upper) continue;
            const auto End=[&](const Pipe* Socket,bool High)
            {
                if (Socket)
                {
                    ++Sockets;
                    return Collar(Input,*Socket,Stem,High);
                }
                const auto& Row=High ? Stem.Path.back() : Stem.Path.front();
                const Point P=Input.At(Row.Profile[0]);
                Ring Line;
                for (Id K=0;K<Segments;++K)
                {
                    const auto N=Direction(K);
                    Line.push_back(Put(P,Add(Row.Centre,N,Stem.Radius),N));
                }
                return Line;
            };
            const Ring Low=End(Lower,false),High=End(Upper,true);
            Strip(Low,High);
            OpenEdges+=2*Segments;
            Done[I]=true;
        }
        for (Id I=0;I<Pipes.size();++I) if (!Done[I]) Round(Input,Pipes[I]);
    }


public:
    Id Posts=0,Loops=0,Kept=0,Sockets=0,Bolts=0,OpenEdges=0;
    bool Form(const Source& Input,const KoopBeacon::Site& Site)
    {
        *this=Gallery{};
        if (!Site.Loops || !Input.Vertices || Input.Vertices>32768 || Input.Indices>100000) return false;
        std::vector<std::vector<Id>> Adjacent(Input.Vertices);
        for (Id I=0;I<Input.Indices;++I) Adjacent[Input.Index(I)].push_back(I-I%3);
        std::vector<bool> Used(Input.Indices/3);
        std::vector<Id> Original(Input.Vertices,~Id(0));
        std::vector<Pipe> Pipes;
        for (Id I=0;I<Input.Indices;I+=3)
        {
            if (Used[I/3]) continue;
            std::vector<Id> Faces{I};
            Used[I/3]=true;
            for (std::size_t J=0;J<Faces.size();++J) for (Id K=0;K<3;++K)
            {
                auto& Links=Adjacent[Input.Index(Faces[J]+K)];
                for (Id F:Links) if (!Used[F/3])
                {
                    Used[F/3]=true;
                    Faces.push_back(F);
                }
                Links.clear();
            }
            Pipe Tube;
            if (Tube.Read(Input,Faces))
            {
                if (Tube.Loop) ++Loops;
                else ++Posts;
                Pipes.push_back(std::move(Tube));
                continue;
            }
            for (Id F:Faces)
            {
                Id IndicesOf[3];
                for (Id J=0;J<3;++J)
                {
                    const auto K=Input.Index(F+J);
                    if (Original[K]==~Id(0)) Original[K]=Place(Input.At(K));
                    IndicesOf[J]=Original[K];
                }
                Face(IndicesOf[0],IndicesOf[1],IndicesOf[2]);
                ++Kept;
            }
        }
        if (Loops!=Site.Loops || Posts>160) return false;
        Assemble(Input,Pipes);
        return true;
    }
};
}
