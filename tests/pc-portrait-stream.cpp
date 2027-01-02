#include "../apps/unreal/Source/KOOPWorld/Public/KoopPortraitBasis.h"
#include "../apps/unreal/Source/KOOPWorld/Public/KoopEyeSections.h"
#include "../apps/unreal/Source/KOOPWorld/Public/KoopCompactOutfit.h"
#include <array>
#include <cassert>
#include <cstdio>
#include <fstream>
#include <iterator>

using KoopLive::Byte;
using KoopLive::U32;
using KoopPortrait::ClothBasis;
using KoopPortrait::EyeSections;
using KoopPalette::Surface;
using KoopExpression::Weights;

static std::vector<Byte> ReadFile(const char* Path)
{
    std::ifstream File(Path,std::ios::binary);
    assert(File);
    return {std::istreambuf_iterator<char>(File),{}};
}
struct Vector
{
    double X,Y,Z;
    Vector operator+(Vector B) const {return {X+B.X,Y+B.Y,Z+B.Z};}
    Vector operator*(double K) const {return {X*K,Y*K,Z*K};}
    double Dot(Vector B) const {return X*B.X+Y*B.Y+Z*B.Z;}
    Vector Unit() const
    {
        const double K=Dot(*this);
        return K>1.e-8 ? *this*(1./std::sqrt(K)) : Vector{0,0,1};
    }
    Vector Initial() const
    {
        const Vector A=std::abs(Z)>std::abs(X) && std::abs(Z)>std::abs(Y) ? Vector{1,0,0} : Vector{0,0,1};
        return (A+*this*(-Dot(A))).Unit();
    }
};
static Vector Vec(KoopLive::Position V){return {V.X,V.Y,V.Z};}

static void CheckCloth(const KoopOutfit::View& V,const KoopPalette::View& P)
{
    const auto Pole=ClothBasis::Neutral(0,0,1);
    Vector Out{};
    assert(!Pole.Carry(Vector{-Pole.X,-Pole.Y,-Pole.Z},Out));
    // A fabric accessory on a walking guest inverts relative to rest.
    // The tangent must stay continuous on both sides of the inversion.
    Vector Other{};
    assert(Pole.Carry(Vector{0,0,-1},Out));
    assert(Pole.Carry(Vector{0,.01,-1}.Unit(),Other) && Out.Dot(Other)>.99);
    const ClothBasis NoGuide{};
    assert(!NoGuide.Carry(Vector{0,1,0},Out));
    U32 Fabric=0,Old=0,Now=0,Stable=0;
    for (U32 I=0;I<V.Vertices(false);++I)
    {
        if (P.At(false,I).Kind!=Surface::Fabric) continue;
        ++Fabric;
        auto Normal=[&](U32 K){return Vec(V.Point(false,K,I).Normal);};
        const auto Up=Normal(16).Unit();
        const auto Guide=ClothBasis::Neutral(Up.X,Up.Y,Up.Z);
        const auto Tangent=[&](Vector A)
        {
            Vector T{};
            if (!Guide.Carry(A,T)) T=A.Initial();
            assert(std::abs(T.Dot(T)-1.)<1.e-7 && std::abs(T.Dot(A))<1.e-7);
            return T;
        };
        assert(Tangent(Up).Dot(Up.Initial())>.99999999);
        for (U32 Base=0;Base<48;Base+=16)
        {
            Vector N=Normal(Base).Unit(),Before=N.Initial(),Prior=Tangent(N);
            for (U32 J=0;J<16;++J)
            {
                const Vector A=Normal(Base+J),B=Normal(Base+(J+1)%16);
                // The actual 16 phases, plus two evenly spaced blends.
                // Count turns over 60 degrees where the normal itself
                // changed by at most 10 degrees. Check all three clips.
                for (int K=1;K<=3;++K)
                {
                    const Vector Next=(A*(1.-K/3.)+B*(K/3.)).Unit();
                    const Vector Axis=Next.Initial(),Carry=Tangent(Next);
                    if (N.Dot(Next)>.984807753)
                    {
                        ++Stable;
                        Old+=Before.Dot(Axis)<.5;
                        Now+=Prior.Dot(Carry)<.5;
                    }
                    N=Next;
                    Before=Axis;
                    Prior=Carry;
                }
            }
        }
    }
    assert(Fabric && Old && Now<Old);
    std::printf("Clothing %u vertices, %u samples, abrupt tangent turns %u to %u\n",Fabric,Stable,Old,Now);
}

struct Point
{
    Vector P,N;
    void Add(const KoopExpression::Delta& D,float W)
    {
        P=P+Vec(D.Point)*double(W);
        N=N+Vec(D.Normal)*double(W);
    }
};
static_assert(sizeof(Point)==6*sizeof(double),"Unexpected point padding");
static void CheckExpression(const KoopOutfit::View& V,const KoopPalette::View& P,const KoopExpression::View& E)
{
    EyeSections S;
    assert(S.Open(V,P,E) && S.Split());
    const U32 N=E.Vertices();
    assert(S.Vertices(true,N)+S.Vertices(false,N)==N);
    U32 Seen[2]{};
    for (U32 I=0;I<E.Indices();++I)
    {
        const auto Original=V.At(true,I);
        const bool Eye=P.At(true,Original).Kind==Surface::Eyes;
        const U32 J=Seen[Eye]++;
        const U32 Local=S.Index(V,Eye,J);
        assert(I%3==J%3 && Local<S.Vertices(Eye,N));
        assert(S.Source(Eye,Local)==Original);
    }
    for (const bool Eye:{false,true}) assert(Seen[Eye]==S.Indices(Eye,E.Indices()));
    std::vector<Point> Neutral(N);
    for (U32 I=0;I<N;++I)
    {
        const auto Base=V.Point(true,0,I);
        Neutral[I]={Vec(Base.Point),Vec(Base.Normal)};
    }
    auto Reference=Neutral,Current=Neutral;
    Weights Previous{};
    U32 Total=0,Sent=0;
    const auto Tick=[&](Weights W)
    {
        if (W==Previous) return;
        Total+=N;
        Reference=Neutral;
        E.Add(W,[&](const KoopExpression::Delta& D,float K){ Reference[D.Index].Add(D,K); });
        for (const bool Eye:{false,true})
        {
            if (!S.Changed(Eye,Previous,W)) continue;
            const U32 Count=S.Vertices(Eye,N);
            Sent+=Count;
            for (U32 J=0;J<Count;++J)
            {
                const U32 I=S.Source(Eye,J);
                Current[I]=Neutral[I];
            }
            S.Add(E,Eye,W,[&](U32 J,const KoopExpression::Delta& D,float K)
            {
                assert(J<Count && S.Source(Eye,J)==D.Index);
                Current[S.Source(Eye,J)].Add(D,K);
            });
        }
        assert(!std::memcmp(Reference.data(),Current.data(),N*sizeof(Point)));
        Previous=W;
    };
    for (U32 T=0;T<KoopExpression::Samples;++T) Tick(E.Frame(T));
    assert(Total && Sent<Total);
    std::printf("Original expressions %u eye vertices, sent %u of %u, every delta matched\n",
                S.Vertices(true,N),Sent,Total);
    // A backward seek, independent glance, shared blink and return to rest.
    Tick(E.Frame(113));
    Tick({{0,0,-1,0,0}});
    Tick({{0,1,-1,.5f,.2f}});
    Tick({{0,1,1,.5f,.2f}});
    Tick({});
    Tick({});
    // An absent companion reverts to the one existing head section.
    assert(!S.Open(V,{},E) && !S.Split());
    assert(!S.Open(V,P,{}) && !S.Split());
    for (U32 I=0;I<N;++I) assert(S.Source(false,I)==I);
    for (U32 I=0;I<E.Indices();++I) assert(S.Index(V,false,I)==V.At(true,I));
    const U32 Before=Total-Sent;
    Tick({{0,0,.4f,.2f,.1f}});
    Tick({});
    assert(Total-Sent==Before);
}

int main(int Argc,char** Args)
{
    assert(Argc==4);
    auto Data=ReadFile(Args[1]);
    const auto Curves=ReadFile(Args[2]),Colours=ReadFile(Args[3]);
    assert(Data.size()>=32 && Curves.size()>=64 && Colours.size()>=32);
    const auto Header=KoopOutfit::Read<KoopOutfit::Header>(Data.data());
    if (!std::memcmp(Header.Tag,"KWC1",4))
    {
        KoopOutfit::Compact C;
        assert(C.Open(Data.data(),Data.size(),Header.Session,Header.Revision));
        Data.resize(C.Expanded());
        assert(C.Expand(Data.data(),Data.size()));
    }
    KoopOutfit::View V;
    KoopExpression::View E;
    KoopPalette::View P;
    const auto Read=[&]()
    {
        assert(V.Open(Data.data(),Data.size(),Header.Session,Header.Revision));
        assert(E.Open(Curves.data(),Curves.size(),V,Header.Session));
        assert(P.Open(Colours.data(),Colours.size(),V,Header.Session));
    };
    Read();
    CheckCloth(V,P);
    CheckExpression(V,P,E);
    // A different valid exporter can interleave triangles. Only re-order
    // complete triangles so the unsplit character is still fully valid.
    U32 First=0;
    while (First<E.Indices() && P.At(true,V.At(true,First)).Kind!=Surface::Eyes) First+=3;
    assert(First>=3 && First+9<E.Indices());
    const auto At=32u+4u*(Header.Body+Header.Rigid+Header.BodyIndices);
    for (U32 J=0;J<12;++J) std::swap(Data[At+J],Data[At+4u*(First+3)+J]);
    Read();
    EyeSections Plan;
    assert(!Plan.Open(V,P,E) && !Plan.Split());
    return 0;
}
