#pragma once
#include "KoopGatePanels.h"
#include "KoopGraniteWear.h"
#include <map>
#include <set>

namespace KoopGate
{
// Resolve the closed dressed stones by adjacency in the source, independent
// of face order and material names. Keep the open inner shell untouched.
class DressedStone : public Panels
{
protected:
    struct Slab
    {
        Vec Low{},High{};
        Point Paint[6]{};
        double Seed=0.;
        bool Footing=false;

        bool Fit(const std::vector<Quad>& Faces,const std::set<Id>& Box)
        {
            if (Box.size()!=6) return false;
            Low=High=Position(Faces[*Box.begin()].P[0]);
            std::set<Vec> Corners;
            for (Id Index:Box) for (const Point& P:Faces[Index].P)
            {
                const Vec Pos=Position(P);
                Corners.insert(Pos);
                for (int K=0;K<3;++K)
                {
                    Low[K]=std::min(Low[K],Pos[K]);
                    High[K]=std::max(High[K],Pos[K]);
                }
            }
            if (Corners.size()!=8) return false;
            for (int K=0;K<3;++K)
                if (High[K]-Low[K]<7.9 || High[K]-Low[K]>336.1) return false;
            unsigned int Used=0;
            for (Id Index:Box)
            {
                const auto& Q=Faces[Index];
                const Vec N=Normal(Q.P[0]);
                int Axis=0;
                for (int K=1;K<3;++K) if (std::abs(N[K])>std::abs(N[Axis])) Axis=K;
                if (std::abs(N[Axis])<.999) return false;
                const int Side=N[Axis]>0.;
                const int Slot=2*Axis+Side;
                if (Used&(1u<<Slot)) return false;
                Used|=1u<<Slot;
                Paint[Slot]=Q.P[0];
                const Vec Corner=Side ? High : Low;
                unsigned int Mask=0;
                for (const Point& P:Q.P)
                {
                    const Vec Pos=Position(P);
                    if (std::abs(Pos[Axis]-Corner[Axis])>.006 || Dot(Normal(P),N)<.999) return false;
                    int Bit=0;
                    for (int K=0;K<3;++K)
                    {
                        if (std::abs(Pos[K]-High[K])<.006) Bit|=1<<K;
                        else if (std::abs(Pos[K]-Low[K])>.006) return false;
                        if (P.Colour[K]!=Faces[*Box.begin()].P[0].Colour[K]) return false;
                    }
                    if (Mask&(1u<<Bit)) return false;
                    Mask|=1u<<Bit;
                }
            }
            Seed=Dot(Low,{.114,.341,.127});
            Footing=Low[2]<47.;
            return Used==63;
        }
    };

    static bool Separate(const std::vector<Quad>& Faces,std::vector<unsigned char>& Taken,
                         std::vector<Slab>& Slabs)
    {
        std::map<Vec,std::vector<Id>> Joints;
        for (Id I=0;I<Faces.size();++I)
        {
            const auto& Q=Faces[I];
            if (Taken[Q.FaceAt/3]) continue;
            const Vec N=Normal(Q.P[0]);
            if (std::max({std::abs(N[0]),std::abs(N[1]),std::abs(N[2])})<.99999) continue;
            for (const Point& P:Q.P) Joints[Position(P)].push_back(I);
        }
        int Footings=0,Jambs=0,Crossings=0,Caps=0,Backing=0;
        std::set<Id> Seen;
        for (const auto& Joint:Joints)
        {
            if (Joint.second.size()!=3 || Seen.count(Joint.second.front())) continue;
            std::set<Id> Box(Joint.second.begin(),Joint.second.end());
            std::vector<Id> Pending(Joint.second);
            while (!Pending.empty())
            {
                const auto& Q=Faces[Pending.back()];
                Pending.pop_back();
                for (const Point& P:Q.P)
                {
                    const auto& Links=Joints.at(Position(P));
                    if (Links.size()!=3) return false;
                    for (Id ID:Links)
                    {
                        if (Box.insert(ID).second) Pending.push_back(ID);
                        if (Box.size()>6) return false;
                    }
                }
            }
            Slab Cut;
            if (!Cut.Fit(Faces,Box)) return false;
            for (Id I:Box) if (!Seen.insert(I).second) return false;
            const Vec S=Delta(Cut.High,Cut.Low);
            if (Cut.Footing && Cut.High[2]<47.01 && S[0]>170. && S[1]>128.) ++Footings;
            else if (S[2]>89. && S[2]<90. && S[0]<8.1 && S[1]>129.) {++Backing; continue;}
            else if (S[2]>89. && S[2]<90. && S[0]>51. && S[1]<15.) ++Jambs;
            else if (S[2]>26. && S[2]<28. && std::max(S[0],S[1])>293.) ++Crossings;
            else if (Cut.Low[2]>851.9 && S[2]>32. && S[2]<33.) ++Caps;
            else return false;
            for (Id I:Box)
            {
                const Id At=Faces[I].FaceAt/3;
                Taken[At]=Taken[At+1]=1;
            }
            Slabs.push_back(Cut);
        }
        return Footings==20 && Jambs==2 && Crossings==8 && Caps==4 && Backing==1;
    }

    // The same points on all twelve edges irrespective of which surface
    // is being cut. Concentrate subdivisions within 38 mm of the arris.
    static std::vector<double> Divide(double A,double B,double Step,bool Street)
    {
        constexpr double Stop=3.8;
        const int Middle=int(std::ceil((B-A-2.*Stop)/Step));
        std::vector<double> Values{A};
        if (Street) Values.push_back(A+1.59);
        else for (double D:{.59,1.34,2.38}) Values.push_back(A+D);
        for (int I=0;I<=Middle;++I) Values.push_back(Blend(A+Stop,B-Stop,double(I)/Middle));
        if (Street) Values.push_back(B-1.59);
        else for (double D:{2.38,1.34,.59}) Values.push_back(B-D);
        Values.push_back(B);
        return Values;
    }

    static Vec Round(const Slab& Block,Vec P,Vec& N,bool Street)
    {
        const double Phase=Block.Seed;
        const double Streak=std::sin(Dot(P,{.132,-.071,.108})+Phase);
        const double Chip=std::sin(Dot(P,{.244,.158,-.182})-Phase)*
            std::cos(Dot(P,{.22,-.195,.286})+.6*Phase);
        const double Edge=2.17+.39*Streak+.14*Chip+.41*Ease(.21,.98,Chip);
        Vec Core=P;
        for (int K=0;K<3;++K)
            Core[K]=std::clamp(P[K],Block.Low[K]+Edge,Block.High[K]-Edge);
        N=Unit(Delta(P,Core));
        const double Tooth=Street ? 0. : std::sin(Dot(P,{.452,.399,-.551})+.8*Phase)*
            std::cos(Dot(P,{-.81,.48,.32}));
        const double Scar=(.11+.078*Streak+.025*Chip+.023*Tooth)*
            (.22+.78*Ease(.69,.98,std::max({std::abs(N[0]),std::abs(N[1]),std::abs(N[2])})));
        const double Bed=Ease(.72,.996,std::abs(N[2]));
        const double Flat=Block.Footing || Block.Low[2]>851.9 ? Bed : 0.;
        return Add(Core,N,Edge-std::max(0.,Scar)*(1.-Flat));
    }

    bool Dress(const Slab& Block,bool Street)
    {
        const double Pitch=Street ? 19. : (Block.Footing ? 6.2 : 4.15);
        std::vector<double> Cuts[3];
        for (int K=0;K<3;++K) Cuts[K]=Divide(Block.Low[K],Block.High[K],Pitch,Street);
        for (int Slot=0;Slot<6;++Slot)
        {
            const int Axis=Slot/2,U=Axis==0 ? 1 : 0,V=Axis==2 ? 1 : 2;
            const bool Positive=Slot%2==1;
            const bool Forward=Positive!=(Axis==1);
            const Id W=Id(Cuts[U].size()),H=Id(Cuts[V].size()),Base=Vertices;
            if (Base+W*H>1200000) return false;
            const double X=81.+47.*std::sin(Block.Seed),Y=61.+37.*std::cos(Block.Seed*1.59);
            std::vector<Vec> Positions,Normals;
            Positions.reserve(W*H);
            Normals.reserve(W*H);
            for (Id J=0;J<H;++J) for (Id I=0;I<W;++I)
            {
                Vec P=Positive ? Block.High : Block.Low,N{};
                P[U]=Cuts[U][I];
                P[V]=Cuts[V][J];
                Positions.push_back(Round(Block,P,N,Street));
                Normals.push_back(N);
            }
            for (Id J=0;J<H;++J) for (Id I=0;I<W;++I)
            {
                const Id AtPointIndex=J*W+I;
                Vec P=Positions[AtPointIndex],N=Normals[AtPointIndex];
                // At the shared edge use the same analytic normal on both
                // charts. The broad face keeps its surveyed depressions.
                if (I>0 && I+1<W && J>0 && J+1<H)
                {
                    const Vec A=Delta(Positions[AtPointIndex+1],Positions[AtPointIndex-1]);
                    const Vec B=Delta(Positions[AtPointIndex+W],Positions[AtPointIndex-W]);
                    const Vec TangentNormal=Unit(Forward ? Cross(A,B) : Cross(B,A));
                    if (Dot(N,TangentNormal)<.72) return false;
                    N=Unit(Mix(N,TangentNormal,Ease(.81,.99,std::abs(N[Axis]))));
                }
                const double Ucm=Cuts[U][I]-Block.Low[U],Vcm=Cuts[V][J]-Block.Low[V];
                Point Sample=AtPoint(Block.Paint[Slot],P,X+Ucm,Y+Vcm,0.,0.);
                const double Mottle=std::sin(Dot(P,{-.066,.122,.028})+Block.Seed)*
                    std::cos(Dot(P,{.174,-.049,.108})-Block.Seed);
                const double Tint=(1.+.119*Mottle)*(.91+.09*Ease(.77,.99,std::abs(N[Axis])));
                for (int K=0;K<3;++K)
                {
                    Sample.N[K]=float(N[K]);
                    Sample.Colour[K]=float(Sample.Colour[K]*Tint);
                }
                KoopGraniteWear::Stain(Sample,Block.Seed);
                Place(Sample);
                if (I==0 || J==0) continue;
                const Id D=Base+AtPointIndex,A=D-W-1,B=D-W,C=D-1;
                if (Forward) {Face(A,C,B); Face(B,C,D);}
                else {Face(A,B,C); Face(B,D,C);}
            }
        }
        return true;
    }
};
}
