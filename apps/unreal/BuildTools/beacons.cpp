#include "../Source/KOOPWorldEditor/KoopBeaconDrum.h"
#include "../Source/KOOPWorldEditor/KoopCoastalLods.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>
using namespace KoopBeacon;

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

template<class Mesh>
static std::vector<Edge> Outline(const Mesh& M)
{
    std::map<Edge,int> Edges;
    double Angle=1.,Area=1.e9;
    for (Id I=0;I<M.Indices;I+=3)
    {
        Key K[3];
        Vec P[3];
        for (Id J=0;J<3;++J)
        {
            const Id At=M.Index(I+J);
            assert(At<M.Vertices);
            const Point V=M.At(At);
            P[J]=Position(V);
            K[J]=Snap(P[J]);
            if (V.Tags[0])
            {
                assert(V.Tags[0]>=1 && V.Tags[0]<=3 && V.Tags[1]>0);
                assert(V.UV[0]>=0 && V.UV[0]<6.284 && V.UV[1]>=0 && V.UV[1]<=1.001);
            }
        }
        if (M.At(M.Index(I)).Tags[0])
        {
            const Vec N=Cross(Delta(P[2],P[0]),Delta(P[1],P[0]));
            Area=std::min(Area,Length(N));
            Angle=std::min(Angle,Dot(Unit(N),Normal(M.At(M.Index(I)))));
        }
        for (Id J=0;J<3;++J)
        {
            const Id L=(J+1)%3;
            assert(K[J]!=K[L]);
            Edges[std::minmax(K[J],K[L])]+=K[J]<K[L] ? 1 : -1;
        }
    }
    std::vector<Edge> Boundary;
    for (const auto& Pair:Edges)
    {
        if (Pair.second>0) Boundary.push_back(Pair.first);
        if (Pair.second<0) Boundary.emplace_back(Pair.first.second,Pair.first.first);
    }
    assert(Angle>.82 && Area>.055);
    return Boundary;
}

int main()
{
    Id Rooms=0,Panels=0,Prisms=0,Originals=0,Total=0;
    for (const Site& Spec:Survey)
    {
        std::ifstream In(std::string(Spec.Id)+".kwm",std::ios::binary);
        assert(In);
        std::vector<std::uint8_t> Bytes{std::istreambuf_iterator<char>(In),{}};
        Source Input;
        assert(Input.Open(Bytes.data(),Bytes.size()));
        Lantern Glass;
        assert(Glass.Form(Input,Spec));
        const auto Plan=KoopCoastal::Levels::Choose(false,Input,Glass.Indices/3);
        assert(Plan.Fraction==1.f && Plan.Screen>=.038f && Plan.Screen<=.89f);
        assert(KoopCoastal::Levels::Choose(false,Input,60000).Fraction==.5f);
        assert(KoopCoastal::Levels::Choose(false,Input,Input.Indices/3).Fraction==0.f);
        if (std::string(Spec.Id)=="seogwipo-seongsan-lighthouse") assert(Plan.Screen==.89f);
        if (std::string(Spec.Id)=="buan-wido-lighthouse") assert(Plan.Screen==.038f);
        assert(Glass.Originals+2*Glass.Panels==Input.Indices/3);
        assert(Outline(Input)==Outline(Glass));
        Id Kept=0;
        for (Id I=0;I<Glass.Indices;I+=3)
        {
            const Point& A=Glass.At(Glass.Index(I));
            if (A.Tags[0]) continue;
            bool Found=false;
            for (Id J=0;J<Input.Indices;J+=3)
            {
                Id K=0;
                for (;K<3;++K)
                {
                    const Point Was=Input.At(Input.Index(J+K));
                    const auto& Now=Glass.At(Glass.Index(I+K));
                    if (std::memcmp(&Was,&Now,sizeof(Point))) break;
                }
                if (K==3) { Found=true;break; }
            }
            assert(Found);
            ++Kept;
        }
        assert(Kept==Glass.Originals);
        Rooms+=Glass.Rooms;
        Panels+=Glass.Panels;
        Prisms+=Glass.Prisms;
        Originals+=Kept;
        Total+=Glass.Indices/3;

        // A changed profile, a reused coordinate channel or a broken
        // diagonal must leave the original mesh in service.
        assert(!Glass.Form(Input,{Spec.Id,Spec.Rooms+1,Spec.Panels}));
        const Id First=Input.Index(0);
        float Marker=1.f;
        std::memcpy(Bytes.data()+16+First*sizeof(Point)+offsetof(Point,Tags),&Marker,sizeof Marker);
        assert(!Glass.Form(Input,Spec));
        Marker=0.f;
        std::memcpy(Bytes.data()+16+First*sizeof(Point)+offsetof(Point,Tags),&Marker,sizeof Marker);
        if (!Kept)
        {
            std::memcpy(Bytes.data()+16+Input.Vertices*sizeof(Point)+4,&First,sizeof First);
            assert(!Glass.Form(Input,Spec));
        }
    }
    assert(Rooms==17 && Panels==340 && Prisms==2840 && Originals==229);
    std::cout<<"[PASS] Lighthouse optics: "<<Rooms<<" drums, "<<Panels<<" panels, "
        <<Prisms<<" prisms, "<<Originals<<" original triangles, "<<Total<<" triangles in all\n";
}
