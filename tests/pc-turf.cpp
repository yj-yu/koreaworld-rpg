#include "KoopTurf.h"
#include <cassert>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <iostream>
#include <iterator>
#include <map>
#include <vector>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif

using namespace KoopTurf;

static void Boundary()
{
    Field F;
    F.Mask.fill(255);
    F.Visit(0,0,500,500,[](const Plant&){assert(false);});
    F.Ready=true;
    assert(F.At(-1,0)==0 && F.At(0,250)==0 && F.At(249,249)==3);
    int Full=0,Long=0;
    const auto Count=[&](const Plant& P)
    {
        assert(P.X>0. && P.Z>0. && P.X<1000. && P.Z<1000.);
        assert(P.Y==0. && P.Limit>=9.f && P.Limit<=50.f);
        if (P.Long) ++Long;
        ++Full;
    };
    F.Visit(0,0,500,500,Count);
    assert(Full==MaxCount && Long && Long<Full);
    Full=Long=0;
    for (int X=-1;X<=0;++X) for (int Z=-1;Z<=0;++Z)
        F.Visit(X,Z,-1000*X,-1000*Z,Count);
    assert(Full==MaxCount);
    using Key=std::pair<double,double>;
    std::map<Key,Plant> Prior;
    F.Visit(-45,460,500,500,[&](const Plant& P){ assert(Prior.emplace(Key{P.X,P.Z},P).second); });
    int Common=0;
    F.Visit(-45,460,504,500,[&](const Plant& P)
    {
        const auto It=Prior.find({P.X,P.Z});
        if (It==Prior.end())
        {
            assert(std::hypot(P.X-502,P.Z-500)>P.Limit);
            return;
        }
        const Plant& B=It->second;
        assert(P.Tall==B.Tall && P.Span==B.Span && P.Angle==B.Angle && P.Y==B.Y);
        Prior.erase(It);
        ++Common;
    });
    assert(Common>MaxCount*8/10);
    for (const auto& Pair:Prior)
        assert(std::hypot(Pair.second.X-502,Pair.second.Z-500)>Pair.second.Limit);
    F.Mask.fill(0);
    F.Visit(0,0,500,500,[](const Plant&){assert(false);});
    F.Park.resize(ParkBytes-1,255);
    F.Visit(0,0,500,500,[](const Plant&){assert(false);});
    F.Park.push_back(255);
    Prior.clear();
    F.Visit(-42,138,500,500,[&](const Plant& P)
    {
        assert(!P.Long && P.Kind==4 && P.Y==.04 && P.Limit>=5.5f && P.Limit<=10.5f);
        assert(Prior.emplace(Key{P.X,P.Z},P).second);
    });
    assert(Prior.size()==ParkCount);
    Common=0;
    F.Visit(-42,138,504,500,[&](const Plant& P)
    {
        const auto It=Prior.find({P.X,P.Z});
        if (It==Prior.end()) { assert(std::hypot(P.X-502,P.Z-500)>P.Limit+.32);return; }
        const auto& A=It->second;
        assert(P.Angle==A.Angle && P.Phase==A.Phase && P.Tall==A.Tall && P.Span==A.Span);
        Prior.erase(It);
        ++Common;
    });
    assert(Common>ParkCount*7/10);
    for (const auto& Pair:Prior)
        assert(std::hypot(Pair.second.X-502,Pair.second.Z-500)>Pair.second.Limit+.32);
    Full=0;
    for (int X=-1;X<=0;++X) for (int Z=-1;Z<=0;++Z)
        F.Visit(X,Z,-1000*X,-1000*Z,[&](const Plant& P)
        {
            assert(P.X>0 && P.X<1000 && P.Z>0 && P.Z<1000);
            ++Full;
        });
    assert(Full==ParkCount);
    F.Visit(0,0,-20,10,[](const Plant&){assert(false);});
    F.Park.clear();
    F.Visit(0,0,500,500,[](const Plant&){assert(false);});
    F.Heights[GroundSize+1]=100.;
    assert(F.Sample(5,5).Y==0.);
    F.Flip[0]=1;
    assert(F.Sample(5,5).Y==.5);
    assert(F.Drop(5,5,.5,F.Sample(5,5))>.09);
}

int main(int Argc,char** Argv)
{
    if (Argc==1) { Boundary();return 0; }
    if (Argc!=5 && Argc!=6) return 1;
#ifdef _WIN32
    _setmode(_fileno(stdin),_O_BINARY);
#endif
    Field F;
    if (!std::cin.read(reinterpret_cast<char*>(F.Mask.data()),Bytes)) return 2;
    if (Argc==6)
    {
        F.Park.resize(ParkBytes);
        if (!std::cin.read(reinterpret_cast<char*>(F.Park.data()),ParkBytes)) return 2;
    }
    std::vector<std::uint8_t> Raw{std::istreambuf_iterator<char>(std::cin),{}};
    KoopGeometry::View Mesh;
    if (!Mesh.Open(Raw.data(),Raw.size()) || !F.Ground(Mesh)) return 3;
    const int TX=std::atoi(Argv[1]),TZ=std::atoi(Argv[2]),X=std::atoi(Argv[3]),Z=std::atoi(Argv[4]);
    std::vector<Plant> Rows;
    Rows.reserve(MaxCount);
    using Clock=std::chrono::steady_clock;
    const auto A=Clock::now();
    constexpr int Runs=80;
    for (int K=0;K<Runs;++K)
    {
        Rows.clear();
        F.Visit(TX,TZ,X+Step*((Runs-1-K)%3),Z,[&](const Plant& P){Rows.push_back(P);});
        assert(Rows.size()<=std::size_t(MaxCount+(Argc==6?ParkCount:0)));
    }
    std::printf("%zu %.3f %zu\n",Rows.size(),
        std::chrono::duration<double,std::micro>(Clock::now()-A).count()/Runs,sizeof(Field));
    for (const Plant& P:Rows)
        std::printf("%.10f %.10f %.10f %.10f %.10f %.10f %.9f %.9f %.3f %.9f %d %d\n",
            P.X,P.Z,P.Y,P.SlopeX,P.SlopeZ,P.Angle,P.Span,P.Tall,P.Limit,P.Phase,P.Kind,P.Long);
}
