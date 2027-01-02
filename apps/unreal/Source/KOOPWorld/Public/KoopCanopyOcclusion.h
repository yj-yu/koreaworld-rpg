#pragma once

#include "KoopFrame.h"
#include <algorithm>
#include <array>
#include <bitset>
#include <cmath>
#include <cstdint>
#include <cstring>
#include <vector>

// Approximate the part of the sky hidden from the street by its own KWR
// triangles. This compensates for missing software Lumen representations
// on streamed procedural meshes. It conveys no light, gameplay or collision.
namespace KoopCanopy
{
constexpr int Side=128,PixelBytes=4*Side*Side;
constexpr int Radius=40,Extent=Side+2*Radius,Width=1000+2*Radius;
struct Field;
struct Source { const Field* Data; int DX,DZ; };
inline bool Build(const Source*,int,int,int,int,std::uint8_t*);

namespace Detail
{
using Height=std::int16_t;
constexpr Height Empty=-32768,Foot=-32767;
struct Column
{
    Height Low=Empty,High=Empty;
    void Add(Height A,Height B)
    {
        if (High==Empty) {Low=A;High=B;return;}
        Low=std::min(A,Low);
        High=std::max(B,High);
    }
};
struct Run { std::uint16_t Begin,End; Column Data; };
struct Point { float E,S,H; };
inline Point Position(const KoopGeometry::Vertex& P)
{
    return {P.P[1]*.01f,-P.P[0]*.01f,P.P[2]*.1f};
}
inline Height Quantize(float V)
{
    return Height(std::round(std::clamp(V,-32000.f,32000.f)));
}
inline float Smooth(float V)
{
    V=std::clamp(V,0.f,1.f);
    return V*V*(3.f-2.f*V);
}
}

// Read on the same worker that owns the section views. Store one 10 cm
// elevation interval per occupied metre. Vertical walls reach the ground,
// a deck includes the underside of its lowest cross-member. Exclude the
// ground-level road before merging the two faces of the upper deck.
struct Field
{
    using Column=Detail::Column;
    using Height=Detail::Height;
    using Point=Detail::Point;
    using Surface=KoopLive::Surface;
    using MeshView=KoopGeometry::View;
private:
    friend bool Build(const Source*,int,int,int,int,std::uint8_t*);
    std::array<Height,10201> Ground{};
    std::bitset<10000> Split;
    struct Fragment { Point A,B,C; Surface Type; };
    std::vector<Fragment> Early;
    std::vector<Column> Work;
    std::vector<Detail::Run> Runs;
    std::array<std::uint32_t,Width+1> Row{};
    bool HasGround=false,Done=false,Overflow=false;
    int First=Width,Last=-1;

    bool Floor(const MeshView& M)
    {
        if (M.Vertices!=10201 || M.Indices!=60000 || M.At(0).P[0]!=0 || M.At(0).P[1]!=0) return false;
        for (unsigned I=0;I<10201;++I)
        {
            const auto V=M.At(I);
            if (V.P[0]!=-float(I/101)*1000.f || V.P[1]!=float(I%101)*1000.f ||
                !(std::abs(V.P[2])<=320000.f)) return false;
            Ground[I]=Detail::Quantize(V.P[2]*.1f);
        }
        for (unsigned I=0;I<10000;++I)
        {
            const unsigned A=I+I/100,B=A+1,C=A+101,D=A+102,J=6*I;
            const bool Other=M.Index(J+2)==D;
            if (M.Index(J)!=A || M.Index(J+1)!=C || M.Index(J+2)!=(Other?D:B) ||
                M.Index(J+3)!=(Other?A:B) || M.Index(J+4)!=(Other?D:C) ||
                M.Index(J+5)!=(Other?B:D)) return false;
            Split[I]=Other;
        }
        return true;
    }
    // Only sample in the owner tile, at the centre of a one-metre cell.
    float At(int X,int Z) const
    {
        const int I=X/10,J=Z/10,K=I+J*101;
        const float A=Ground[K],B=Ground[K+1],C=Ground[K+101],D=Ground[K+102];
        const float U=.1f*(X%10+.5f),V=.1f*(Z%10+.5f);
        if (Split[I+J*100])
            return U>V ? A+(B-A)*U+(D-B)*V : A+(D-C)*U+(C-A)*V;
        return U+V<=1.f ? A+(B-A)*U+(C-A)*V : D+(C-D)*(1.f-U)+(B-D)*(1.f-V);
    }

    void Add(int X,int Z,Height A,Height B)
    {
        if (X< -Radius || X>=1000+Radius || Z< -Radius || Z>=1000+Radius) return;
        if (HasGround && X>=0 && X<1000 && Z>=0 && Z<1000 && B<At(X,Z)+16.f) return;
        if (Work.empty()) Work.resize(Width*Width);
        const int J=Z+Radius;
        First=std::min(First,J);Last=std::max(Last,J);
        Work[J*Width+X+Radius].Add(A,B);
    }
    void Line(Point A,Point B,Height Low,Height High)
    {
        const float U=B.E-A.E,V=B.S-A.S;
        const int N=std::max(1,int(std::ceil(1.5f*std::max(std::abs(U),std::abs(V)))));
        for (int I=0;I<=N;++I)
        {
            const float T=float(I)/N;
            Add(int(std::floor(A.E+U*T)),int(std::floor(A.S+V*T)),Low,High);
        }
    }
    void Face(Point A,Point B,Point C,Surface Type)
    {
        const float E0=std::min({A.E,B.E,C.E}),E1=std::max({A.E,B.E,C.E});
        const float S0=std::min({A.S,B.S,C.S}),S1=std::max({A.S,B.S,C.S});
        if (E1< -Radius || S1< -Radius || E0>=1000+Radius || S0>=1000+Radius) return;
        const float W=std::max(E1-E0,S1-S0);
        if (W<.65f || W>4096.f) return;
        const float H0=std::min({A.H,B.H,C.H}),H1=std::max({A.H,B.H,C.H});
        if (!(H0>=-32000.f && H1<=32000.f)) return;
        // A multi-tile inspection KWR can put a neighbour's crossing
        // road before the owner DEM. Keep just the crossing triangles,
        // not the borrowed mesh views. Filter them at the same grade as
        // later sections before combining any vertical intervals.
        if (!HasGround && E1>=0 && S1>=0 && E0<1000 && S0<1000)
        {
            if (Early.size()>=65536) Overflow=true;
            else Early.push_back({A,B,C,Type});
            return;
        }
        const bool Wall=Type==Surface::Wall || Type==Surface::Glass || Type==Surface::Shop;
        const float Area=(B.E-A.E)*(C.S-A.S)-(B.S-A.S)*(C.E-A.E);
        if (std::abs(Area)<W*.35f)
        {
            // A vertical facade has zero projected area, but can block
            // most of the sky on one side. Ignore thin trim and paint.
            if (H1-H0<10.f || Type==Surface::Road || Type==Surface::Detail) return;
            const Height Low=Wall?Detail::Foot:Detail::Quantize(H0),High=Detail::Quantize(H1);
            const bool X=E1-E0>S1-S0;
            const auto Before=[X](Point P,Point Q){return X?P.E<Q.E:P.S<Q.S;};
            Line(std::min({A,B,C},Before),std::max({A,B,C},Before),Low,High);
            return;
        }
        // Half-open scanlines rasterize long slanted strips in linear
        // time in their area, with the actual plane height at each cell.
        if (A.S>B.S) std::swap(A,B);
        if (B.S>C.S) std::swap(B,C);
        if (A.S>B.S) std::swap(A,B);
        const int Start=std::max(-Radius,int(std::ceil(A.S-.5f)));
        const int End=std::min(1000+Radius,int(std::ceil(C.S-.5f)));
        for (int Z=Start;Z<End;++Z)
        {
            const float RowS=Z+.5f;
            const auto Edge=[RowS](Point P,Point Q)
            {
                const float F=(RowS-P.S)/(Q.S-P.S);
                return Point{P.E+(Q.E-P.E)*F,RowS,P.H+(Q.H-P.H)*F};
            };
            Point L=Edge(A,C),R=RowS<B.S?Edge(A,B):Edge(B,C);
            if (L.E>R.E) std::swap(L,R);
            const int Left=std::max(-Radius,int(std::ceil(L.E-.5f)));
            const int Right=std::min(1000+Radius,int(std::ceil(R.E-.5f)));
            if (Left>=Right) continue;
            const float D=(R.H-L.H)/(R.E-L.E);
            for (int X=Left;X<Right;++X)
            {
                const Height H=Detail::Quantize(L.H+(X+.5f-L.E)*D);
                Add(X,Z,Wall?Detail::Foot:H,H);
            }
        }
    }
public:
    void Read(Surface Type,const MeshView& M)
    {
        if (Done || Overflow || !M.Vertices || !M.Indices) return;
        if (Type==Surface::Terrain)
        {
            if (!HasGround && Floor(M))
            {
                HasGround=true;
                for (const auto& T:Early) Face(T.A,T.B,T.C,T.Type);
                std::vector<Fragment>().swap(Early);
            }
            return;
        }
        if (Type==Surface::Water || Type>=Surface::Count) return;
        for (std::uint32_t I=0;I+2<M.Indices;I+=3)
        {
            const auto A=M.At(M.Index(I));
            if (Type==Surface::Model)
            {
                // The same ineligible surfaces as the walking camera,
                // plus wires, towers, ground paint, crops and floor glass.
                const float C=A.Tags[0];
                if (C==35 || C==39 || C==41 || (C>=42 && C<45) ||
                    (C>=47 && C<59) || C>=60) continue;
            }
            Face(Detail::Position(A),Detail::Position(M.At(M.Index(I+1))),
                Detail::Position(M.At(M.Index(I+2))),Type);
        }
    }
    void Finish()
    {
        if (Done) return;
        Done=true;
        std::vector<Fragment>().swap(Early);
        if (HasGround && !Work.empty())
        {
            for (int Z=First;Z<=Last;++Z)
            {
                Row[Z]=std::uint32_t(Runs.size());
                const Column* Start=Work.data()+Z*Width;
                int X=0;
                while (X<Width)
                {
                    const Column C=Start[X];
                    const int Begin=X++;
                    if (C.High==Detail::Empty) continue;
                    while (X<Width && C.Low==Start[X].Low && C.High==Start[X].High) ++X;
                    Runs.push_back({std::uint16_t(Begin),std::uint16_t(X),C});
                }
            }
            Row[Last+1]=std::uint32_t(Runs.size());
            Runs.shrink_to_fit();
        }
        std::vector<Column>().swap(Work);
    }
    bool Ready() const { return HasGround && Done; }
    std::size_t Bytes() const
    {
        return sizeof(*this)+Runs.capacity()*sizeof(Detail::Run)+Work.capacity()*sizeof(Column)+
            Early.capacity()*sizeof(Fragment);
    }
};

namespace Detail
{
// Equal bins of projected solid angle on a horizontal receiver. A screen
// above height h at range d fills h^2/(h^2+d^2) of its azimuth. Union
// intervals to count a roof only once, including two-sided road decks.
inline std::uint32_t Arc(float H,float D2)
{
    if (H<=0.f) return 0;
    const float H2=H*H;
    const unsigned N=unsigned(.5f+32.f*H2/(H2+D2));
    return std::uint32_t((std::uint64_t(1)<<N)-1u);
}
inline unsigned CountBits(std::uint32_t X)
{
    X-=X>>1&0x55555555u;
    X=(X&0x33333333u)+(X>>2&0x33333333u);
    return (((X+(X>>4))&0x0f0f0f0fu)*0x01010101u)>>24;
}
constexpr int Directions=12;
constexpr int Distances[]={1,2,3,4,5,6,7,8,9,10,12,14,16,20,24,28,32,36,39};
constexpr int Samples=sizeof(Distances)/sizeof(*Distances);
struct Step { int Index; float Near2,Far2; };
using Paths=std::array<std::array<Step,Samples>,Directions>;
inline const Paths& DirectionsOfSky()
{
    static const Paths All=[]()
    {
        Paths Result{};
        for (int I=0;I<Directions;++I)
        {
            const double Angle=I*(6.283185307179586/Directions);
            float Previous=5.f;
            for (int J=0;J<Samples;++J)
            {
                const int D=Distances[J];
                const int E=int(std::round(std::cos(Angle)*D)),S=int(std::round(std::sin(Angle)*D));
                const float Next=5.f*(D+(J+1<Samples?Distances[J+1]:D+2));
                Result[I][J]={S*Extent+E,Previous*Previous,Next*Next};
                Previous=Next;
            }
        }
        return Result;
    }();
    return All;
}
inline float SkyBlocked(const Column* At,float Receiver,const Paths& All)
{
    const std::uint32_t Roof=At->Low>Receiver+10.f ?
        ~Arc(At->Low-Receiver,25.f):0;
    unsigned N=0;
    for (const auto& Path:All)
    {
        std::uint32_t Mask=Roof;
        for (const auto& Step:Path)
        {
            const Column& P=At[Step.Index];
            if (P.High<=Receiver) continue;
            Mask|=Arc(P.High-Receiver,Step.Near2)&~Arc(P.Low-Receiver,Step.Far2);
            if (Mask==0xffffffffu) break;
        }
        N+=CountBits(Mask);
    }
    const float V=N*(1.f/(Directions*32.f));
    // Immediately beside a pier, its vertical face and deck may have
    // collapsed into the receiver cell. Cover half the remaining sky
    // only when an adjoining column confirms a low overhead structure.
    // Do not extend the rule to ordinary facades or detached walls.
    if (At->Low!=Foot && At->Low<=Receiver && At->High>Receiver+12.f)
        for (int I:{-Extent,Extent,-1,1})
            if (At[I].Low>Receiver+15.f && At[I].Low<Receiver+160.f)
                return V+(1.f-V)*.5f;
    return V;
}
inline std::uint8_t Byte(float V)
{
    return std::uint8_t(.5f+255.f*std::clamp(V,0.f,1.f));
}
}

// Output PF_B8G8R8A8, linear. The first texel centre is at
// (East-63.5,South-63.5) m. R is occluded sky, G encodes ground relative
// to EyeCm over +/-20 m, B is ceiling clearance over 32 m, A is validity.
// A stale async result must also be rejected by the scene owner. Keep the
// shared owners alive while using these const views on the worker.
inline bool Build(const Source* Sources,int Count,int East,int South,int EyeCm,std::uint8_t* BGRA)
{
    using namespace Detail;
    if (!BGRA) return false;
    std::memset(BGRA,0,PixelBytes);
    if (!Sources || Count<1 || Count>9 || East< -1000 || South< -1000 || East>2000 ||
        South>2000 || EyeCm< -322000 || EyeCm>322000) return false;
    const Field* Grid[3][3]{};
    std::vector<Column> Blocks;
    const auto Has=[&Grid](int I,int J)
    {
        return I>=0 && I<3 && J>=0 && J<3 && Grid[J][I];
    };
    for (int I=0;I<Count;++I)
    {
        const Source& S=Sources[I];
        const auto* F=S.Data;
        if (!F || !F->Ready() || S.DX< -1 || S.DX>1 || S.DZ< -1 || S.DZ>1) continue;
        auto*& Owner=Grid[S.DZ+1][S.DX+1];
        if (Owner && Owner!=F) return false;
        Owner=F;
    }
    for (int I=0;I<Count;++I)
    {
        const Source& S=Sources[I];
        const auto* F=S.Data;
        if (!F || !F->Ready() || S.DX< -1 || S.DX>1 || S.DZ< -1 || S.DZ>1) continue;
        if (F->Runs.empty()) continue;
        const int X0=East-S.DX*1000-Side/2,Z0=South-S.DZ*1000-Side/2;
        if (X0>=Width || X0+Extent<=0) continue;
        const int End=std::min(F->Last+1,Z0+Extent);
        for (int J=std::max(F->First,Z0);J<End;++J)
        {
            for (auto K=F->Row[J];K<F->Row[J+1];++K)
            {
                const auto& R=F->Runs[K];
                if (R.End<=X0) continue;
                if (R.Begin>=X0+Extent) break;
                if (Blocks.empty()) Blocks.resize(Extent*Extent);
                const int Stop=std::min(Extent,int(R.End)-X0);
                auto* Row=Blocks.data()+(J-Z0)*Extent;
                for (int X=std::max(0,int(R.Begin)-X0);X<Stop;++X)
                {
                    const int E=X+X0-Radius,Z=J-Radius;
                    auto C=R.Data;
                    if (E<0 || E>=1000 || Z<0 || Z>=1000)
                    {
                        // A 40 m fringe has no DEM of its own. If the
                        // neighbour arrived, use its grade to remove a
                        // crossing road from underneath the span.
                        const int DX=E<0?-1:E>=1000?1:0,DZ=Z<0?-1:Z>=1000?1:0;
                        const int A=1+S.DX+DX,B=1+S.DZ+DZ;
                        if (Has(A,B))
                        {
                            const float Grade=Grid[B][A]->At(E-DX*1000,Z-DZ*1000)+16.f;
                            if (C.High<Grade) continue;
                            if (C.Low!=Foot && C.Low<Grade) C.Low=C.High;
                        }
                    }
                    Row[X].Add(C.Low,C.High);
                }
            }
        }
    }
    if (Blocks.empty()) return false;
    const auto& Sky=DirectionsOfSky();
    bool Active=false;
    for (int Y=0;Y<Side;++Y) for (int X=0;X<Side;++X)
    {
        const int E=East+X-Side/2,S=South+Y-Side/2;
        const int I=E<0?0:E>=1000?2:1,J=S<0?0:S>=1000?2:1;
        const int LocalE=E-(I-1)*1000,LocalS=S-(J-1)*1000;
        if (!Has(I,J) || LocalE<0 || LocalS<0 || LocalE>=1000 || LocalS>=1000) continue;
        const float Ground=Grid[J][I]->At(LocalE,LocalS),Diff=Ground-EyeCm*.1f;
        if (std::abs(Diff)>=150.f) continue;
        float Edge=8.f;
        if (LocalE<8 && !Has(I-1,J)) Edge=std::min(Edge,LocalE+.5f);
        if (LocalE>=992 && !Has(I+1,J)) Edge=std::min(Edge,999.5f-LocalE);
        if (LocalS<8 && !Has(I,J-1)) Edge=std::min(Edge,LocalS+.5f);
        if (LocalS>=992 && !Has(I,J+1)) Edge=std::min(Edge,999.5f-LocalS);
        if ((LocalE<8 || LocalE>=992) && (LocalS<8 || LocalS>=992) &&
            !Has(I+(LocalE<8?-1:1),J+(LocalS<8?-1:1)))
        {
            const float A=LocalE<8 ? LocalE+.5f:999.5f-LocalE;
            const float B=LocalS<8 ? LocalS+.5f:999.5f-LocalS;
            Edge=std::min(Edge,std::max(A,B));
        }
        const Column* Cell=Blocks.data()+(Y+Radius)*Extent+X+Radius;
        const float Occlusion=SkyBlocked(Cell,Ground+3.f,Sky);
        auto* P=BGRA+(Y*Side+X)*4;
        P[0]=Cell->Low>Ground+15.f ? Byte((Cell->Low-Ground)/320.f):255;
        P[1]=Byte(.5f+Diff/400.f);
        P[2]=Byte(Occlusion);
        P[3]=Byte(Smooth(Edge/8.f)*Smooth((150.f-std::abs(Diff))/30.f));
        Active|=P[2] && P[3];
    }
    return Active;
}
}
