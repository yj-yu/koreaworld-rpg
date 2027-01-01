#pragma once

#include "KoopGateRelief.h"
#include "../KOOPWorld/Public/KoopBeaconSites.h"
#include <map>
#include <utility>

// Local centimetres. Read the original lathe, including its quantisation
// and sloping courses. Window boxes, gallery rims and door lamps can share
// this draw. Keep their original vertices and indices.
namespace KoopBeacon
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
using Panel=std::array<Point,4>;

struct Drum
{
    std::vector<std::vector<Point>> Rows;
    double Low=0.,Height=0.,Radius=0.;
    static double Angle(Vec A,Vec B)
    {
        return std::atan2(Cross(A,B)[2],A[0]*B[0]+A[1]*B[1]);
    }

    bool Read(const Source& Input,const std::vector<Id>& Faces)
    {
        if (Faces.size()<16 || Faces.size()>96 || Faces.size()%2) return false;
        std::map<Vec,Point> Unique;
        for (Id I:Faces) for (Id J=0;J<3;++J)
        {
            const auto V=Input.At(Input.Index(I+J));
            Unique.emplace(Position(V),V);
        }
        if (Unique.size()<16 || Unique.size()>80) return false;
        std::vector<Point> Sorted;
        Vec Centre{};
        for (const auto& Entry:Unique)
        {
            Centre=Add(Centre,Entry.first,1./Unique.size());
            Sorted.push_back(Entry.second);
        }
        Centre[2]=0.;
        std::sort(Sorted.begin(),Sorted.end(),[](const Point& A,const Point& B){return A.P[2]<B.P[2];});
        Low=Sorted.front().P[2];
        Height=Sorted.back().P[2]-Low;
        if (Height<24 || Height>200) return false;
        for (const auto& P:Sorted)
        {
            if (Rows.empty() || P.P[2]-Rows.back().front().P[2]>1.) Rows.emplace_back();
            Rows.back().push_back(P);
        }
        const Id Sides=Id(Rows.front().size());
        if ((Sides!=8 && Sides!=12 && Sides!=16 && Sides!=28) || Rows.size()<2 || Rows.size()>4 ||
            Faces.size()!=2*Sides*(Rows.size()-1)) return false;
        auto Radial=[&](const Point& P){return Vec{P.P[0]-Centre[0],P.P[1]-Centre[1],0.};};
        const auto Ordering=[&](const Point& A,const Point& B)
        {
            const Vec U=Radial(A),V=Radial(B);
            return std::atan2(U[1],U[0])<std::atan2(V[1],V[0]);
        };
        std::map<Vec,Id> Cell;
        for (Id J=0;J<Rows.size();++J)
        {
            auto& Line=Rows[J];
            if (Line.size()!=Sides) return false;
            std::sort(Line.begin(),Line.end(),Ordering);
            // Two almost equal angles can straddle the atan2 cut.
            const Vec Start=Radial(Rows.front().front());
            auto First=std::min_element(Line.begin(),Line.end(),[&](const Point& A,const Point& B)
            {
                return std::abs(Angle(Start,Radial(A)))<std::abs(Angle(Start,Radial(B)));
            });
            std::rotate(Line.begin(),First,Line.end());
            const double R=Length(Radial(Line.front()));
            if (R<26. || R>190.) return false;
            if (!J) Radius=R;
            if (std::abs(Radius-R)>5.) return false;
            for (Id K=0;K<Sides;++K)
            {
                const auto& P=Line[K];
                const auto D=Radial(P);
                if (std::abs(Length(D)-R)>1.5 || Dot(Unit(D),Normal(P))<.78 ||
                    std::abs(Angle(D,Radial(Line[(K+1)%Sides]))-6.283185307179586/Sides)>.027 ||
                    std::abs(Angle(D,Radial(Rows[0][K])))>.02 ||
                    (J && P.P[2]-Rows[J-1][K].P[2]<5.)) return false;
                Cell.emplace(Position(P),Sides*J+K);
            }
        }

        // Every panel needs exactly the two faces on opposite sides of
        // one diagonal, with the winding expected by the native reader.
        std::vector<unsigned> Cuts(Sides*(Rows.size()-1));
        for (Id I:Faces)
        {
            Id Index[3];
            Point Tri[3];
            for (Id J=0;J<3;++J)
            {
                Tri[J]=Input.At(Input.Index(I+J));
                Index[J]=Cell.find(Position(Tri[J]))->second;
            }
            const Vec N=Cross(Delta(Position(Tri[1]),Position(Tri[0])),Delta(Position(Tri[2]),Position(Tri[0])));
            if (Dot(Unit(N),Unit(Radial(Tri[0])))>-.74) return false;
            const Id Band=std::min({Index[0],Index[1],Index[2]})/Sides;
            Id Left=Index[0]%Sides;
            for (const Id P:Index) if ((P+1)%Sides==Left) Left=P%Sides;
            if (Band+1>=Rows.size()) return false;
            unsigned Mask=0;
            for (const Id P:Index)
            {
                const Id X=(P+Sides-Left)%Sides,Y=P/Sides-Band;
                if (X>1 || Y>1) return false;
                Mask|=1u<<(2*Y+X);
            }
            unsigned& Pair=Cuts[Band*Sides+Left];
            if (Mask==7) Pair|=1;
            else if (Mask==14) Pair|=2;
            else if (Mask==11) Pair|=4;
            else if (Mask==13) Pair|=8;
            else return false;
        }
        return std::all_of(Cuts.begin(),Cuts.end(),[](unsigned Value){return Value==3 || Value==12;});
    }
};

class Lantern : public KoopGate::Surface
{
    Point Shade(Point V,float Layer,Vec N) const
    {
        V.Tags[0]=Layer;
        for (Id I=0;I<3;++I) V.N[I]=float(N[I]);
        return V;
    }
    void Triangle(const Point& A,const Point& B,const Point& C,float Layer)
    {
        const auto N=Unit(Cross(Delta(Position(C),Position(A)),Delta(Position(B),Position(A))));
        const Id I=Place(Shade(A,Layer,N));
        Place(Shade(B,Layer,N));
        Place(Shade(C,Layer,N));
        Face(I,I+1,I+2);
    }
    void Quad(const Panel& P,float Layer)
    {
        const auto N=Unit(Cross(Delta(Position(P[3]),Position(P[1])),Delta(Position(P[2]),Position(P[0]))));
        const Id First=Vertices;
        for (const auto& V:P) Place(Shade(V,Layer,N));
        Face(First,First+1,First+2);
        Face(First,First+2,First+3);
    }
    using Course=std::array<Point,2>;
    using Edges=std::vector<Course>;

    // Progressively double the number of samples on each reveal. A long
    // thin triangle fan would invert some faces on the 1/16 cm grid.
    void Connect(const Edges& Outer,const Edges& Inner,float Layer)
    {
        Quad({Outer.front()[0],Inner.front()[0],Inner.front()[1],Outer.front()[1]},Layer);
        Quad({Inner.back()[0],Outer.back()[0],Outer.back()[1],Inner.back()[1]},Layer);
        Id J=0,K=0;
        while (J+1<Outer.size() || K+1<Inner.size())
        {
            if (K+1==Inner.size() || (J+1<Outer.size() &&
                (J+1)*(Inner.size()-1)<=(K+1)*(Outer.size()-1)))
            {
                Triangle(Outer[J][0],Outer[J+1][0],Inner[K][0],Layer);
                Triangle(Outer[J][1],Inner[K][1],Outer[J+1][1],Layer);
                ++J;
            }
            else
            {
                Triangle(Outer[J][0],Inner[K+1][0],Inner[K][0],Layer);
                Triangle(Outer[J][1],Inner[K][1],Inner[K+1][1],Layer);
                ++K;
            }
        }
    }
    void Fit(const Panel& P,const Drum& Ring,Id Side,Id Count)
    {
        // Preserve all four boundary edges. Some source lamps stand just
        // ahead of an opaque window. Keep glass on or above that surface.
        const Vec A=Position(P[0]),B=Position(P[1]),C=Position(P[2]),D=Position(P[3]);
        const Vec N=Unit(Cross(Delta(D,B),Delta(C,A)));
        const double Width=.5*(Length(Delta(C,B))+Length(Delta(D,A)));
        const double Rise=.5*(Length(Delta(B,A))+Length(Delta(C,D)));
        const auto Sample=[&](double U,double V,double Relief)
        {
            const Vec L=Add(A,Delta(B,A),V),R=Add(D,Delta(C,D),V);
            const Vec SurfacePoint=Add(L,Delta(R,L),U);
            const Vec Q=Add(SurfacePoint,N,Relief);
            auto Out=P[0];
            for (Id K=0;K<3;++K) Out.P[K]=float(Q[K]);
            for (Id K=0;K<4;++K)
                Out.Colour[K]=float((1.-U)*((1.-V)*P[0].Colour[K]+V*P[1].Colour[K])+
                                        U *((1.-V)*P[3].Colour[K]+V*P[2].Colour[K]));
            // Angle and normalised height remain continuous across courses.
            Out.UV[0]=float(6.283185307179586*(Side+U)/Count);
            Out.UV[1]=float((SurfacePoint[2]-Ring.Low)/Ring.Height);
            Out.Tags[1]=float(Ring.Height/Ring.Radius);
            return Out;
        };
        const bool Stepped=Rise>=18. && Ring.Height<=80.;
        const auto Border=[&](double Inset,double Depth,Id Cuts)
        {
            Edges Line;
            if (!Stepped) Cuts=1;
            const double X=Inset/Width,Y=Inset/Rise;
            for (Id I=0;I<=Cuts;++I)
            {
                const double V=Y+(1.-2.*Y)*I/Cuts;
                Line.push_back({Sample(X,V,Depth),Sample(1.-X,V,Depth)});
            }
            return Line;
        };
        const auto Outer=Border(0.,0.,1),Lip=Border(.26,.42,2),Round=Border(.49,.56,4),
            Flat=Border(.95,.56,8),Foot=Border(1.17,.34,16),Seal=Border(1.43,.29,32),Pane=Border(1.67,0.,64);
        Connect(Outer,Lip,3);
        Connect(Lip,Round,3);
        Connect(Round,Flat,3);
        Connect(Flat,Foot,3);
        Connect(Foot,Seal,2);
        Connect(Seal,Pane,2);
        // Tall lantern rooms keep their flat outer panes. A short exposed
        // lens band gets the central convex belt and stepped upper and lower
        // prisms. These section dimensions are optical estimates.
        if (!Stepped)
        {
            Quad({Pane[0][0],Pane[1][0],Pane[1][1],Pane[0][1]},1);
            return;
        }
        const double Gap=Rise-4.14;
        const double Belt=std::min(7.2,.28*Gap);
        const Id Tiers=std::clamp(Id((Gap-Belt)/4.),4u,15u);
        const double Pitch=.5*(Gap-Belt)/Tiers;
        std::vector<std::pair<double,double>> Profile{{0.,.05}};
        for (Id I=0;I<Tiers;++I)
        {
            const double Depth=.44-.17*I/Tiers;
            Profile.emplace_back((I+.16)*Pitch,Depth);
            Profile.emplace_back((I+.48)*Pitch,Depth*.77);
            Profile.emplace_back((I+.86)*Pitch,.12);
            Profile.emplace_back((I+1)*Pitch,.05);
        }
        const Id Lower=Id(Profile.size());
        for (Id I=1;I<12;++I)
        {
            const double S=double(I)/12.;
            Profile.emplace_back(Tiers*Pitch+Belt*S,.05+1.84*S*(1.-S));
        }
        for (Id I=Lower;I>0;--I)
        {
            const auto Step=Profile[I-1];
            Profile.emplace_back(Gap-Step.first,Step.second);
        }
        Prisms+=2*Tiers;
        Edges Band;
        const double Left=2.55/Width;
        for (const auto& Step:Profile)
        {
            const double Y=(2.07+Step.first)/Rise;
            Band.push_back({Sample(Left,Y,Step.second),Sample(1.-Left,Y,Step.second)});
            if (Band.size()>1)
            {
                const auto& Last=Band[Band.size()-2];
                Quad({Last[0],Band.back()[0],Band.back()[1],Last[1]},1);
            }
        }
        Connect(Pane,Band,1);
    }

public:
    Id Prisms=0,Rooms=0,Panels=0,Originals=0;

    bool Form(const Source& Input,const Site& Expected)
    {
        *this=Lantern{};
        if (!Input.Vertices || Input.Vertices>512 || Input.Indices>2048) return false;
        // The GLB exporter sometimes splits vertices at a crease. Determine
        // component membership by position alone, independent of face order.
        std::map<Vec,std::vector<Id>> Adjacent;
        for (Id I=0;I<Input.Indices;++I)
        {
            const Point P=Input.At(Input.Index(I));
            if (P.Tags[0] || P.Tags[1] || P.UV[0] || P.UV[1]) return false;
            Adjacent[Position(P)].push_back(I-I%3);
        }
        std::vector<bool> Taken(Input.Indices/3);
        std::map<Id,Id> Kept;
        for (Id First=0;First<Input.Indices;First+=3)
        {
            if (Taken[First/3]) continue;
            std::vector<Id> Faces{First};
            Taken[First/3]=true;
            for (std::size_t K=0;K<Faces.size();++K) for (Id J=0;J<3;++J)
            {
                auto& Links=Adjacent[Position(Input.At(Input.Index(Faces[K]+J)))];
                for (const Id I:Links) if (!Taken[I/3])
                {
                    Faces.push_back(I);
                    Taken[I/3]=true;
                }
                Links.clear();
            }
            Drum Ring;
            if (!Ring.Read(Input,Faces))
            {
                for (const Id I:Faces)
                {
                    Id Tri[3];
                    for (Id K=0;K<3;++K)
                    {
                        const Id P=Input.Index(I+K);
                        auto Entry=Kept.emplace(P,0);
                        if (Entry.second) Entry.first->second=Place(Input.At(P));
                        Tri[K]=Entry.first->second;
                    }
                    Face(Tri[0],Tri[1],Tri[2]);
                    ++Originals;
                }
                continue;
            }
            if (++Rooms>Expected.Rooms) return false;
            const Id Sides=Id(Ring.Rows[0].size());
            for (Id J=1;J<Ring.Rows.size();++J) for (Id I=0;I<Sides;++I)
            {
                const Id Next=(I+1)%Sides;
                const auto& Lo=Ring.Rows[J-1];
                const auto& Hi=Ring.Rows[J];
                if (++Panels>Expected.Panels) return false;
                Fit({Lo[I],Hi[I],Hi[Next],Lo[Next]},Ring,I,Sides);
            }
        }
        return Rooms==Expected.Rooms && Panels==Expected.Panels;
    }
};
}
