#include "../Source/KOOPWorldEditor/KoopYeouidoGlass.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace KoopYeouido;

static std::vector<std::uint8_t> Read(const char* Name)
{
    std::ifstream F(Name,std::ios::binary);
    assert(F);
    return {(std::istreambuf_iterator<char>(F)),{}};
}

using Key=std::uint64_t;
static Key Grid(Vec& P)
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


static void Check(const Source& Input,const Chart& Plan,const Curtain& Wall,bool Compact)
{
    assert(Wall.Unchanged==190 && Wall.Panes==4992 && Wall.Flat==1264);
    assert(Wall.Indices/3==(Compact?92574u:412062u));
    Id Original=0;
    for (const auto I:Plan.Kept)
    {
        const auto P=Input.At(I);
        assert(!std::memcmp(&P,&Wall.At(Wall.Index(Original++)),sizeof(P)));
    }
    assert(Original==Wall.Unchanged*3);
    std::vector<std::pair<Key,Key>> Edges;
    Edges.reserve(Wall.Indices+26000);
    // Undo the outline of each source patch. This includes the joints
    // where a half-height service ribbon interrupts the side glass.
    double Target=0.;
    for (const auto& Item:Plan.Panels)
    {
        const auto& S=Item.second;
        Target+=S.Columns*12.*(S.Last-S.First)*7.;
        for (int J=S.First;J<S.Last;)
        {
            const int End=std::min(J+2-J%2,S.Last);
            for (int I=0;I<S.Columns;++I)
            {
                const auto Q=S.Slice(Input,I,J,End);
                for (int K=0;K<4;++K)
                {
                    Vec A=Position(Q[K]),B=Position(Q[(K+1)%4]);
                    Edges.emplace_back(Grid(B),Grid(A));
                }
            }
            J=End;
        }
    }
    double Area=0.,Clear=0.;
    for (Id J=Original;J<Wall.Indices;J+=3)
    {
        Vec P[3],N[3];
        double Day[3],Light[3],Y[3];
        int Code=-1;
        for (Id K=0;K<3;++K)
        {
            const Id I=Wall.Index(J+K);
            assert(I<Wall.Vertices);
            const auto& V=Wall.At(I);
            P[K]=Position(V);N[K]=Normal(V);
            assert(std::abs(Length(N[K])-1.)<.02);
            for (float C:V.Colour) assert(C>=0.f && C<=1.f);
            const int Alpha=int(std::round(3.*V.Colour[3]));
            if (!K) Code=Alpha;
            assert(Code==Alpha);
            Day[K]=V.UV[0]*1024.;
            Light[K]=V.Tags[0]*1024.;
            Y[K]=V.UV[1]*1024.;
            assert(V.UV[1]==V.Tags[1] && Y[K]>=56. && Y[K]<=840.);
            assert(Day[K]>=0. && Day[K]<=432.);
            assert(std::min(std::abs(Light[K]-432.-Day[K]),std::abs(Light[K]-864.+Day[K]))<.0003);
        }
        const double A=std::abs((Day[1]-Day[0])*(Y[2]-Y[0])-(Day[2]-Day[0])*(Y[1]-Y[0]))*.5;
        assert(A>1.e-5);
        Area+=A;
        if (Code==2) Clear+=A;
        for (int Pass=0;Pass<2;++Pass)
        {
            if (Pass)
            {
                const Key X=Grid(P[0]),Y0=Grid(P[1]),Z=Grid(P[2]);
                Edges.emplace_back(X,Y0);Edges.emplace_back(Y0,Z);Edges.emplace_back(Z,X);
            }
            const Vec Crossed=Cross(Delta(P[2],P[0]),Delta(P[1],P[0]));
            assert(Length(Crossed)>1.);
            const auto Axis=Unit(Crossed);
            for (const auto& Out:N) assert(Dot(Axis,Out)>.73);
        }
    }
    assert(std::abs(Area-Target)<5.);
    std::sort(Edges.begin(),Edges.end(),[](const auto& A,const auto& B)
    {
        return std::minmax(A.first,A.second)<std::minmax(B.first,B.second);
    });
    for (std::size_t I=0;I<Edges.size();)
    {
        const auto& A=Edges[I];
        int Balance=0;
        do
        {
            const auto& E=Edges[I++];
            assert(E.first!=E.second);
            Balance+=E.first<E.second?1:-1;
        } while (I<Edges.size() && std::minmax(Edges[I].first,Edges[I].second)==std::minmax(A.first,A.second));
        assert(!Balance);
    }
    std::cout<<"[PASS] Yeouido 63 Building "<<Wall.Panes<<" panes, "<<Wall.Unchanged
             <<" original faces, "<<Wall.Indices/3<<" triangles, "<<Clear<<" glass texels"<<std::endl;
}

int main()
{
    auto Data=Read("gold.kwm"),Sheet=Read("gold.kwt");
    Source Input;
    KoopTexture::View Ink;
    assert(Input.Open(Data.data(),Data.size()) && Ink.Open(Sheet.data(),Sheet.size()));
    Chart Plan;
    assert(Plan.Read(Input));
    Curtain Wall;
    for (bool Compact:{false,true})
    {
        assert(Wall.Form(Input,Ink,Compact));
        Check(Input,Plan,Wall,Compact);
    }
    assert(!Wall.Form(Input,{}) && !Wall.Form({},Ink));
    Sheet[24+4*(1024*(14*8+8)+6)+2]=0;
    assert(!Wall.Form(Input,Ink));
    Sheet=Read("gold.kwt");
    assert(Ink.Open(Sheet.data(),Sheet.size()));
    const float Moved=.123f;
    const auto First=Plan.Panels.begin()->second.Index[0];
    std::memcpy(Data.data()+16+First*sizeof(Point)+offsetof(Point,Tags),&Moved,4);
    assert(!Wall.Form(Input,Ink));
}
