#include "../Source/KOOPWorldEditor/KoopGalleryRail.h"
#include "../Source/KOOPWorldEditor/KoopCoastalLods.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>

using namespace KoopGallery;

using Key=std::uint64_t;
using Edge=std::pair<Key,Key>;

static Key Snap(Vec& P)
{
    Key Code=0;
    for (auto& X:P)
    {
        X=std::round(16.*X);
        assert(X>-1048576 && X<1048576);
        Code=(Code<<21u)|Key(X+1048576.);
        X/=16.;
    }
    return Code;
}

static void Check(const Gallery& G)
{
    std::map<Edge,int> Edges;
    double Alignment=1.,Area=1.e9;
    for (Id I=3*G.Kept;I<G.Indices;I+=3)
    {
        Vec P[3],N{};
        Key K[3];
        for (Id J=0;J<3;++J)
        {
            const Id At=G.Index(I+J);
            assert(At<G.Vertices);
            const auto V=G.At(At);
            P[J]=Position(V);
            K[J]=Snap(P[J]);
            N=Add(N,Normal(V));
        }
        const Vec Out=Cross(Delta(P[2],P[0]),Delta(P[1],P[0]));
        Area=std::min(Area,Length(Out));
        Alignment=std::min(Alignment,Dot(Unit(N),Unit(Out)));
        for (Id J=0;J<3;++J)
        {
            const Id M=(J+1)%3;
            Edges[std::minmax(K[J],K[M])]+=K[J]<K[M] ? 1 : -1;
        }
    }
    Id Boundary=0;
    for (const auto& E:Edges) Boundary+=std::abs(E.second);
    assert(Area>.003 && Alignment>.5);
    assert(Boundary==G.OpenEdges);
}

int main()
{
    Id Sites=0,Loops=0,Posts=0,Sockets=0,Fasteners=0,Kept=0,Triangles=0;
    for (auto Site:KoopBeacon::Survey)
    {
        if (!Site.Loops) continue;
        std::ifstream In(std::string(Site.Id)+"_panel.kwm",std::ios::binary);
        assert(In);
        std::vector<std::uint8_t> Bytes{std::istreambuf_iterator<char>(In),{}};
        Source Input;
        assert(Input.Open(Bytes.data(),Bytes.size()));
        Gallery R;
        assert(R.Form(Input,Site));
        assert(R.Loops==Site.Loops && R.Bolts==4*R.Sockets);
        const auto Plan=KoopCoastal::Levels::Choose(true,Input,R.Indices/3);
        assert(Plan.Fraction==1.f && Plan.Screen>.3f && Plan.Screen<=.89f);
        assert(KoopCoastal::Levels::Choose(true,Input,220000).Fraction==.5f);
        assert(KoopCoastal::Levels::Choose(true,Source{},1).Fraction==0.f);
        Check(R);
        ++Sites;
        Loops+=R.Loops;Posts+=R.Posts;Sockets+=R.Sockets;Fasteners+=R.Bolts;
        Kept+=R.Kept;Triangles+=R.Indices/3;
        ++Site.Loops;
        assert(!R.Form(Input,Site));
    }
    assert(Sites==9 && Loops==42 && Posts==390 && Sockets==112 && Fasteners==448 && Kept==34752);
    std::cout<<"[PASS] Lighthouse galleries "<<Sites<<" sites, "<<Loops<<" closed rails, "
        <<Posts<<" uprights and sleeves, "<<Fasteners<<" screws, "<<Triangles<<" triangles\n";
}
