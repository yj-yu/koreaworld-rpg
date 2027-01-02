#pragma once
#include "KoopGateRelief.h"

// Physical dimensions come from the web builder's finished blocks, in cm.
// The optional ranges in the unused channel identify runs, not placements.
namespace KoopGarden
{
using KoopGate::Id;
using KoopGate::Point;
using KoopGate::Vec;
using KoopGate::Position;
using KoopGate::Add;
using KoopGate::Delta;
using KoopGate::Dot;
using KoopGate::Cross;
using KoopGate::Unit;
using KoopGate::Length;
using Source=KoopGeometry::View;

class Masonry : public KoopGate::Surface
{
    static constexpr double Pi=3.141592653589793;
    enum class Kind : unsigned { Stone, Rail, Coping, Deck, Wood, Soil };
    enum class Ends { Open, Closed, Under };

    struct Block
    {
        Point Top{};
        Vec Corners[4]{};
        double LengthCm=0.,WidthCm=0.,DepthCm=0.;

        // The top, both sides and optional end or underside faces must
        // still describe one solid. Unknown recipes keep the original mesh.
        bool Read(const Source& S,Id First,Ends Mode)
        {
            if (First>=S.Vertices || S.Vertices-First<(Mode==Ends::Open ? 12u : Mode==Ends::Closed ? 20u : 16u))
                return false;
            Top=S.At(First);
            if (Top.N[2]<.94f) return false;
            for (Id I=0;I<4;++I) Corners[I]=Position(S.At(First+I));
            Vec A=Delta(Corners[1],Corners[0]),B=Delta(Corners[3],Corners[0]);
            DepthCm=Corners[0][2]-S.At(First+4).P[2];
            if (std::abs(B[2])>.02 || std::abs(A[2])>22. ||
                Length(Delta(Add(Corners[1],B),Corners[2]))>.04) return false;
            A[2]=B[2]=0.;
            LengthCm=Length(A);
            WidthCm=Length(B);
            if (LengthCm<6. || LengthCm>800. || WidthCm<6. || WidthCm>220. ||
                DepthCm<4. || DepthCm>160. || Cross(A,B)[2]>-.999*LengthCm*WidthCm) return false;

            // Corners 4..7 lie directly below the first four.
            auto Quad=[&](Id Offset,Id A0,Id A1,Id A2,Id A3)
            {
                const Id Cycle[]={A0,A1,A2,A3};
                for (Id I=0;I<4;++I)
                {
                    const Id K=Cycle[I];
                    Vec P=Corners[K%4];
                    if (K>=4) P[2]-=DepthCm;
                    if (Length(Delta(P,Position(S.At(First+Offset+I))))>.04) return false;
                }
                return true;
            };
            if (!Quad(4,4,5,1,0) || !Quad(8,6,7,3,2)) return false;
            if (Mode==Ends::Under) return Quad(12,7,6,5,4);
            if (Mode==Ends::Closed) return Quad(12,7,4,0,3) && Quad(16,5,6,2,1);
            return true;
        }

        // Beam ends overlap inside the posts. Stop each half-way into
        // the post so adjacent spans do not share hidden coplanar caps.
        bool SetBack(double Cm)
        {
            if (Cm<=0. || LengthCm<4.*Cm) return false;
            const double T=Cm/LengthCm;
            const Vec Near=Delta(Corners[1],Corners[0]),Far=Delta(Corners[2],Corners[3]);
            Corners[0]=Add(Corners[0],Near,T);
            Corners[1]=Add(Corners[1],Near,-T);
            Corners[2]=Add(Corners[2],Far,-T);
            Corners[3]=Add(Corners[3],Far,T);
            LengthCm-=2.*Cm;
            return true;
        }

        // Retain the measured pitch even on a short, sloping bridge slab.
        Vec At(double U,double V,double H) const
        {
            Vec A=Add(Corners[0],Delta(Corners[1],Corners[0]),U);
            const Vec B=Add(Corners[3],Delta(Corners[2],Corners[3]),U);
            A=Add(A,Delta(B,A),V);
            A[2]+=H-DepthCm;
            return A;
        }
    };

    using Rim=std::vector<Vec>;
    std::vector<Vec> Posts;
    bool Street=false;
    bool Valid=true;

    // Project the existing joint-free spot in UV0 across each facet.
    // The finish supplies its own physical scale in UV1.
    void Polygon(const Block& B,Vec A,Vec C,Vec D,const Vec* Fourth=nullptr)
    {
        const Vec Crossed=Cross(Delta(D,A),Delta(C,A));
        const double Area=Length(Crossed);
        if (!(Area>.001)) { Valid=false; return; }
        const Vec N=Unit(Crossed);
        Vec U=Delta(B.Corners[1],B.Corners[0]);
        const double Rise=U[2];
        U[2]=0.;
        U=Unit(U);
        const Vec L=Unit(Delta(B.Corners[3],B.Corners[0]));
        const bool Top=std::abs(N[2])>=std::max(std::abs(Dot(N,U)),std::abs(Dot(N,L)));
        const bool Side=std::abs(Dot(N,U))<std::abs(Dot(N,L));
        auto Vertex=[&](Vec P)
        {
            Point V=B.Top;
            const Vec Local=Delta(P,B.Corners[0]);
            const double X=Dot(Local,U)/B.LengthCm,Y=Dot(Local,L)/B.WidthCm;
            // Remove the rise before projecting the sides. The wider lip
            // overhangs the shaft, so leave a margin instead of clamping it.
            const double Z=(Local[2]-Rise*X)/B.DepthCm;
            V.UV[0]+=float(.01+.011*((Top || Side ? X : Y)-.5));
            V.UV[1]-=float(.01+.011*(Top ? Y-.5 : -Z-.5));
            for (int K=0;K<3;++K)
            {
                V.P[K]=float(P[K]);
                V.N[K]=float(N[K]);
                V.Colour[K]*=float(.965+.035*N[2]-.124*std::max(0.,-N[2]));
            }
            return Place(V);
        };
        const Id I=Vertex(A),J=Vertex(C),K=Vertex(D);
        Face(I,J,K);
        if (Fourth)
        {
            if (!(Dot(Cross(Delta(*Fourth,A),Delta(D,A)),N)>.001)) { Valid=false; return; }
            Face(I,K,Vertex(*Fourth));
        }
    }

    void Seal(const Block& B,const Rim& Edge,bool Top)
    {
        Vec Centre{};
        const Id N=Id(Edge.size());
        for (Vec P:Edge) Centre=Add(Centre,P,1./N);
        for (Id I=0;I<N;++I)
        {
            const Id J=(I+1)%N;
            Polygon(B,Centre,Edge[Top ? I : J],Edge[Top ? J : I]);
        }
    }

    void Join(const Block& B,const Rim& Lower,const Rim& Upper)
    {
        if (Lower.size()!=Upper.size()) { Valid=false; return; }
        for (Id I=0;I<Lower.size();++I)
        {
            const Id J=(I+1)%Id(Lower.size());
            Polygon(B,Lower[I],Lower[J],Upper[J],&Upper[I]);
        }
    }

    // A convex rounded rectangle, in the frame of a measured stone.
    static Rim Border(const Block& B,double Height,double Inset,double Radius,int Steps)
    {
        Rim R;
        const double X=(Inset+Radius)/B.LengthCm,Y=(Inset+Radius)/B.WidthCm;
        for (int C=0;C<4;++C)
            for (int I=0;I<=Steps;++I)
            {
                const double Angle=.5*Pi*(C+2.+double(I)/Steps);
                const double U=(C==0 || C==3 ? X : 1.-X)+Radius*std::cos(Angle)/B.LengthCm;
                const double V=(C<2 ? Y : 1.-Y)+Radius*std::sin(Angle)/B.WidthCm;
                R.push_back(B.At(U,V,Height));
            }
        return R;
    }

    // Close the previously open ends and underside of each coping.
    // The original edges delimit the widest part of the eased lip.
    void Dress(const Block& B,double Radius)
    {
        const double R=std::min(Radius,.14*std::min({B.WidthCm,B.LengthCm,B.DepthCm}));
        const int Steps=Street ? 1 : 3;
        Rim Prior;
        for (int Side=0;Side<2;++Side)
            for (int I=0;I<=Steps;++I)
            {
                const double Angle=.5*Pi*(Side ? double(I)/Steps : 1.-double(I)/Steps);
                const double Y=R*(1.-std::sin(Angle)),X=R*(1.-std::cos(Angle));
                Rim Next=Border(B,Side ? B.DepthCm-Y : Y,X,1.36*R-X,Steps);
                if (Prior.empty()) Seal(B,Next,false);
                else Join(B,Prior,Next);
                Prior.swap(Next);
            }
        Seal(B,Prior,true);
        ++Blocks;
    }

    // The cap, shaft and head meet along one rim. No two coplanar
    // closure polygons survive inside the joint between the three blocks.
    bool Post(const Source& S,Id First)
    {
        Block Foot,Cap,Head;
        if (!Foot.Read(S,First,Ends::Closed) || !Cap.Read(S,First+20,Ends::Closed) ||
            !Head.Read(S,First+40,Ends::Closed)) return false;
        const Vec Pin=Foot.At(.5,.5,Foot.DepthCm);
        if (Length(Delta(Pin,Cap.At(.5,.5,0.)))>.05 ||
            Length(Delta(Cap.At(.5,.5,Cap.DepthCm),Head.At(.5,.5,0.)))>.05 ||
            std::abs(Foot.LengthCm-Foot.WidthCm)>.05 || std::abs(Cap.LengthCm-Cap.WidthCm)>.05 ||
            std::abs(Head.LengthCm-Head.WidthCm)>.05 || Foot.WidthCm+4.>Cap.WidthCm ||
            Head.WidthCm>Foot.WidthCm || Head.DepthCm<.61*Head.WidthCm || Cap.DepthCm<5.) return false;
        // Two runs can share their last and first post at a right angle.
        // Compare in centimetres, keeping both genuine bridge openings.
        for (Vec P:Posts)
            if (Length(Delta(Pin,P))<.05) { ++Shared; return true; }
        if (Posts.size()>=512) return false;
        Posts.push_back(Pin);

        const int Steps=Street ? 1 : 7;
        Rim Prior=Border(Foot,0.,0.,1.4,Steps);
        Seal(Foot,Prior,false);
        auto Lift=[&](const Block& B,Rim R)
        {
            Join(B,Prior,R);
            Prior.swap(R);
        };
        Lift(Foot,Border(Foot,Foot.DepthCm,0.,1.4,Steps));
        Lift(Cap,Border(Cap,0.,1.2,1.3,Steps));
        Lift(Cap,Border(Cap,1.25,0.,2.1,Steps));
        Lift(Cap,Border(Cap,Cap.DepthCm-1.25,0.,2.1,Steps));
        Lift(Cap,Border(Cap,Cap.DepthCm,1.2,1.3,Steps));
        // The web's upper block bounds the curved finial. Leave a short
        // shoulder above the seat and roll the top into a shallow dome.
        const int Count=4*(Steps+1);
        auto Circle=[&](double H,double Scale)
        {
            Rim R;
            for (int I=0;I<Count;++I)
            {
                const double Angle=Pi+2.*Pi*(I+.5)/Count;
                R.push_back(Head.At(.5+.5*Scale*std::cos(Angle),.5+.5*Scale*std::sin(Angle),H));
            }
            Lift(Head,R);
        };
        Circle(0.,.95);
        if (!Street)
        {
            Circle(1.1,1.);
            Circle(2.35,.98);
            Circle(3.18,.84);
        }
        const double H=Head.DepthCm;
        Circle(.2*H,.82);
        Circle(.38*H,.92);
        Circle(.55*H,1.);
        const int Cuts=Street ? 3 : 11;
        for (int I=1;I<Cuts;++I)
        {
            const double T=I*.5*Pi/Cuts;
            Circle(H*(.55+.45*std::sin(T)),std::cos(T));
        }
        const Vec Peak=Head.At(.5,.5,H);
        for (int I=0;I<Count;++I) Polygon(Head,Peak,Prior[I],Prior[(I+1)%Count]);
        ++Pillars;
        return Valid;
    }

    // The handrail is an octagon inscribed in the existing slim beam.
    // A separate cross section at either end keeps the measured rise.
    void Rail(const Block& B)
    {
        Rim First,Last;
        for (int I=0;I<8;++I)
        {
            const double Angle=Pi*(I+.5)/4.;
            const double V=.5+.5*std::cos(Angle)/std::cos(Pi/8.);
            const double H=.5+.5*std::sin(Angle)/std::cos(Pi/8.);
            First.push_back(B.At(0.,V,H*B.DepthCm));
            Last.push_back(B.At(1.,V,H*B.DepthCm));
        }
        Seal(B,First,false);
        Join(B,First,Last);
        Seal(B,Last,true);
        ++Rails;
    }

    bool Run(const Source& S,Id Start,Id Count,Kind Role)
    {
        if (Role==Kind::Rail)
        {
            // One terminal post. Each span starts with the same three
            // blocks, a support, the handrail and the lower beam.
            if (Count<168 || (Count-60)%108) return false;
            for (Id K=Start;K<Start+Count;K+=108)
            {
                if (!Post(S,K)) return false;
                if (K+60==Start+Count) break;
                Block Support,Beam,Base;
                if (!Support.Read(S,K+60,Ends::Closed) || !Beam.Read(S,K+80,Ends::Under) ||
                    !Base.Read(S,K+96,Ends::Open) || std::abs(Beam.DepthCm-Beam.WidthCm)>.05 ||
                    Length(Delta(Support.At(.5,.5,Support.DepthCm),Beam.At(.5,.5,0.)))>.05) return false;
                const double Depth=Length(Delta(Position(S.At(K+1)),Position(S.At(K))))*.25;
                if (!Beam.SetBack(Depth) || !Base.SetBack(Depth)) return false;
                Dress(Support,.75);
                Rail(Beam);
                Dress(Base,.91);
            }
        }
        else
        {
            const bool Slabs=Role==Kind::Deck;
            const Id Stride=Slabs ? 16 : 12;
            if (Count%Stride) return false;
            for (Id K=Start;K<Start+Count;K+=Stride)
            {
                Block B;
                if (!B.Read(S,K,Slabs ? Ends::Under : Ends::Open)) return false;
                Dress(B,Slabs ? .88 : 1.23);
                if (Slabs) ++Decks;
                else ++Copings;
            }
        }
        return Valid;
    }

public:
    Id Pillars=0,Shared=0,Rails=0,Copings=0,Decks=0,Blocks=0,OriginalFaces=0;

    // Only replace a complete tagged run with the known topology. Copy
    // other triangles verbatim, including the wood bridge, soil and piers.
    bool Form(const Source& S,bool Conventional)
    {
        if (Vertices || !S.Vertices || S.Vertices>160000 || !S.Indices || S.Indices>360000) return false;
        Street=Conventional;
        std::vector<Id> Map(S.Vertices,~Id(0));
        for (Id I=0;I<S.Indices;)
        {
            const Id First=S.Index(I);
            const Point V=S.At(First);
            if (V.Tags[0]<0.f || V.Tags[0]>5.f || std::floor(V.Tags[0])!=V.Tags[0]) return false;
            const Kind Role=Kind(unsigned(V.Tags[0]));
            if (Role==Kind::Stone || Role==Kind::Wood || Role==Kind::Soil)
            {
                Id Corner[3];
                for (Id J=0;J<3;++J)
                {
                    const Id K=S.Index(I+J);
                    if (S.At(K).Tags[0]!=V.Tags[0]) return false;
                    if (Map[K]==~Id(0)) Map[K]=Place(S.At(K));
                    Corner[J]=Map[K];
                }
                Face(Corner[0],Corner[1],Corner[2]);
                ++OriginalFaces;
                I+=3;
                continue;
            }
            Id Count=0;
            for (;First+Count<S.Vertices;++Count)
            {
                const Point P=S.At(First+Count);
                if (P.Tags[0]!=V.Tags[0] || P.Tags[1]!=float(Count+1)) break;
            }
            if (!Count || Count%4 || Count/4*6>S.Indices-I) return false;
            constexpr Id Order[]={0,1,2,0,2,3};
            for (Id K=First;K<First+Count;K+=4)
                for (Id Q:Order)
                    if (S.Index(I++)!=K+Q) return false;
            if (!Run(S,First,Count,Role) || Indices>3600000) return false;
        }
        return Valid && Indices>0;
    }
};
}
