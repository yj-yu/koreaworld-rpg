// Standalone renderer input checks, without Unreal or a graphics device.
#include "../apps/unreal/Source/KOOPWorld/Public/KoopRelief.h"
#include "../apps/unreal/Source/KOOPWorld/Public/KoopFrame.h"
#include <cassert>
#include <chrono>
#include <cstdlib>
#include <fstream>
#include <iostream>
#include <iterator>
#include <limits>
#include <map>
#include <string>

namespace
{
using namespace KoopEdges;
using namespace KoopRelief;
using Group=std::array<Blend,9>;
using Clock=std::chrono::steady_clock;

double Height(const Surface& Mesh,const Vertex& V)
{
    for (std::size_t I=0;I<Mesh.Indices.size();I+=3)
    {
        const auto* A=Mesh.Points[Mesh.Indices[I]].P;
        const auto* B=Mesh.Points[Mesh.Indices[I+1]].P;
        const auto* C=Mesh.Points[Mesh.Indices[I+2]].P;
        const double U=V.P[0]-A[0],W=V.P[1]-A[1],DX=B[0]-A[0],DZ=B[1]-A[1];
        const double EX=C[0]-A[0],EZ=C[1]-A[1],D=DX*EZ-DZ*EX;
        if (!D) continue;
        const double F=(U*EZ-W*EX)/D,G=(W*DX-U*DZ)/D;
        if (F>=-1e-9 && G>=-1e-9 && F+G<=1.000000001)
            return A[2]+F*(B[2]-A[2])+G*(C[2]-A[2]);
    }
    assert(false);
    return 0;
}

struct Fixture
{
    std::array<Grid,9> Low;
    Grid Fine;
    Heights Incoming;
    KoopGeometry::View Source;
    std::vector<std::uint8_t> Bytes;
    int Occupied=0;

    void Load(std::string Root,int X,int Z)
    {
        for (int I=0;I<10;++I)
        {
            const int DX=I==9?0:I%3-1,DZ=I==9?0:I/3-1;
            std::ifstream File(Root+"/"+std::to_string(I)+".kwr",std::ios::binary);
            Bytes.assign(std::istreambuf_iterator<char>(File),{});
            KoopLive::Tile Tile;
            assert(Tile.Open(Bytes.data(),Bytes.size(),X+DX,Z+DZ));
            int Found=0;
            Tile.Each([&](KoopLive::Surface Kind,const KoopGeometry::View& Mesh)
            {
                if (Kind!=KoopLive::Surface::Terrain)
                {
                    if (I!=9) Occupied|=1<<I;
                    return;
                }
                ++Found;
                if (I==9)
                {
                    assert(Fine.Read(Mesh,true));
                    assert(Incoming.Read(Mesh));
                    Source=Mesh;
                }
                else
                {
                    assert(Low[I].Read(Mesh,false));
                    Heights Invalid;
                    assert(!Invalid.Read(Mesh));
                }
            });
            assert(Found==1);
        }
    }

    void Prepare(Group& Tiles) const
    {
        for (int I=0;I<9;++I)
        {
            Around After{};
            After[8-I]=&Fine;
            assert(Tiles[I].Prepare(Low[I],{},After,I==4?&Incoming:nullptr));
        }
    }
};

void Check(const Fixture& Test)
{
    Group Tiles;
    Test.Prepare(Tiles);
    float Peak=0,StepPeak=0;
    double Residual=0,Above=0,Below=0,StartError=0;
    std::size_t Bytes=Test.Incoming.Bytes(),Points=0;
    bool Clear=true;
    std::array<Surface,9> Starts;
    std::array<std::vector<float>,9> Last;
    for (int I=0;I<9;++I)
    {
        auto& Tile=Tiles[I];
        Clear=Clear && Tile.Clear(Test.Occupied&(1<<I));
        assert(!Tile.Clear(true));
        Peak=std::max(Peak,Tile.PeakCm());
        Bytes+=Tile.Bytes();
        Surface Original;
        assert(Original.Build(Test.Low[I],{}));
        Starts[I]=Tile.At(0);
        Points+=Starts[I].Points.size();
        for (const auto& V:Starts[I].Points)
        {
            assert(std::abs(V.P[2]-Height(Original,V))<.05);
            Last[I].push_back(V.P[2]);
        }
        if (I==4)
        {
            for (const auto& V:Original.Points)
                StartError=std::max(StartError,std::abs(Height(Starts[I],V)-V.P[2]));
        }
    }
    // One arrival, all eight neighbours and the same frame clock. Every
    // interpolated 10 m edge sample must be bit-identical on both sides.
    const int Frames=int(Seconds*60);
    int Checked=0;
    for (int Frame=0;Frame<=Frames;++Frame)
    {
        std::map<std::pair<int,int>,float> Shared;
        for (int I=0;I<9;++I)
        {
            const auto& Current=Tiles[I].At(double(Frame)/Frames);
            assert(Current.Indices==Starts[I].Indices);
            for (std::size_t K=0;K<Current.Points.size();++K)
            {
                const auto& V=Current.Points[K];
                const int X=int(V.P[1]),Z=int(-V.P[0]);
                StepPeak=std::max(StepPeak,std::abs(V.P[2]-Last[I][K]));
                Last[I][K]=V.P[2];
                if (X && X!=100000 && Z && Z!=100000) continue;
                const auto Key=std::make_pair(X+(I%3-1)*100000,Z+(I/3-1)*100000);
                const auto Pair=Shared.emplace(Key,V.P[2]);
                if (!Pair.second) {assert(Pair.first->second==V.P[2]);++Checked;}
                if (I==4 && Frame==Frames)
                    assert(V.P[2]==Test.Fine.Points[Edge(X/1000,Z/1000)].P[2]);
            }
        }
    }
    assert(Checked>=400*(Frames+1));
    assert(StepPeak<=1.51*Peak/Frames+.02);
    const auto& End=Tiles[4].At(1);
    for (Index K=0;K<Test.Source.Vertices;++K)
    {
        const auto V=Test.Source.At(K);
        const double Error=Height(End,V)-V.P[2];
        Above=std::max(Above,Error);Below=std::min(Below,Error);
        Residual=std::max(Residual,std::abs(Error));
        assert(std::abs(Error)<.05);
    }
    for (int I=0;I<9;++I)
    {
        const auto& Reset=Tiles[I].At(-1);
        assert(Reset.Points.size()==Starts[I].Points.size());
        for (std::size_t K=0;K<Reset.Points.size();++K)
            assert(Reset.Points[K].P[2]==Starts[I].Points[K].P[2]);
    }
    Blend Invalid;
    assert(!Invalid.Prepare(Test.Low[4],{},{}) && !Invalid.Clear(false));
    assert(!Invalid.Prepare(Test.Fine,{},{}));
    Heights Empty=Test.Incoming;
    assert(!Empty.Read(KoopGeometry::View{}) && !Empty.Ready);
    Around Ring{};Ring[4]=&Test.Fine;
    assert(!Invalid.Prepare(Test.Low[4],{},Ring,&Empty));
    assert(!Invalid.Prepare(Test.Low[4],{},Ring));
    assert(!Invalid.Prepare(Test.Low[4],Ring,Ring,&Test.Incoming));
    auto Wet=Test.Incoming;Wet.Wet=true;
    assert(Invalid.Prepare(Test.Low[4],{},Ring,&Wet) && !Invalid.Clear(false));
    assert(!Distant(0.,0.,0.) && !Distant(99.,999.,15.) && !Distant(-1199.,500.,0.));
    assert(Distant(-1200.,500.,0.) && !Distant(-1200.,500.,10.));
    assert(!Distant(0.,0.,-1.) && !Distant(std::numeric_limits<double>::quiet_NaN(),0,0));
    assert(!Distant(-1201.,1000.,278.) && Distant(-2000.,1000.,278.));
    std::cout<<" clear="<<Clear<<" occupied="<<Test.Occupied<<" wet="<<Test.Incoming.Wet
        <<" shared="<<Checked<<" points="<<Points<<" bytes="<<Bytes
        <<" beforeCm="<<Peak<<" step60Cm="<<StepPeak<<" residualCm="<<Residual
        <<" aboveCm="<<Above<<" belowCm="<<Below<<" startCm="<<StartError;
}

void ExistingJoins(const Fixture& Test)
{
    std::array<Grid,9> Neighbours;
    for (int I=0;I<9;++I) if (I!=4)
    {
        auto& Neighbour=Neighbours[I];
        Neighbour=Test.Fine;
        for (auto& V:Neighbour.Points)
        {
            const int X=std::clamp(int(V.P[1]/1000)+(I%3-1)*Side,0,Side);
            const int Z=std::clamp(int(-V.P[0]/1000)+(I/3-1)*Side,0,Side);
            V.P[2]=Test.Fine.Points[Edge(X,Z)].P[2];
        }
    }
    for (int Set=0;Set<256;++Set)
    {
        Around Before{};
        for (int I=0;I<9;++I) if (I!=4 && (Set&(1<<(I>4?I-1:I)))) Before[I]=&Neighbours[I];
        Around After=Before;After[4]=&Test.Fine;
        Blend Tile;
        assert(Tile.Prepare(Test.Low[4],Before,After,&Test.Incoming));
        Surface Previous;
        assert(Previous.Build(Test.Low[4],Before));
        const auto& Start=Tile.At(0);
        for (std::size_t I=0;I<Start.Points.size();I+=131)
            assert(std::abs(Start.Points[I].P[2]-Height(Previous,Start.Points[I]))<.05);
        for (const auto& V:Tile.At(.45).Points)
        {
            const auto* Joined=Match(Before,int(V.P[1]/1000),int(-V.P[0]/1000));
            if (Joined) assert(V.P[2]==Joined->P[2]);
        }
    }
    std::cout<<" previousSets=256";
}

template<class Run> void Benchmark(const char* Label,int Count,Run Action)
{
    std::vector<double> Times;
    for (int I=0;I<Count;++I)
    {
        const auto Begin=Clock::now();
        Action(I);
        Times.push_back(std::chrono::duration<double,std::micro>(Clock::now()-Begin).count());
    }
    std::sort(Times.begin(),Times.end());
    std::cout<<" "<<Label<<"Us="<<Times[Count/2]<<","<<Times[Count*95/100]<<","<<Times.back();
}
}

int main(int Count,char** Args)
{
    if (Count==5 && std::string(Args[1])=="--motion")
    {
        const double East=std::atof(Args[2]),South=std::atof(Args[3]),Speed=std::atof(Args[4]);
        assert(Distant(East,South,Speed));
        assert(!Distant(-999.,South,Speed));
        return 0;
    }
    assert(Count==6);
    Fixture Site;
    Site.Occupied=std::atoi(Args[4]);
    Site.Load(Args[1],std::atoi(Args[2]),std::atoi(Args[3]));
    std::cout<<Args[2]<<","<<Args[3];
    Check(Site);
    if (std::atoi(Args[5])) ExistingJoins(Site);
    Group Tiles;
    Benchmark("read",64,[&](int){assert(Site.Incoming.Read(Site.Source));});
    Benchmark("prepare",64,[&](int){Tiles=Group{};Site.Prepare(Tiles);});
    double Sum=0;
    Benchmark("tick",360,[&](int I)
    {
        for (auto& B:Tiles) Sum+=B.At((I%37)/36.).Points[I%121].P[2];
    });
    assert(std::isfinite(Sum));
    std::cout<<'\n';
}

