#pragma once
#include "KoopGateRelief.h"
#include <map>
#include <utility>

// station_jamsil.py folds the curtain at floor 60. Recover the taper,
// split normals, both wings and the floor chart from the shipped KWM1.
// Nothing in this file places a building or supplies a light schedule.
namespace KoopJamsil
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

inline Point Interpolate(const Point& A,const Point& B,double T)
{
    if (T==0.) return A;
    if (T==1.) return B;
    const auto Mix=[T](double L,double R){return float(L+(R-L)*T);};
    Point V{};
    for (int J=0;J<3;++J)
    {
        V.P[J]=Mix(A.P[J],B.P[J]);
        V.N[J]=Mix(A.N[J],B.N[J]);
    }
    for (int J=0;J<2;++J) V.UV[J]=Mix(A.UV[J],B.UV[J]);
    for (int J=0;J<4;++J) V.Colour[J]=Mix(A.Colour[J],B.Colour[J]);
    return V;
}

struct Span
{
    // Bits 0 and 1 are the right and upper halves of the corner index.
    Id Corner[4]{},Mask=0;
    int Bay=0,Low=0,High=0;
    bool Attach(Id Left,Id Bottom,Id Top,const Id* Slots,const Id* Indices)
    {
        if (Mask==15 || (Mask && (Bay!=int(Left) || Low!=int(Bottom) || High!=int(Top)))) return false;
        Bay=int(Left);Low=int(Bottom);High=int(Top);
        for (int J=0;J<3;++J)
        {
            const Id K=Slots[J];
            if ((Mask&(1u<<K)) && Corner[K]!=Indices[J]) return false;
            Corner[K]=Indices[J];
            Mask|=1u<<K;
        }
        return true;
    }
    bool Valid(const Source& Mesh) const
    {
        if (Mask!=15) return false;
        const auto A=Mesh.At(Corner[0]),B=Mesh.At(Corner[1]),C=Mesh.At(Corner[2]),D=Mesh.At(Corner[3]);
        const double Rise=double(C.P[2])-A.P[2];
        if (A.P[2]!=B.P[2] || C.P[2]!=D.P[2] || Rise<390*(High-Low) || Rise>425*(High-Low)) return false;
        for (int J=0;J<2;++J)
        {
            const auto L=Mesh.At(Corner[J*2]),R=Mesh.At(Corner[J*2+1]);
            const double Width=Length(Delta(Position(L),Position(R)));
            if (!(Width>55 && Width<275 && Dot(Normal(L),Normal(R))>.92)) return false;
        }
        return true;
    }
};

struct Chart
{
    std::map<std::pair<Id,Id>,Span> Spans;
    std::vector<Id> Kept;
    bool Read(const Source& Mesh)
    {
        if (!Mesh.Vertices || Mesh.Vertices>16384 || Mesh.Indices<4608*3 ||
            Mesh.Indices>120000 || Mesh.Indices%3) return false;
        for (Id I=0;I<Mesh.Indices;I+=3)
        {
            Id Indices[3],X[3]{},Y[3]{},Slots[3];
            int Outside=0;
            for (int J=0;J<3;++J)
            {
                Indices[J]=Mesh.Index(I+J);
                if (Indices[J]>=Mesh.Vertices) return false;
                const auto P=Mesh.At(Indices[J]);
                const double U=P.UV[0]*1024.,V=P.UV[1]*1024.;
                if (P.Tags[0] || P.Tags[1]) return false;
                if (V>840.95) {++Outside;continue;}
                if (!(U>=0 && U<=1024 && V>=0 && V<=840.02)) return false;
                X[J]=Id(std::round(U/8.));
                Y[J]=Id(std::round((840.-V)/14.));
                if (std::abs(U-X[J]*8.)>.01 || std::abs(840.-V-Y[J]*14.)>.01) return false;
            }
            if (Outside==3)
            {
                Kept.insert(Kept.end(),Indices,Indices+3);
                continue;
            }
            if (Outside) return false;
            const auto A=Mesh.At(Indices[0]),B=Mesh.At(Indices[1]),C=Mesh.At(Indices[2]);
            const auto N=Unit(Cross(Delta(Position(C),Position(A)),Delta(Position(B),Position(A))));
            if (!(Dot(N,Normal(A))>.96 && Dot(N,Normal(B))>.96 && Dot(N,Normal(C))>.96)) return false;
            const auto Left=std::min({X[0],X[1],X[2]}),Right=std::max({X[0],X[1],X[2]});
            const auto Low=std::min({Y[0],Y[1],Y[2]}),High=std::max({Y[0],Y[1],Y[2]});
            if (Right!=Left+1 || Right>128 || High<=Low || High>60) return false;
            for (int J=0;J<3;++J)
            {
                if (Y[J]!=Low && Y[J]!=High) return false;
                Slots[J]=(X[J]-Left)+2u*Id(Y[J]==High);
            }
            if (Slots[0]==Slots[1] || Slots[1]==Slots[2] || Slots[0]==Slots[2]) return false;
            // Match by the shared diagonal, not by the file's face order.
            int D=0;
            while (D<3 && (Slots[D]^Slots[(D+1)%3])!=3u) ++D;
            if (D==3) return false;
            const Id L=Indices[D],R=Indices[(D+1)%3];
            auto& Pair=Spans[{std::min(L,R),std::max(L,R)}];
            const bool Second=Pair.Mask!=0;
            if (!Pair.Attach(Left,Low,High,Slots,Indices) || (Second && Pair.Mask!=15)) return false;
        }
        std::array<unsigned char,128*60> Used{};
        for (const auto& Entry:Spans)
        {
            const Span& S=Entry.second;
            if (!S.Valid(Mesh)) return false;
            for (int J=S.Low;J<S.High;++J) if (++Used[128*J+S.Bay]>2) return false;
        }
        return !Kept.empty() && std::all_of(Used.begin(),Used.end(),[](unsigned char N){return N==2;});
    }
};

// A band is bounded by two of the original horizontal rings. All four
// perimeter curves are linear, including on either side of the UV fold.
using Quad=std::array<Point,4>;
struct Cell
{
    Point A,B,C,D;
    double From,Step,Pitch;
    Cell(const Source& Mesh,const Span& S,int Row):
        A(Mesh.At(S.Corner[0])),B(Mesh.At(S.Corner[1])),C(Mesh.At(S.Corner[2])),D(Mesh.At(S.Corner[3])),
        From(Row-S.Low),Step(S.High-S.Low),Pitch((double(C.P[2])-A.P[2])/Step) {}

    Point Sample(double U,double V,double Depth) const
    {
        const double H=(From+V)/Step;
        auto P=Interpolate(Interpolate(A,B,U),Interpolate(C,D,U),H);
        const auto N=Unit(Normal(P));
        for (int K=0;K<3;++K)
        {
            P.P[K]=float(P.P[K]-Depth*N[K]);
            P.N[K]=float(N[K]);
        }
        return P;
    }
    // Scale the flange down towards the tip of the tower. All dimensions
    // here are estimated in cm. Only the source controls the outer edges.
    Quad Ring(double U,double R,double V,double T,double Inset,double Depth) const
    {
        const double Low=V+Inset/Pitch,High=T-Inset/Pitch;
        const auto Shift=[&](double Y)
        {
            const double H=(From+Y)/Step;
            const double Width=Length(Delta(Position(Interpolate(A,C,H)),Position(Interpolate(B,D,H))));
            return Inset/std::max(120.,Width);
        };
        const double L=Shift(Low),H=Shift(High);
        return {Sample(U+L,Low,Depth),Sample(R-L,Low,Depth),Sample(R-H,High,Depth),Sample(U+H,High,Depth)};
    }
};

enum class Coat { Original,Alloy,Rubber };
class Curtain : public KoopGate::Surface
{
    using Edge=std::array<Id,4>;
    static Point Finish(Point P,Coat Metal)
    {
        if (Metal==Coat::Original) return P;
        P.Tags[0]=Metal==Coat::Alloy ? 1.f : 0.f;
        P.Tags[1]=Metal==Coat::Rubber ? 1.f : 0.f;
        return P;
    }
    Edge Loop(const Quad& Q,Coat Metal)
    {
        Edge IndicesOf{};
        for (Id K=0;K<4;++K) IndicesOf[K]=Place(Finish(Q[K],Metal));
        return IndicesOf;
    }
    void Cap(Id A,Id B,Id C,Id D)
    {
        Face(A,B,C);
        Face(A,C,D);
    }
    void Fill(const Edge& E) {Cap(E[0],E[1],E[2],E[3]);}
    void Flat(const Point& A,const Point& B,const Point& C,const Point& D,Coat Metal)
    {
        const auto N=Unit(Cross(Delta(Position(D),Position(B)),Delta(Position(C),Position(A))));
        Quad Wall{A,B,C,D};
        for (auto& V:Wall) for (int K=0;K<3;++K) V.N[K]=float(N[K]);
        Fill(Loop(Wall,Metal));
    }
    void Rim(const Edge& O,const Edge& I)
    {
        for (int J=0;J<4;++J)
        {
            const int K=(J+1)%4;
            Cap(O[J],O[K],I[K],I[J]);
        }
    }
    void Trim(const Quad& O,const Quad& I,Coat Metal)
    {
        const auto Outside=Loop(O,Metal);
        const auto Inside=Loop(I,Metal);
        Rim(Outside,Inside);
    }
    void Fold(const Quad& O,const Quad& I,Coat Metal)
    {
        for (int J=0;J<4;++J)
        {
            const int K=(J+1)%4;
            Flat(O[J],O[K],I[K],I[J],Metal);
        }
    }

    // Two cutouts, each two by six texels, painted in the plant rooms.
    // The returns and blades share their edges. A blade never sits on
    // top of a coplanar backing face or casts a detached floating shadow.
    void Vent(const Cell& Piece,const Edge& Pane,int Side)
    {
        // Retain a thin border of the intake paint around each cutout.
        const double U=((Side?5.:2.)+.16)/8.,R=U+1.68/8.;
        constexpr double Low=5./14.,High=11./14.,Depth=5.;
        constexpr int Slats=10,Steps=3*Slats;
        const Quad Slot=Piece.Ring(U,R,Low,High,0.,Depth);
        const auto Rail=[&](int K)
        {
            const double Tilt=K%3==0 ? .17 : K%3==1 ? .48 : .82;
            const double V=Low+(High-Low)*((K/3+Tilt)/(Slats+.4));
            const double Y=K==0 ? Low : K==Steps ? High : V;
            const double D=K%3==0 ? 13. : K%3==1 ? 6.4 : 6.;
            const double Bead=(D-Depth)*.002;
            // The front rim follows the blade rows between the top
            // and bottom returns. All four sides retain their depth.
            return Quad{Piece.Sample(U,Y,Depth),Piece.Sample(R,Y,Depth),
                        Piece.Sample(R-Bead,V,D),Piece.Sample(U+Bead,V,D)};
        };
        auto Prev=Rail(0);
        Id L=Place(Prev[0]),RimRight=Place(Prev[1]);
        Cap(Pane[0],Pane[1],RimRight,L);
        Flat(Slot[0],Slot[1],Prev[2],Prev[3],Coat::Rubber);
        for (int J=1;J<=Steps;++J)
        {
            const auto Next=Rail(J);
            const Id A=Place(Next[0]),B=Place(Next[1]);
            // Fan from the nearer end. A single fan would produce
            // slivers which reverse on the 1/16 cm Nanite position grid.
            constexpr int Middle=7*Steps/10;
            Face(Pane[J<=Middle?0:3],L,A);
            Face(Pane[J<=Middle?1:2],B,RimRight);
            if (J==Middle)
            {
                Face(Pane[3],Pane[0],A);
                Face(Pane[1],Pane[2],B);
            }
            Flat(Prev[1],Next[1],Next[2],Prev[2],Coat::Alloy);
            Flat(Next[0],Prev[0],Prev[3],Next[3],Coat::Alloy);
            Flat(Prev[3],Prev[2],Next[2],Next[3],J%3==0 ? Coat::Rubber : Coat::Alloy);
            Prev=Next;L=A;RimRight=B;
        }
        Flat(Slot[2],Slot[3],Prev[3],Prev[2],Coat::Rubber);
        Cap(Pane[2],Pane[3],L,RimRight);
        Blades+=Slats;
    }
    // A negative result retains the source directly. The crossing light
    // strips near the crown are not occupied windows. Read roller height
    // only when both lites show the same horizontal run above the sill.
    static int Blind(const KoopTexture::View& Night,int I,int J)
    {
        const auto Pixel=[&](int X,int Y){return Night.Pixels+4*((14*(59-J)+Y)*1024+8*I+X);};
        const auto Peak=[&](int X,int Y)
        {
            const auto* P=Pixel(X,Y);
            return int(std::max({P[0],P[1],P[2]}));
        };
        const int Middle=Peak(2,6),Mullion=Peak(4,6);
        if (Middle<=30 || Mullion*5<Middle || Mullion*2>Middle) return -1;
        for (int Y:{0,1,9,10,11}) for (int X=0;X<8;++X) if (Peak(X,Y)>=30) return -1;
        for (int Y=2;Y<=8;++Y) for (int X:{1,3,5,6,7})
            for (int K=0;K<3;++K)
                if (std::abs(int(Pixel(X,Y)[K])-int(Pixel(2,Y)[K]))>=3) return -1;
        int Rows=0;
        for (int Y=2;Y<6;++Y)
        {
            if (Peak(2,Y)*100>=83*Middle) continue;
            if (Y!=Rows+2) return -1;
            ++Rows;
        }
        return Rows==1 ? -1 : Rows;
    }
    // Both levels carry local texels, so gradients stay precise even
    // at the far edge of the atlas. X below zero marks an inset pane.
    // X above one marks a full raster bay. Y encodes the same row
    // count at both levels, plus -2 (plain) and -1 (intake).
    static void Stamp(Quad& Q,int Column,int Storey,int Code)
    {
        for (auto& V:Q)
        {
            V.Tags[0]=-(1.f+(V.UV[0]*1024.f-float(8*Column)));
            V.Tags[1]=-(float(16*Code)+(V.UV[1]*1024.f-float(14*(59-Storey))));
        }
    }
    void Flat(const Cell& Piece,bool Plant,int Rows)
    {
        auto Q=Piece.Ring(0.,1.,0.,1.,0.,0.);
        // The GLB rounds UV0. Set exact local corners at the atlas fold.
        const int Code=Plant ? -1 : Rows<0 ? -2 : Rows;
        for (int K=0;K<4;++K)
        {
            Q[K].Tags[0]=(K==1 || K==2) ? 10.f : 2.f;
            Q[K].Tags[1]=-float(16*Code+(K<2 ? 14 : 0));
        }
        Fill(Loop(Q,Coat::Original));
    }
    void Bay(const Cell& Piece,bool Plant,int Rows,int Column,int Storey)
    {
        // The centre bar and transom sit at the centres of painted
        // columns 4 and 9. Keep UV0 continuous through every setback.
        constexpr double Bar=4.5/8.,Rail=4.5/14.;
        for (int Side=0;Side<2;++Side)
        {
            const double U=Side ? Bar : 0.,R=Side ? 1. : Bar;
            const auto Apron=Piece.Ring(U,R,0.,Rail,0.,0.);
            const auto Toe=Piece.Ring(U,R,0.,Rail,1.65,0.);
            const auto Sill=Piece.Ring(U,R,0.,Rail,2.9,1.35);
            Trim(Apron,Toe,Coat::Alloy);
            Fold(Toe,Sill,Coat::Rubber);
            Fill(Loop(Sill,Coat::Original));
            const auto Border=Piece.Ring(U,R,Rail,1.,0.,0.);
            const auto Flange=Piece.Ring(U,R,Rail,1.,2.5,0.);
            const auto Bevel=Piece.Ring(U,R,Rail,1.,3.3,.78);
            const auto Seat=Piece.Ring(U,R,Rail,1.,3.95,4.57);
            auto Glass=Piece.Ring(U,R,Rail,1.,5.1,5.);
            Trim(Border,Flange,Coat::Alloy);
            Fold(Flange,Bevel,Coat::Alloy);
            Fold(Bevel,Seat,Coat::Alloy);
            Trim(Seat,Glass,Coat::Rubber);
            // Tag only the glazing. Keep seals, vents, spandrels and
            // the source lobby separate, even on the same part.
            if (Rows>=0) Stamp(Glass,Column,Storey,Rows);
            const auto Pane=Loop(Glass,Coat::Original);
            if (Plant) Vent(Piece,Pane,Side);
            else Fill(Pane);
        }
    }

    static bool ChartPaint(const KoopTexture::View& Day,std::array<bool,128*60>& Air)
    {
        if (!Day.Pixels || Day.Mode || Day.Width!=1024 || Day.Height!=1024 || Day.WrapS || Day.WrapT) return false;
        int Mounts=0;
        for (int J=0;J<60;++J) for (int I=0;I<128;++I)
        {
            const auto Pixel=[&](int X,int Y){return Day.Pixels+4*((14*(59-J)+Y)*1024+8*I+X);};
            // Reject moved atlas rows. Small palette changes are fine.
            const auto* Post=Pixel(0,7);
            if (Post[0]<204 || Post[1]<204 || Post[2]<204) return false;
            if (Pixel(3,12)[2]>Pixel(3,9)[2]) ++Mounts;
            unsigned Painted=0;
            for (int Y=3;Y<=8;++Y) for (int X:{2,3,5,6})
            {
                const auto* P=Pixel(X,Y);
                if (std::abs(int(P[0])-132)<10 && std::abs(int(P[1])-125)<10 && std::abs(int(P[2])-113)<10)
                    ++Painted;
            }
            if (Painted && Painted!=24) return false;
            Air[128*J+I]=Painted!=0;
        }
        // The crossed lights can replace a few of the transom samples.
        return Mounts>7450 && std::count(Air.begin(),Air.end(),true)<=512;
    }
public:
    Id Bays=0,Vents=0,Blades=0,Unchanged=0,Rooms=0,Shades=0;
    bool Form(const Source& Mesh,const KoopTexture::View& Day,const KoopTexture::View& Night,bool Compact=false)
    {
        *this=Curtain{};
        Chart Plan;
        std::array<bool,128*60> Air{};
        if (!Night.Pixels || Night.Mode || Night.Width!=1024 || Night.Height!=1024 || Night.WrapS || Night.WrapT ||
            !ChartPaint(Day,Air) || !Plan.Read(Mesh)) return false;
        // Preserve the original lobby, canopy, returns and service joint.
        std::vector<Id> Shared(Mesh.Vertices,Mesh.Vertices);
        for (Id J=0;J<Plan.Kept.size();J+=3)
        {
            Id Local[3];
            for (Id K=0;K<3;++K)
            {
                const Id I=Plan.Kept[J+K];
                if (Shared[I]==Mesh.Vertices) Shared[I]=Place(Mesh.At(I));
                Local[K]=Shared[I];
            }
            Face(Local[0],Local[1],Local[2]);
            ++Unchanged;
        }
        for (const auto& Entry:Plan.Spans)
        {
            const auto& S=Entry.second;
            for (int J=S.Low;J<S.High;++J)
            {
                const bool Plant=Air[128*J+S.Bay];
                const int Rows=Plant ? -1 : Blind(Night,S.Bay,J);
                if (Compact) Flat(Cell(Mesh,S,J),Plant,Rows);
                else Bay(Cell(Mesh,S,J),Plant,Rows,S.Bay,J);
                ++Bays;
                if (Rows>=0) ++Rooms;
                if (Rows>0) ++Shades;
                if (Plant) ++Vents;
            }
        }
        return Bays==15360 && Vertices<3000000 && Indices<=6000000;
    }
};
}
