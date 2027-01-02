#include "KoopLayers.h"
#include <cassert>
#include <chrono>
#include <iomanip>
#include <iostream>
#include <iterator>
#include <limits>
#include <vector>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif

using namespace KoopWindFarms;
struct Vertex { struct Point { double X,Y,Z; } Position; };
struct Indices:std::vector<int> { using vector::vector;int Num() const {return int(size());} };

static void Boundaries()
{
    static_assert(KoopLayers::TurbineData==524288u);
    assert(KoopLayers::SupportedExt(false)&KoopLayers::TurbineData);
    double Row[]={17,-6100,53000,200,4,0,2.04,1,100};
    Site S;
    assert(Decode(Row,8,-63,488,S));
    assert(S.N==-488061. && S.E==-62470. && S.Up==2. && S.Priority==2);
    assert(!Decode(Row,9,-63,488,S));
    Row[7]=0.;
    assert(Decode(Row,9,-63,488,S) && S.Priority==1 && S.Up==1.);
    for (int I=0;I<9;++I)
    {
        const double Saved=Row[I];
        Row[I]=std::numeric_limits<double>::quiet_NaN();
        assert(!Decode(Row,9,-63,488,S));
        Row[I]=Saved;
    }
    Row[5]=1.;
    assert(!Decode(Row,9,-63,488,S));
    assert(!Decode(Row,8,-63,488,S));
    Row[3]=100.;
    assert(Decode(Row,8,-63,488,S));
    Row[4]=Classes;
    assert(!Decode(Row,8,-63,488,S));
    const std::vector<Vertex> V={{{0,0,0}},{{0,1000,200}},{{-1000,0,400}},{{-1000,1000,800}}};
    const Indices I={0,0,1,0,1,2,1,2,3};
    double H=-1.;
    assert(Surface(V,I,-250,500,H) && H==2.);
    assert(Surface(V,I,-750,750,H) && H==5.5);
    assert(!Surface(V,I,-1001,1,H) && H==5.5);
    S=Site{};
    Selection Plan;
    Plan.Add(S,0.,Seen);
    assert(Plan.Count==0);
    Plan.Add(S,0.,Fine);
    assert(Plan.Count==1 && Plan.NearCount==0);
    S.Up=48.;S.Priority=2;
    Plan.Add(S,0.,Fine);
    assert(Plan.Count==1 && Plan.Items[0].Up==48.);
    S.Up=90.;S.Priority=1;
    Plan.Add(S,0.,Fine);
    assert(Plan.Count==1 && Plan.Items[0].Up==48.);
    Plan=Selection{};
    for (int K=Most+13;K>=0;--K) { S.Index=K;S.E=K/2;Plan.Add(S,0.,0.); }
    assert(Plan.Count==Most && Plan.NearCount==Close);
    for (int J=0;J<Most;++J) assert(Plan.Items[J].Index==J);
    for (int K=0;K<3000;++K) assert(Motor::Flash(K,.41)==(K<1100));
    assert(!Motor::Flash(0,.4) && Motor::Flash(3000.,1.));
}

int main(int Argc,char**)
{
#ifdef _WIN32
    _setmode(_fileno(stdin),_O_BINARY);
#endif
    if (Argc==1)
    {
        std::vector<std::uint8_t> Bytes{std::istreambuf_iterator<char>(std::cin),{}};
        KoopLayers::Frame F;
        if (!F.Open(Bytes.data(),Bytes.size())) return 2;
        std::cout<<F.Turbines.Valid();
        return 0;
    }
    Boundaries();
    Sizes S;
    for (auto& Pair:S)
    {
        std::cin>>Pair.Hub>>Pair.Radius;
        assert(Pair.Valid());
    }
    int Count=0;
    double N=0.,E=0.;
    std::cin>>Count>>N>>E;
    assert(Count>0 && Count<=512);
    std::vector<Site> Row(Count);
    for (auto& R:Row) {
        std::cin>>R.Index>>R.N>>R.E>>R.Up>>R.Class>>R.Sea>>R.Phase;
        assert(R.Valid());
    }
    Motor M;
    Weather W;
    double Glow=0.;
    std::cout<<std::setprecision(15);
    while (std::cin>>W.Ms>>W.Tip>>W.Heading>>Glow)
    {
        assert(W.Valid());
        M.Advance(W,S);
        std::cout<<M.Yaw<<' '<<Motor::Flash(W.Ms,Glow);
        for (float A:M.Spin) std::cout<<' '<<A;
        std::cout<<'\n';
    }
    Selection P;
    for (const auto& R:Row) P.Add(R,N,E);
    std::cout<<P.Count<<' '<<P.NearCount;
    for (int I=0;I<P.Count;++I) std::cout<<' '<<P.Items[I].Index;
    std::cout<<'\n';
    constexpr int Rounds=1000,Frames=60000;
    using Clock=std::chrono::steady_clock;
    auto A=Clock::now();
    int Check=0;
    for (int I=0;I<Rounds;++I)
    {
        Selection Scan;
        for (const auto& R:Row) Scan.Add(R,N+I%120,E);
        Check+=Scan.Count+Scan.NearCount;
    }
    auto B=Clock::now();
    for (int I=0;I<Frames;++I) { W.Ms+=1000./60.;M.Advance(W,S); }
    auto C=Clock::now();
    assert(Check>0 && M.Last==W.Ms);
    std::cout<<std::chrono::duration<double,std::micro>(B-A).count()/Rounds<<' '
        <<std::chrono::duration<double,std::micro>(C-B).count()/Frames<<' '<<Check<<' '<<M.Yaw;
    for (float Spin:M.Spin) std::cout<<' '<<Spin;
    std::cout<<'\n';
}
