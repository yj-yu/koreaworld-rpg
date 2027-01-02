#pragma once
#include "KoopGateRelief.h"
#include <map>
#include <utility>

// Follow the office chart in scripts/blender/sky_63.py. The day paint
// and office lights occupy separate parts of one atlas. In particular
// the night chart on the opposite bank can run backwards.
namespace KoopYeouido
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
using Quad=std::array<Point,4>;

inline Point Mix(const Point& A,const Point& B,double T)
{
    if (T==0.) return A;
    if (T==1.) return B;
    Point P{};
    const auto F=[T](double X,double Y){return float(X+(Y-X)*T);};
    for (int J=0;J<3;++J)
    {
        P.P[J]=F(A.P[J],B.P[J]);
        P.N[J]=F(A.N[J],B.N[J]);
    }
    for (int J=0;J<2;++J)
    {
        P.UV[J]=F(A.UV[J],B.UV[J]);
        P.Tags[J]=F(A.Tags[J],B.Tags[J]);
    }
    for (int J=0;J<4;++J) P.Colour[J]=F(A.Colour[J],B.Colour[J]);
    return P;
}

struct Strip
{
    Id Index[4]{};
    int First=0,Last=0,Columns=0,Mask=0;
    bool Attach(const Id* Corner,const int* Slot,int Low,int High,int Across)
    {
        if (Mask==15 || (Mask && (First!=Low || Last!=High || Columns!=Across))) return false;
        First=Low;Last=High;Columns=Across;
        for (int I=0;I<3;++I)
        {
            const int K=Slot[I];
            if ((Mask&(1<<K)) && Index[K]!=Corner[I]) return false;
            Index[K]=Corner[I];
            Mask|=1<<K;
        }
        return true;
    }
    bool Orient(const Source& Mesh)
    {
        if (Mask!=15) return false;
        const auto A=Mesh.At(Index[0]),B=Mesh.At(Index[1]),C=Mesh.At(Index[2]),D=Mesh.At(Index[3]);
        if (A.P[2]!=B.P[2] || C.P[2]!=D.P[2] ||
            std::abs(A.P[2]-(800.+200.*First))>.5 || std::abs(C.P[2]-(800.+200.*Last))>.5) return false;
        const double Lower=Length(Delta(Position(B),Position(A)))/Columns;
        const double Upper=Length(Delta(Position(D),Position(C)))/Columns;
        if (std::min(Lower,Upper)<90. || std::max(Lower,Upper)>146.) return false;
        const double Across=12.*Columns;
        if (std::abs(std::abs(1024.*(B.Tags[0]-A.Tags[0]))-Across)>.01 ||
            A.Tags[0]!=C.Tags[0] || B.Tags[0]!=D.Tags[0]) return false;
        // One pair of end walls carries an inverted day chart as well.
        if (Dot(Cross(Delta(Position(C),Position(A)),Delta(Position(B),Position(A))),Normal(A))<0.)
        {
            std::swap(Index[0],Index[1]);
            std::swap(Index[2],Index[3]);
        }
        return true;
    }
    Quad Slice(const Source& Mesh,int Column,int From,int To) const
    {
        const auto Sample=[&](int X,int J)
        {
            const double U=double(X)/Columns,V=double(J-First)/(Last-First);
            return Mix(Mix(Mesh.At(Index[0]),Mesh.At(Index[1]),U),
                       Mix(Mesh.At(Index[2]),Mesh.At(Index[3]),U),V);
        };
        return {Sample(Column,From),Sample(Column+1,From),Sample(Column+1,To),Sample(Column,To)};
    }
};

struct Chart
{
    std::map<std::pair<Id,Id>,Strip> Panels;
    std::vector<Id> Kept;
    bool Protected[56]{};

    static bool Paint(const KoopTexture::View& Ink)
    {
        if (!Ink.Pixels || Ink.Width!=1024 || Ink.Height!=1024 || Ink.Mode || Ink.WrapS || Ink.WrapT) return false;
        for (int Y=4;Y<60;++Y)
        for (int X=0;X<36;++X)
        {
            const auto* Row=Ink.Pixels+4*((14*Y+8)*1024+12*X);
            // Check the painted vertical joint against its own pane.
            const int Edge=Row[2],Inside=Row[4*6+2];
            if (Inside<100 || Edge*2<Inside || Edge*5>Inside*4) return false;
        }
        return true;
    }
    bool Read(const Source& Mesh)
    {
        if (!Mesh.Vertices || Mesh.Vertices>12000 || Mesh.Indices<1584 ||
            Mesh.Indices>36000 || Mesh.Indices%3) return false;
        for (Id J=0;J<Mesh.Indices;J+=3)
        {
            Id Indices[3];
            double X[3],Y[3];
            for (int I=0;I<3;++I)
            {
                const Id K=Indices[I]=Mesh.Index(J+I);
                if (K>=Mesh.Vertices) return false;
                const auto P=Mesh.At(K);
                if (P.Colour[3]!=1.f) return false;
                X[I]=1024.*P.UV[0];Y[I]=1024.*P.UV[1];
            }
            const double L=std::min({X[0],X[1],X[2]}),R=std::max({X[0],X[1],X[2]});
            const double Low=std::max({Y[0],Y[1],Y[2]}),High=std::min({Y[0],Y[1],Y[2]});
            // Preserve the skylounge slot, recessed end spines and annex.
            if (L>=432. || R-L<90. || High<56.)
            {
                Kept.insert(Kept.end(),Indices,Indices+3);
                continue;
            }
            if (!(L>=0. && R<=432. && Low<=840. && Low>High &&
                (R-L==108. || R-L==96.) && std::fmod(L,12.)==0. &&
                std::fmod(Low,7.)==0. && std::fmod(High,7.)==0.)) return false;
            int Slots[3];
            for (int I=0;I<3;++I)
            {
                const auto P=Mesh.At(Indices[I]);
                const double G=1024.*P.Tags[0];
                if ((X[I]!=L && X[I]!=R) || (Y[I]!=Low && Y[I]!=High) ||
                    (G!=432.+X[I] && G!=864.-X[I]) || P.Tags[1]!=P.UV[1]) return false;
                Slots[I]=int(X[I]==R)+2*int(Y[I]==High);
            }
            if (Slots[0]==Slots[1] || Slots[1]==Slots[2] || Slots[2]==Slots[0]) return false;
            const auto A=Mesh.At(Indices[0]),B=Mesh.At(Indices[1]),C=Mesh.At(Indices[2]);
            const Vec N=Unit(Cross(Delta(Position(C),Position(A)),Delta(Position(B),Position(A))));
            if (std::min({Dot(N,Normal(A)),Dot(N,Normal(B)),Dot(N,Normal(C))})<.86) return false;
            // Locate a pair by its shared diagonal, independent of file order.
            int D=0;
            while (D<3 && (Slots[D]^Slots[(D+1)%3])!=3) ++D;
            if (D==3) return false;
            auto& Pair=Panels[std::minmax(Indices[D],Indices[(D+1)%3])];
            const bool Second=Pair.Mask!=0;
            if (!Pair.Attach(Indices,Slots,int((840.-Low)/7.),int((840.-High)/7.),int((R-L)/12.)) ||
                (Second && Pair.Mask!=15)) return false;
        }
        int Wide[112]{},Ends[112]{};
        for (auto& Pair:Panels)
        {
            auto& S=Pair.second;
            if (!S.Orient(Mesh)) return false;
            for (int J=S.First;J<S.Last;++J) ++(S.Columns==9 ? Wide[J] : Ends[J]);
        }
        // Each of the six grille bands removes both leaves from both
        // ends. Avoid extending a new rail through a mechanical floor.
        int Bands=0;
        Protected[0]=Protected[1]=true;
        for (int J=0;J<112;++J)
        {
            if (Wide[J]!=8 || (Ends[J]!=4 && Ends[J])) return false;
            if (!Ends[J]) {Protected[J/2]=true;++Bands;}
        }
        return Bands==6 && !Kept.empty();
    }
};

enum class Finish { Rubber, Bronze, Glass, Original };
class Curtain : public KoopGate::Surface
{
    void FacePlate(Point A,Point B,Point C,Point D,Finish SurfaceType)
    {
        const auto N=Unit(Cross(Delta(Position(D),Position(B)),Delta(Position(C),Position(A))));
        auto Vertex=[&](Point V)
        {
            // The source is opaque with constant alpha. Keep all RGB
            // gradients and both UV charts, including on the returns.
            V.Colour[3]=float(int(SurfaceType))/3.f;
            if (SurfaceType==Finish::Bronze || SurfaceType==Finish::Rubber)
                for (int K=0;K<3;++K) V.N[K]=float(N[K]);
            return Place(V);
        };
        const Id I=Vertex(A),J=Vertex(B),K=Vertex(C),L=Vertex(D);
        Face(I,J,K);
        Face(I,K,L);
    }
    void Band(const Quad& A,const Quad& B,Finish Material)
    {
        for (int I=0;I<4;++I)
        {
            const int J=(I+1)%4;
            FacePlate(A[I],A[J],B[J],B[I],Material);
        }
    }
    void Bay(const Quad& Border,bool Compact)
    {
        const auto H=Delta(Position(Border[1]),Position(Border[0]));
        const auto V=Delta(Position(Border[3]),Position(Border[0]));
        const auto Out=Unit(Cross(V,H));
        const double W0=Length(H),W1=Length(Delta(Position(Border[2]),Position(Border[3])));
        const double Height=Length(V);
        const auto Sample=[&](double U,double T,double Depth)
        {
            auto P=Mix(Mix(Border[0],Border[1],U),Mix(Border[3],Border[2],U),T);
            auto Q=Add(Position(P),Out,Depth);
            const auto N=Unit(Normal(P));
            for (int K=0;K<3;++K)
            {
                P.P[K]=float(Q[K]);
                P.N[K]=float(N[K]);
            }
            return P;
        };
        // Measurements in cm are estimates. The two broad faces flare
        // at the foot, so measure width at each end of each return.
        const auto Ring=[&](double X,double Bottom,double Top,double Depth)
        {
            const double L=Bottom/Height,R=1.-Top/Height;
            const double A=X/(W0+(W1-W0)*L),B=X/(W0+(W1-W0)*R);
            return Quad{Sample(A,L,Depth),Sample(1.-A,L,Depth),
                        Sample(1.-B,R,Depth),Sample(B,R,Depth)};
        };
        const auto Seat=Ring(3.9,7.8,3.1,-3.35);
        const auto Lite=Ring(5.1,9.1,4.3,-3.95);
        if (Compact)
        {
            const auto Rim=Ring(3.25,6.9,2.45,.38);
            Band(Border,Rim,Finish::Bronze);
            Band(Rim,Lite,Finish::Rubber);
            FacePlate(Lite[0],Lite[1],Lite[2],Lite[3],Finish::Glass);
            return;
        }
        const auto Roll=Ring(.82,1.42,.65,.68);
        const auto Nose=Ring(2.72,6.1,2.08,.68);
        const auto Bevel=Ring(3.23,6.82,2.52,.23);
        const auto Reveal=Ring(3.55,7.34,2.83,-3.08);
        const auto Lip=Ring(4.39,8.3,3.58,-3.04);
        Band(Border,Roll,Finish::Bronze);
        Band(Roll,Nose,Finish::Bronze);
        Band(Nose,Bevel,Finish::Bronze);
        Band(Bevel,Reveal,Finish::Bronze);
        Band(Reveal,Seat,Finish::Bronze);
        Band(Seat,Lip,Finish::Rubber);
        Band(Lip,Lite,Finish::Rubber);

        // A shallow bow changes the reflected skyline across an
        // insulated pane. Preserve the source's upward tint normals
        // and pin the perimeter to the exact four gasket edges.
        const Vec U=Unit(H),T=Unit(V);
        const double Sag=.11+.08*Border[0].Colour[1];
        const auto SampleGlass=[&](double X,double Y)
        {
            auto P=Mix(Mix(Lite[0],Lite[1],X),Mix(Lite[3],Lite[2],X),Y);
            const double A=4.*X*(1.-X),B=4.*Y*(1.-Y);
            const Vec Pos=Add(Position(P),Out,-Sag*A*B);
            const Vec Norm=Unit(Add(Add(Normal(P),U,4.*Sag*(1.-2.*X)*B/W0),T,4.*Sag*(1.-2.*Y)*A/Height));
            for (int K=0;K<3;++K)
            {
                P.P[K]=float(Pos[K]);
                P.N[K]=float(Norm[K]);
            }
            return P;
        };
        Quad Prior=Lite;
        for (const double X:{.085,.225,.39})
        {
            const Quad Inside={SampleGlass(X,X),SampleGlass(1.-X,X),
                               SampleGlass(1.-X,1.-X),SampleGlass(X,1.-X)};
            Band(Prior,Inside,Finish::Glass);
            Prior=Inside;
        }
        FacePlate(Prior[0],Prior[1],Prior[2],Prior[3],Finish::Glass);
    }
public:
    Id Unchanged=0,Panes=0,Flat=0;
    bool Form(const Source& Mesh,const KoopTexture::View& Ink,bool Compact=false)
    {
        *this=Curtain{};
        Chart Plan;
        if (!Chart::Paint(Ink) || !Plan.Read(Mesh)) return false;
        std::vector<Id> Map(Mesh.Vertices,Mesh.Vertices);
        for (Id I=0;I<Plan.Kept.size();I+=3)
        {
            Id Local[3];
            for (int K=0;K<3;++K)
            {
                const Id J=Plan.Kept[I+K];
                if (Map[J]==Mesh.Vertices) Map[J]=Place(Mesh.At(J));
                Local[K]=Map[J];
            }
            Face(Local[0],Local[1],Local[2]);
            ++Unchanged;
        }
        for (const auto& Pair:Plan.Panels)
        {
            const Strip& S=Pair.second;
            for (int J=S.First;J<S.Last;)
            {
                const int To=std::min(S.Last,J+2-J%2);
                for (int I=0;I<S.Columns;++I)
                {
                    const Quad Q=S.Slice(Mesh,I,J,To);
                    if (Plan.Protected[J/2])
                    {
                        FacePlate(Q[0],Q[1],Q[2],Q[3],Finish::Original);
                        ++Flat;
                    }
                    else
                    {
                        if (To-J!=2 || Panes>=5500) return false;
                        Bay(Q,Compact);
                        ++Panes;
                    }
                }
                J=To;
            }
        }
        return Panes==4992 && Vertices<900000 && Indices<(Compact ? 300000u : 1350000u);
    }
};
}
