#include "../Source/KOOPWorldEditor/KoopJamsilSteel.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace KoopJamsilSteel;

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

template<bool Compact>
static void CheckSteel(const Source& Mesh,const Framework<Compact>& Frame)
{
    Plan PlanView;
    assert(PlanView.Find(Mesh));
    assert(Frame.Capped==220 && Frame.Channels==150 && Frame.Rails==40);
    assert(Frame.Splices==68 && Frame.Sockets==(Compact?0u:2640u));
    assert(Frame.Unchanged==23924 && Frame.Vertices<680000 && Frame.Indices/3<650000);
    Id Original=0;
    for (Id J=0;J<Mesh.Indices;++J)
    {
        if (PlanView.Changed[J/3]) continue;
        const auto P=Mesh.At(Mesh.Index(J));
        const auto& V=Frame.At(Frame.Index(Original++));
        assert(!std::memcmp(&P,&V,sizeof(P)));
    }
    assert(Original==Frame.Unchanged*3);

    // Cancel the two end rings of each member against its source edges.
    // At an internal splice several pairs can weld to the same positions.
    std::vector<std::pair<Key,Key>> Edges;
    Edges.reserve(Frame.Indices);
    for (auto& Beam:PlanView.Beams)
        for (int J=0;J<4;++J)
        {
            const int K=(J+1)%4;
            Edges.emplace_back(Grid(Beam.NearEnd[J]),Grid(Beam.NearEnd[K]));
            Edges.emplace_back(Grid(Beam.FarEnd[K]),Grid(Beam.FarEnd[J]));
        }
    assert(Frame.Slots==3520 && Frame.WalkStart<Frame.Indices);
    double Volume=0.;
    std::vector<Key> Walk;
    for (Id J=Original;J<Frame.Indices;J+=3)
    {
        Vec P[3],N[3];
        for (Id K=0;K<3;++K)
        {
            const Id I=Frame.Index(J+K);
            assert(I<Frame.Vertices);
            const auto& A=Frame.At(I);
            P[K]=Position(A);N[K]=Normal(A);
            assert(std::abs(Length(N[K])-1.)<.00001);
            for (const float C:A.Colour) assert(C>=0.f && C<=1.f);
        }
        for (int Pass=0;Pass<2;++Pass)
        {
            if (Pass)
            {
                const Key A=Grid(P[0]),B=Grid(P[1]),C=Grid(P[2]);
                if (J>=Frame.WalkStart)
                {
                    Walk.push_back(A);Walk.push_back(B);Walk.push_back(C);
                    const auto Crossed=Cross(Delta(P[2],P[0]),Delta(P[1],P[0]));
                    Volume+=Dot(Delta(P[0],PlanView.Walk.front().P[0]),Crossed)/6.;
                }
                Edges.emplace_back(A,B);Edges.emplace_back(B,C);Edges.emplace_back(C,A);
            }
            const auto Crossed=Cross(Delta(P[2],P[0]),Delta(P[1],P[0]));
            assert(Length(Crossed)>.05);
            const auto FaceNormal=Unit(Crossed);
            for (const auto& Direction:N) assert(Dot(FaceNormal,Direction)>.68);
        }
    }
    // After position welding this is one closed deck with one tunnel
    // per aperture. Check Euler characteristic and outward winding.
    std::sort(Walk.begin(),Walk.end());
    const auto Corners=std::unique(Walk.begin(),Walk.end())-Walk.begin();
    assert(Corners-std::int64_t(Walk.size()/6)==2-2*std::int64_t(Frame.Slots));
    assert(Volume>330000. && Volume<375000.);
    const auto Ordered=[](const auto& E){return std::minmax(E.first,E.second);};
    std::sort(Edges.begin(),Edges.end(),[&](const auto& A,const auto& B){return Ordered(A)<Ordered(B);});
    for (std::size_t I=0;I<Edges.size();)
    {
        const auto& Start=Edges[I];
        int Balance=0;
        do
        {
            const auto& E=Edges[I++];
            assert(E.first!=E.second);
            Balance+=E.first<E.second ? 1 : -1;
        } while (I<Edges.size() && Ordered(Start)==Ordered(Edges[I]));
        assert(Balance==0);
    }
    std::cout<<"[PASS] Jamsil steel "<<PlanView.Beams.size()<<" members, "<<Frame.Sockets
             <<" bolts, "<<Frame.Slots<<" grate openings, "<<Frame.Splices<<" splices, "<<Frame.Indices/3<<" triangles"<<std::endl;
}

int main()
{
    auto Input=Read("steel.kwm");
    Source Mesh;
    assert(Mesh.Open(Input.data(),Input.size()));
    Steel Frame;
    assert(Frame.Form(Mesh));
    CheckSteel(Mesh,Frame);
    RasterSteel Raster;
    assert(Raster.Form(Mesh));
    CheckSteel(Mesh,Raster);
    assert(Raster.Indices/3<180000);
    assert(!Raster.Form({}));

    assert(!Frame.Form({}));
    const float UV=.1f;
    std::memcpy(Input.data()+16+offsetof(Point,UV),&UV,4);
    assert(!Frame.Form(Mesh));
    std::memset(Input.data()+16+offsetof(Point,UV),0,4);
    Plan Original;
    assert(Original.Find(Mesh));
    const auto& First=Original.Panels[Original.Beams.front().Wall[0]];
    const auto Start=16+Mesh.Vertices*sizeof(Point);
    std::memcpy(Input.data()+Start+4*First.Second,Input.data()+Start+4*First.First,12);
    assert(!Frame.Form(Mesh));
    return 0;
}
